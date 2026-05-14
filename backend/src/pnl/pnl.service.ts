import {
  Injectable, NotFoundException, ForbiddenException, BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { PnlRecord, PnlStatus } from '../entities/pnl-record.entity';
import { PnlInputs } from '../entities/pnl-inputs.entity';
import { PnlCalculations } from '../entities/pnl-calculations.entity';
import { User, UserRole } from '../entities/user.entity';
import { StoresService } from '../stores/stores.service';
import { SystemConfigService, CONFIG_KEYS } from '../system-config/system-config.service';
import { ApprovalsService } from '../approvals/approvals.service';
import { calculatePnL, PnlInputData } from './calculation-engine/calculator';

export interface SavePnlDto {
  storeId: string;
  year: number;
  month: number;
  inputs: Partial<PnlInputs>;
}

@Injectable()
export class PnlService {
  constructor(
    @InjectRepository(PnlRecord) private readonly recordRepo: Repository<PnlRecord>,
    @InjectRepository(PnlInputs) private readonly inputsRepo: Repository<PnlInputs>,
    @InjectRepository(PnlCalculations) private readonly calcRepo: Repository<PnlCalculations>,
    private readonly storesService: StoresService,
    private readonly configService: SystemConfigService,
    private readonly approvalsService: ApprovalsService,
  ) {}

  async getOrCreateRecord(
    user: User,
    storeId: string,
    year: number,
    month: number,
  ): Promise<PnlRecord> {
    await this.storesService.assertUserCanAccessStore(user, storeId);

    let record = await this.recordRepo.findOne({
      where: { storeId, year, month },
      relations: ['inputs', 'calculations', 'store'],
    });

    if (!record) {
      record = this.recordRepo.create({ storeId, year, month });
      await this.recordRepo.save(record);
    }

    return record;
  }

  async findById(id: string, user: User): Promise<PnlRecord> {
    const record = await this.recordRepo.findOne({
      where: { id },
      relations: ['inputs', 'calculations', 'store'],
    });
    if (!record) throw new NotFoundException('P&L record not found');
    await this.storesService.assertUserCanAccessStore(user, record.storeId);
    return record;
  }

  async findAll(
    user: User,
    filters: { storeId?: string; year?: number; month?: number; status?: PnlStatus },
  ): Promise<PnlRecord[]> {
    const storeIds = await this.storesService.getStoreIdsForUser(user);
    if (storeIds.length === 0) return [];

    const qb = this.recordRepo
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.inputs', 'inputs')
      .leftJoinAndSelect('r.calculations', 'calc')
      .leftJoinAndSelect('r.store', 'store')
      .where('r.storeId IN (:...storeIds)', { storeIds });

    if (filters.storeId) qb.andWhere('r.storeId = :storeId', { storeId: filters.storeId });
    if (filters.year) qb.andWhere('r.year = :year', { year: filters.year });
    if (filters.month) qb.andWhere('r.month = :month', { month: filters.month });
    if (filters.status) qb.andWhere('r.status = :status', { status: filters.status });

    return qb.orderBy('r.year', 'DESC').addOrderBy('r.month', 'DESC').getMany();
  }

  async saveInputs(user: User, dto: SavePnlDto): Promise<PnlRecord> {
    const record = await this.getOrCreateRecord(user, dto.storeId, dto.year, dto.month);

    if (
      record.status !== PnlStatus.DRAFT &&
      record.status !== PnlStatus.REVISION_REQUESTED
    ) {
      throw new ForbiddenException('Cannot edit a record that is submitted or approved');
    }

    // Upsert inputs
    let inputs = record.inputs;
    if (!inputs) {
      inputs = this.inputsRepo.create({ recordId: record.id });
    }
    Object.assign(inputs, dto.inputs);
    await this.inputsRepo.save(inputs);

    // Recalculate
    await this.recalculate(record.id, inputs);

    return this.recordRepo.findOne({
      where: { id: record.id },
      relations: ['inputs', 'calculations', 'store'],
    });
  }

  async recalculate(recordId: string, inputs?: PnlInputs): Promise<PnlCalculations> {
    if (!inputs) {
      const record = await this.recordRepo.findOne({
        where: { id: recordId },
        relations: ['inputs'],
      });
      inputs = record?.inputs;
    }
    if (!inputs) throw new BadRequestException('No inputs found for calculation');

    const cfg = await this.configService.getConfigMap();

    const inputData: PnlInputData = {
      tc_di: Number(inputs.tc_di),
      ac_di: Number(inputs.ac_di),
      tc_dv: Number(inputs.tc_dv),
      ac_dv: Number(inputs.ac_dv),
      wd: Number(inputs.wd),
      rawMaterialCostRate: Number(inputs.rawMaterialCostRate),
      rawMaterialVarianceRate: Number(inputs.rawMaterialVarianceRate),
      rawMaterialWasteRate: Number(inputs.rawMaterialWasteRate),
      rawMaterialOilRate: Number(inputs.rawMaterialOilRate),
      boxCount: Number(inputs.boxCount),
      boxUnitPrice: cfg[CONFIG_KEYS.BOX_UNIT_PRICE] || 0,
      managerHours: Number(inputs.managerHours),
      assistantManagerCount: Number(inputs.assistantManagerCount),
      assistantManagerHours: Number(inputs.assistantManagerHours),
      assistantManagerSupportHours: Number(inputs.assistantManagerSupportHours),
      tmCount: Number(inputs.tmCount),
      tmHours: Number(inputs.tmHours),
      tmSupportHours: Number(inputs.tmSupportHours),
      hourlyWage: cfg[CONFIG_KEYS.HOURLY_WAGE] || 0,
      rentLease: Number(inputs.rentLease),
      rentManagement: Number(inputs.rentManagement),
      deliveryFlatFeePerOrder: Number(inputs.deliveryFlatFeePerOrder),
      cardFeeRate: cfg[CONFIG_KEYS.CARD_FEE_RATE] || 0,
      deliveryFeeRate: cfg[CONFIG_KEYS.DELIVERY_FEE_RATE] || 0,
      utilityElectricity: Number(inputs.utilityElectricity),
      utilityGas: Number(inputs.utilityGas),
      utilityWater: Number(inputs.utilityWater),
      royaltyRate: cfg[CONFIG_KEYS.ROYALTY_RATE] || 0,
      advertisingRate: Number(inputs.advertisingRate) || cfg[CONFIG_KEYS.ADVERTISING_RATE] || 0,
      otherExpenses1: Number(inputs.otherExpenses1),
      otherExpenses2: Number(inputs.otherExpenses2),
      otherExpenses3: Number(inputs.otherExpenses3),
    };

    const result = calculatePnL(inputData);

    let calc = await this.calcRepo.findOne({ where: { recordId } });
    if (!calc) {
      calc = this.calcRepo.create({ recordId });
    }
    Object.assign(calc, result);
    return this.calcRepo.save(calc);
  }

  async submit(id: string, user: User): Promise<PnlRecord> {
    const record = await this.recordRepo.findOne({
      where: { id },
      relations: ['inputs', 'calculations', 'store'],
    });
    if (!record) throw new NotFoundException('Record not found');
    await this.storesService.assertUserCanAccessStore(user, record.storeId);

    await this.approvalsService.submit(record, user);
    return this.findById(id, user);
  }

  async ocApprove(id: string, user: User, comment?: string): Promise<PnlRecord> {
    return this.ocAction(id, user, 'approve', comment);
  }

  async ocReject(id: string, user: User, comment?: string): Promise<PnlRecord> {
    return this.ocAction(id, user, 'reject', comment);
  }

  async headApprove(id: string, user: User, comment?: string): Promise<PnlRecord> {
    return this.headAction(id, user, 'approve', comment);
  }

  async headReject(id: string, user: User, comment?: string): Promise<PnlRecord> {
    return this.headAction(id, user, 'reject', comment);
  }

  private async ocAction(
    id: string,
    user: User,
    action: 'approve' | 'reject',
    comment?: string,
  ): Promise<PnlRecord> {
    if (user.role !== UserRole.OC && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only OC or Admin can perform this action');
    }
    const record = await this.recordRepo.findOne({
      where: { id },
      relations: ['store'],
    });
    if (!record) throw new NotFoundException('Record not found');
    await this.storesService.assertUserCanAccessStore(user, record.storeId);
    await this.approvalsService.ocAction(record, user, action, comment);
    return this.recordRepo.findOne({ where: { id }, relations: ['inputs', 'calculations', 'store'] });
  }

  private async headAction(
    id: string,
    user: User,
    action: 'approve' | 'reject',
    comment?: string,
  ): Promise<PnlRecord> {
    if (user.role !== UserRole.HEAD && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only Head or Admin can perform this action');
    }
    const record = await this.recordRepo.findOne({
      where: { id },
      relations: ['store'],
    });
    if (!record) throw new NotFoundException('Record not found');
    await this.approvalsService.headAction(record, user, action, comment);
    return this.recordRepo.findOne({ where: { id }, relations: ['inputs', 'calculations', 'store'] });
  }

  async getApprovalHistory(id: string, user: User) {
    const record = await this.recordRepo.findOne({ where: { id } });
    if (!record) throw new NotFoundException('Record not found');
    await this.storesService.assertUserCanAccessStore(user, record.storeId);
    return this.approvalsService.getApprovalHistory(id);
  }
}
