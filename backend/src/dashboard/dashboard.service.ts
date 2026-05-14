import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PnlRecord, PnlStatus } from '../entities/pnl-record.entity';
import { PnlCalculations } from '../entities/pnl-calculations.entity';
import { Store } from '../entities/store.entity';
import { User, UserRole } from '../entities/user.entity';
import { StoresService } from '../stores/stores.service';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(PnlRecord) private readonly recordRepo: Repository<PnlRecord>,
    @InjectRepository(PnlCalculations) private readonly calcRepo: Repository<PnlCalculations>,
    @InjectRepository(Store) private readonly storeRepo: Repository<Store>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    private readonly storesService: StoresService,
  ) {}

  private async getBaseQuery(user: User, yearFrom?: number, yearTo?: number, monthFrom?: number, monthTo?: number) {
    const storeIds = await this.storesService.getStoreIdsForUser(user);
    if (!storeIds.length) return null;

    const qb = this.recordRepo
      .createQueryBuilder('r')
      .innerJoinAndSelect('r.calculations', 'calc')
      .innerJoinAndSelect('r.store', 'store')
      .where('r.storeId IN (:...storeIds)', { storeIds })
      .andWhere('r.status = :status', { status: PnlStatus.FINAL_APPROVED });

    if (yearFrom) qb.andWhere('r.year >= :yearFrom', { yearFrom });
    if (yearTo) qb.andWhere('r.year <= :yearTo', { yearTo });
    if (monthFrom) qb.andWhere('r.month >= :monthFrom', { monthFrom });
    if (monthTo) qb.andWhere('r.month <= :monthTo', { monthTo });

    return qb;
  }

  async getKpis(user: User, filters: any = {}) {
    const qb = await this.getBaseQuery(user, filters.yearFrom, filters.yearTo);
    if (!qb) return { totalSales: 0, totalCost: 0, totalEbitda: 0, avgMargin: 0, storeCount: 0 };

    const records = await qb.getMany();
    const totalSales = records.reduce((s, r) => s + Number(r.calculations?.sales || 0), 0);
    const totalCost = records.reduce((s, r) => s + Number(r.calculations?.totalDirectCost || 0), 0);
    const totalEbitda = records.reduce((s, r) => s + Number(r.calculations?.ebitda || 0), 0);
    const margins = records
      .filter((r) => Number(r.calculations?.sales) > 0)
      .map((r) => Number(r.calculations?.ebitdaRate || 0));
    const avgMargin = margins.length ? margins.reduce((s, v) => s + v, 0) / margins.length : 0;
    const storeIds = [...new Set(records.map((r) => r.storeId))];

    return {
      totalSales: Math.round(totalSales),
      totalCost: Math.round(totalCost),
      totalEbitda: Math.round(totalEbitda),
      avgMargin: Math.round(avgMargin * 10000) / 100,
      storeCount: storeIds.length,
    };
  }

  async getMonthlySalesTrend(user: User, year: number) {
    const storeIds = await this.storesService.getStoreIdsForUser(user);
    if (!storeIds.length) return [];

    const rows = await this.recordRepo
      .createQueryBuilder('r')
      .innerJoinAndSelect('r.calculations', 'calc')
      .where('r.storeId IN (:...storeIds)', { storeIds })
      .andWhere('r.year = :year', { year })
      .andWhere('r.status = :status', { status: PnlStatus.FINAL_APPROVED })
      .getMany();

    const byMonth: Record<number, { sales: number; ebitda: number; sales_di: number; sales_dv: number }> = {};
    for (let m = 1; m <= 12; m++) byMonth[m] = { sales: 0, ebitda: 0, sales_di: 0, sales_dv: 0 };

    for (const r of rows) {
      const m = r.month;
      byMonth[m].sales += Number(r.calculations?.sales || 0);
      byMonth[m].ebitda += Number(r.calculations?.ebitda || 0);
      byMonth[m].sales_dv += Number(r.calculations?.sales_dv || 0);
      byMonth[m].sales_di += Number(r.calculations?.sales || 0) - Number(r.calculations?.sales_dv || 0);
    }

    return Object.entries(byMonth).map(([month, data]) => ({
      month: parseInt(month),
      ...data,
    }));
  }

  async getStoreComparison(user: User, year: number, month?: number) {
    const storeIds = await this.storesService.getStoreIdsForUser(user);
    if (!storeIds.length) return [];

    const qb = this.recordRepo
      .createQueryBuilder('r')
      .innerJoinAndSelect('r.calculations', 'calc')
      .innerJoinAndSelect('r.store', 'store')
      .where('r.storeId IN (:...storeIds)', { storeIds })
      .andWhere('r.year = :year', { year })
      .andWhere('r.status = :status', { status: PnlStatus.FINAL_APPROVED });

    if (month) qb.andWhere('r.month = :month', { month });

    const records = await qb.getMany();

    const storeMap: Record<string, { name: string; sales: number; ebitda: number; margin: number }> = {};
    for (const r of records) {
      if (!storeMap[r.storeId]) {
        storeMap[r.storeId] = { name: r.store?.name || '', sales: 0, ebitda: 0, margin: 0 };
      }
      storeMap[r.storeId].sales += Number(r.calculations?.sales || 0);
      storeMap[r.storeId].ebitda += Number(r.calculations?.ebitda || 0);
    }

    return Object.values(storeMap).map((s) => ({
      ...s,
      sales: Math.round(s.sales),
      ebitda: Math.round(s.ebitda),
      margin: s.sales > 0 ? Math.round((s.ebitda / s.sales) * 10000) / 100 : 0,
    })).sort((a, b) => b.sales - a.sales);
  }

  async getCostBreakdown(user: User, year: number, storeId?: string) {
    const storeIds = await this.storesService.getStoreIdsForUser(user);
    const filteredIds = storeId ? storeIds.filter((id) => id === storeId) : storeIds;
    if (!filteredIds.length) return {};

    const rows = await this.recordRepo
      .createQueryBuilder('r')
      .innerJoinAndSelect('r.calculations', 'calc')
      .where('r.storeId IN (:...storeIds)', { storeIds: filteredIds })
      .andWhere('r.year = :year', { year })
      .andWhere('r.status = :status', { status: PnlStatus.FINAL_APPROVED })
      .getMany();

    const totals = {
      rawMaterial: 0, logistics: 0, labor: 0, rent: 0,
      delivery: 0, utility: 0, royalty: 0, advertising: 0, other: 0,
    };

    for (const r of rows) {
      const c = r.calculations;
      if (!c) continue;
      totals.rawMaterial += Number(c.rawMaterialCost);
      totals.logistics += Number(c.logisticsCost);
      totals.labor += Number(c.laborCost);
      totals.rent += Number(c.rentCost);
      totals.delivery += Number(c.totalDeliveryCost);
      totals.utility += Number(c.utilityCost);
      totals.royalty += Number(c.royaltyCost);
      totals.advertising += Number(c.advertisingCost);
      totals.other += Number(c.otherCost);
    }

    return Object.fromEntries(
      Object.entries(totals).map(([k, v]) => [k, Math.round(v)]),
    );
  }

  async getAdminStats() {
    const [totalStores, totalUsers, totalSubmissions] = await Promise.all([
      this.storeRepo.count({ where: { isActive: true } }),
      this.userRepo.count({ where: { isActive: true } }),
      this.recordRepo.count(),
    ]);

    const statusCounts = await this.recordRepo
      .createQueryBuilder('r')
      .select('r.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('r.status')
      .getRawMany();

    const approvedCount = statusCounts.find((s) => s.status === PnlStatus.FINAL_APPROVED)?.count || 0;
    const approvalRate = totalSubmissions > 0
      ? Math.round((Number(approvedCount) / totalSubmissions) * 100)
      : 0;

    const monthlyActivity = await this.recordRepo
      .createQueryBuilder('r')
      .select('r.year', 'year')
      .addSelect('r.month', 'month')
      .addSelect('COUNT(*)', 'count')
      .groupBy('r.year')
      .addGroupBy('r.month')
      .orderBy('r.year', 'DESC')
      .addOrderBy('r.month', 'DESC')
      .limit(12)
      .getRawMany();

    return {
      totalStores,
      totalUsers,
      totalSubmissions,
      approvalRate,
      statusCounts,
      monthlyActivity,
    };
  }

  async getUnderperformingStores(user: User, year: number, month?: number, marginThreshold = 0) {
    const comparison = await this.getStoreComparison(user, year, month);
    return comparison.filter((s) => s.margin < marginThreshold || s.ebitda < 0);
  }
}
