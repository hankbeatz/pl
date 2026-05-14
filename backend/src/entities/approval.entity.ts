import {
  Entity, PrimaryGeneratedColumn, Column, ManyToOne,
  CreateDateColumn, JoinColumn,
} from 'typeorm';
import { User } from './user.entity';
import { PnlRecord } from './pnl-record.entity';

export enum ApprovalAction {
  SUBMIT = 'submit',
  OC_APPROVE = 'oc_approve',
  OC_REJECT = 'oc_reject',
  HEAD_APPROVE = 'head_approve',
  HEAD_REJECT = 'head_reject',
}

@Entity('approvals')
export class Approval {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  pnlRecordId: string;

  @Column()
  reviewerId: string;

  @Column({ type: 'enum', enum: ApprovalAction })
  action: ApprovalAction;

  @Column({ nullable: true, type: 'text' })
  comment: string;

  @ManyToOne(() => PnlRecord, (r) => r.approvals, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'pnlRecordId' })
  pnlRecord: PnlRecord;

  @ManyToOne(() => User, (u) => u.approvals)
  @JoinColumn({ name: 'reviewerId' })
  reviewer: User;

  @CreateDateColumn()
  createdAt: Date;
}
