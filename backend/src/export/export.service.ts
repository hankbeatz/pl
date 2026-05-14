import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as ExcelJS from 'exceljs';
import { PnlRecord, PnlStatus } from '../entities/pnl-record.entity';
import { Approval } from '../entities/approval.entity';
import { User } from '../entities/user.entity';
import { StoresService } from '../stores/stores.service';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const pct = (n: number) => `${(Number(n) * 100).toFixed(2)}%`;
const krw = (n: number) => Math.round(Number(n)).toLocaleString();

@Injectable()
export class ExportService {
  constructor(
    @InjectRepository(PnlRecord) private readonly recordRepo: Repository<PnlRecord>,
    @InjectRepository(Approval) private readonly approvalRepo: Repository<Approval>,
    private readonly storesService: StoresService,
  ) {}

  async exportToExcel(
    user: User,
    filters: { storeId?: string; yearFrom?: number; yearTo?: number; status?: PnlStatus },
  ): Promise<Buffer> {
    const storeIds = await this.storesService.getStoreIdsForUser(user);
    const filteredIds = filters.storeId
      ? storeIds.filter((id) => id === filters.storeId)
      : storeIds;

    const qb = this.recordRepo
      .createQueryBuilder('r')
      .innerJoinAndSelect('r.inputs', 'inputs')
      .innerJoinAndSelect('r.calculations', 'calc')
      .innerJoinAndSelect('r.store', 'store')
      .where('r.storeId IN (:...storeIds)', { storeIds: filteredIds });

    if (filters.yearFrom) qb.andWhere('r.year >= :yearFrom', { yearFrom: filters.yearFrom });
    if (filters.yearTo) qb.andWhere('r.year <= :yearTo', { yearTo: filters.yearTo });
    if (filters.status) qb.andWhere('r.status = :status', { status: filters.status });

    const records = await qb.orderBy('r.year', 'DESC').addOrderBy('r.month', 'DESC').getMany();

    const wb = new ExcelJS.Workbook();
    wb.creator = 'P&L Management System';
    wb.created = new Date();

    const ws = wb.addWorksheet('P&L Data', { views: [{ state: 'frozen', xSplit: 3, ySplit: 2 }] });

    const headerStyle: Partial<ExcelJS.Style> = {
      font: { bold: true, color: { argb: 'FFFFFFFF' } },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2D5016' } },
      alignment: { horizontal: 'center', vertical: 'middle', wrapText: true },
      border: {
        top: { style: 'thin' }, bottom: { style: 'thin' },
        left: { style: 'thin' }, right: { style: 'thin' },
      },
    };

    const headers = [
      'Store', 'Year', 'Month', 'Status',
      // Sales Drivers
      'T/C DI', 'A/C DI', 'T/C DV', 'A/C DV', 'WD',
      // Sales
      'ADS DI', 'ADS DV', 'ADS', 'Sales', 'Sales DV',
      // Costs
      '원재료율', '원재료', '물류비', '물류율',
      '총근무시간', '인건비', '인건비율',
      '임대료', '임대율',
      '카드수수료', '배달수수료', '고정배달비', '총배달비', '배달율',
      '수도광열비', '수광율',
      '로열티', '로율',
      '광고비', '광고율',
      '기타', '기타율',
      'B.직접비', 'EBITDA', 'EBITDA%',
      // Approval
      'Submitted At', 'OC Approved At', 'Final Approved At',
    ];

    ws.addRow([]); // row 1 header group
    ws.addRow(headers);

    const hRow = ws.getRow(2);
    hRow.height = 40;
    hRow.eachCell((cell) => { Object.assign(cell, headerStyle); });

    for (const record of records) {
      const i = record.inputs;
      const c = record.calculations;

      ws.addRow([
        record.store?.name,
        record.year,
        MONTHS[record.month - 1],
        record.status,
        // Inputs
        i?.tc_di, i?.ac_di, i?.tc_dv, i?.ac_dv, i?.wd,
        // Calcs
        c?.ads_di, c?.ads_dv, c?.ads, krw(c?.sales), krw(c?.sales_dv),
        pct(c?.rawMaterialRate), krw(c?.rawMaterialCost), krw(c?.logisticsCost), pct(c?.logisticsRate),
        c?.totalWorkHours, krw(c?.laborCost), pct(c?.laborRate),
        krw(c?.rentCost), pct(c?.rentRate),
        krw(c?.cardFee), krw(c?.deliveryCommission), krw(c?.deliveryFixedCost), krw(c?.totalDeliveryCost), pct(c?.deliveryRate),
        krw(c?.utilityCost), pct(c?.utilityRate),
        krw(c?.royaltyCost), pct(c?.royaltyRate),
        krw(c?.advertisingCost), pct(c?.advertisingRate),
        krw(c?.otherCost), pct(c?.otherRate),
        krw(c?.totalDirectCost), krw(c?.ebitda), pct(c?.ebitdaRate),
        record.submittedAt ? new Date(record.submittedAt).toLocaleDateString() : '',
        record.ocApprovedAt ? new Date(record.ocApprovedAt).toLocaleDateString() : '',
        record.headApprovedAt ? new Date(record.headApprovedAt).toLocaleDateString() : '',
      ]);
    }

    ws.columns.forEach((col) => { col.width = 14; });
    ws.getColumn(1).width = 20;

    const buffer = await wb.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }
}
