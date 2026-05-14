import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  UpdateDateColumn, OneToMany,
} from 'typeorm';
import { UserStoreMapping } from './user-store-mapping.entity';
import { Approval } from './approval.entity';
import { Notification } from './notification.entity';

export enum UserRole {
  STORE_MANAGER = 'store_manager',
  OC = 'oc',
  HEAD = 'head',
  ADMIN = 'admin',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column()
  passwordHash: string;

  @Column()
  name: string;

  @Column({ type: 'enum', enum: UserRole, default: UserRole.STORE_MANAGER })
  role: UserRole;

  @Column({ default: true })
  isActive: boolean;

  @Column({ nullable: true })
  storeId: string; // for store managers — their assigned store

  @OneToMany(() => UserStoreMapping, (m) => m.user)
  storeMappings: UserStoreMapping[];

  @OneToMany(() => Approval, (a) => a.reviewer)
  approvals: Approval[];

  @OneToMany(() => Notification, (n) => n.user)
  notifications: Notification[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
