import {
  Entity, PrimaryGeneratedColumn, Column, ManyToOne,
  OneToOne, OneToMany, CreateDateColumn, UpdateDateColumn,
  JoinColumn, Index,
} from 'typeorm';
import { Store } from './store.entity';
import { PnlInputs } from './pnl-inputs.entity';
import { PnlCalculations } from './pnl-calculations.entity';
import { Approval } from './approval.entity';

export enum PnlStatus {
  DRAFT = 'draft',
  SUBMITTED = 'submitted',
  OC_REVIEW = 'oc_review',
  OC_APPROVED = 'oc_approved',
  HEAD_REVIEW = 'head_review',
  FINAL_APPROVED = 'final_approved',
  REVISION_REQUESTED = 'revision_requested',
}

@Entity('pnl_records')
@Index(['storeId', 'year', 'month'])
@Index(['status'])
export class PnlRecord {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  storeId: string;

  @Column('int')
  year: number;

  @Column('int')
  month: number;

  @Column({ type: 'enum', enum: PnlStatus, default: PnlStatus.DRAFT })
  status: PnlStatus;

  @Column('int', { default: 1 })
  version: number;

  @Column({ nullable: true })
  submittedById: string;

  @Column({ nullable: true })
  submittedAt: Date;

  @Column({ nullable: true })
  ocApprovedById: string;

  @Column({ nullable: true })
  ocApprovedAt: Date;

  @Column({ nullable: true })
  headApprovedById: string;

  @Column({ nullable: true })
  headApprovedAt: Date;

  @ManyToOne(() => Store, (s) => s.pnlRecords, { eager: true })
  @JoinColumn({ name: 'storeId' })
  store: Store;

  @OneToOne(() => PnlInputs, (i) => i.record, { cascade: true })
  inputs: PnlInputs;

  @OneToOne(() => PnlCalculations, (c) => c.record, { cascade: true })
  calculations: PnlCalculations;

  @OneToMany(() => Approval, (a) => a.pnlRecord)
  approvals: Approval[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
