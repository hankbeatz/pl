import {
  Entity, PrimaryGeneratedColumn, Column,
  UpdateDateColumn, CreateDateColumn,
} from 'typeorm';

@Entity('system_configs')
export class SystemConfig {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  key: string;

  @Column('decimal', { precision: 18, scale: 6 })
  value: number;

  @Column({ nullable: true })
  description: string;

  @Column({ nullable: true })
  unit: string; // e.g. "KRW/hr", "%", "KRW"

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
