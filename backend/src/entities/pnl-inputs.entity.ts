import {
  Entity, PrimaryGeneratedColumn, Column, OneToOne,
  JoinColumn, CreateDateColumn, UpdateDateColumn,
} from 'typeorm';
import { PnlRecord } from './pnl-record.entity';

@Entity('pnl_inputs')
export class PnlInputs {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  recordId: string;

  @OneToOne(() => PnlRecord, (r) => r.inputs, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'recordId' })
  record: PnlRecord;

  // ── Sales Drivers ──────────────────────────────────────
  @Column('decimal', { precision: 12, scale: 2, default: 0 })
  tc_di: number; // Transaction Count Dine-In

  @Column('decimal', { precision: 12, scale: 2, default: 0 })
  ac_di: number; // Average Check Dine-In

  @Column('decimal', { precision: 12, scale: 2, default: 0 })
  tc_dv: number; // Transaction Count Delivery

  @Column('decimal', { precision: 12, scale: 2, default: 0 })
  ac_dv: number; // Average Check Delivery

  @Column('int', { default: 30 })
  wd: number; // Working Days

  // ── 원재료 (Raw Materials) ────────────────────────────
  @Column('decimal', { precision: 8, scale: 4, default: 0 })
  rawMaterialCostRate: number; // 원가 %

  @Column('decimal', { precision: 8, scale: 4, default: 0 })
  rawMaterialVarianceRate: number; // 편차 %

  @Column('decimal', { precision: 8, scale: 4, default: 0 })
  rawMaterialWasteRate: number; // 폐기 %

  @Column('decimal', { precision: 8, scale: 4, default: 0 })
  rawMaterialOilRate: number; // 폐유 %

  // ── 물류비 (Logistics) ───────────────────────────────
  @Column('decimal', { precision: 12, scale: 2, default: 0 })
  boxCount: number; // BOX 수

  // ── 인건비 (Labor) ────────────────────────────────────
  @Column('decimal', { precision: 8, scale: 2, default: 0 })
  managerHours: number; // 점장 시간

  @Column('int', { default: 0 })
  assistantManagerCount: number; // 매니저 수

  @Column('decimal', { precision: 8, scale: 2, default: 0 })
  assistantManagerHours: number; // 매니저 시간

  @Column('decimal', { precision: 8, scale: 2, default: 0 })
  assistantManagerSupportHours: number; // 매니저 지원시간

  @Column('int', { default: 0 })
  tmCount: number; // TM 수

  @Column('decimal', { precision: 8, scale: 2, default: 0 })
  tmHours: number; // TM 시간

  @Column('decimal', { precision: 8, scale: 2, default: 0 })
  tmSupportHours: number; // TM 지원시간

  // ── 임대료 (Rent) ─────────────────────────────────────
  @Column('decimal', { precision: 14, scale: 2, default: 0 })
  rentLease: number; // 임차료

  @Column('decimal', { precision: 14, scale: 2, default: 0 })
  rentManagement: number; // 관리비

  // ── 배달비 (Delivery Fee) ─────────────────────────────
  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  deliveryFlatFeePerOrder: number; // 배달비 (flat fee per order)

  // ── 수도광열비 (Utilities) ────────────────────────────
  @Column('decimal', { precision: 14, scale: 2, default: 0 })
  utilityElectricity: number; // 전기

  @Column('decimal', { precision: 14, scale: 2, default: 0 })
  utilityGas: number; // 가스

  @Column('decimal', { precision: 14, scale: 2, default: 0 })
  utilityWater: number; // 수도

  // ── 광고율 (Advertising Rate) ─────────────────────────
  @Column('decimal', { precision: 8, scale: 4, default: 0 })
  advertisingRate: number; // 광고율

  // ── 기타 (Other Expenses) ─────────────────────────────
  @Column('decimal', { precision: 14, scale: 2, default: 0 })
  otherExpenses1: number;

  @Column('decimal', { precision: 14, scale: 2, default: 0 })
  otherExpenses2: number;

  @Column('decimal', { precision: 14, scale: 2, default: 0 })
  otherExpenses3: number;

  @Column({ nullable: true })
  otherExpenses1Label: string;

  @Column({ nullable: true })
  otherExpenses2Label: string;

  @Column({ nullable: true })
  otherExpenses3Label: string;

  @Column({ nullable: true })
  notes: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
