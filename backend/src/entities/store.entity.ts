import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  UpdateDateColumn, OneToMany,
} from 'typeorm';
import { UserStoreMapping } from './user-store-mapping.entity';
import { PnlRecord } from './pnl-record.entity';

@Entity('stores')
export class Store {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  code: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  address: string;

  @Column({ nullable: true })
  region: string;

  @Column({ default: true })
  isActive: boolean;

  @OneToMany(() => UserStoreMapping, (m) => m.store)
  userMappings: UserStoreMapping[];

  @OneToMany(() => PnlRecord, (r) => r.store)
  pnlRecords: PnlRecord[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
