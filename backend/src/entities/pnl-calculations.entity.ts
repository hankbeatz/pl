import {
  Entity, PrimaryGeneratedColumn, Column, OneToOne,
  JoinColumn, CreateDateColumn,
} from 'typeorm';
import { PnlRecord } from './pnl-record.entity';

const dec = (precision = 16, scale = 4) => ({
  type: 'decimal' as const,
  precision,
  scale,
  default: 0,
});

@Entity('pnl_calculations')
export class PnlCalculations {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  recordId: string;

  @OneToOne(() => PnlRecord, (r) => r.calculations, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'recordId' })
  record: PnlRecord;

  // ── Sales ──────────────────────────────────────────────
  @Column(dec())
  ads_di: number;

  @Column(dec())
  ads_dv: number;

  @Column(dec())
  ads: number;

  @Column(dec(16, 2))
  sales: number;

  @Column(dec(16, 2))
  sales_dv: number;

  // ── 원재료 ─────────────────────────────────────────────
  @Column(dec())
  rawMaterialRate: number; // sum of rates

  @Column(dec(16, 2))
  rawMaterialCost: number;

  // ── 물류비 ─────────────────────────────────────────────
  @Column(dec(16, 2))
  logisticsCost: number;

  @Column(dec())
  logisticsRate: number;

  // ── 인건비 ─────────────────────────────────────────────
  @Column(dec())
  totalWorkHours: number;

  @Column(dec(16, 2))
  laborCost: number;

  @Column(dec())
  laborRate: number;

  // ── 임대료 ─────────────────────────────────────────────
  @Column(dec(16, 2))
  rentCost: number;

  @Column(dec())
  rentRate: number;

  // ── 배달비 ─────────────────────────────────────────────
  @Column(dec(16, 2))
  cardFee: number;

  @Column(dec(16, 2))
  deliveryCommission: number;

  @Column(dec(16, 2))
  deliveryFixedCost: number;

  @Column(dec(16, 2))
  totalDeliveryCost: number;

  @Column(dec())
  deliveryRate: number;

  // ── 수도광열비 ─────────────────────────────────────────
  @Column(dec(16, 2))
  utilityCost: number;

  @Column(dec())
  utilityRate: number;

  // ── 로열티 ─────────────────────────────────────────────
  @Column(dec(16, 2))
  royaltyCost: number;

  @Column(dec())
  royaltyRate: number;

  // ── 광고비 ─────────────────────────────────────────────
  @Column(dec(16, 2))
  advertisingCost: number;

  @Column(dec())
  advertisingRate: number;

  // ── 기타 ────────────────────────────────────────────────
  @Column(dec(16, 2))
  otherCost: number;

  @Column(dec())
  otherRate: number;

  // ── Totals ─────────────────────────────────────────────
  @Column(dec(16, 2))
  totalDirectCost: number; // B.직접비

  @Column(dec(16, 2))
  ebitda: number;

  @Column(dec())
  ebitdaRate: number; // %revenue

  @CreateDateColumn()
  calculatedAt: Date;
}
