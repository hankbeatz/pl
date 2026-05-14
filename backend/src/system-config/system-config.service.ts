import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SystemConfig } from '../entities/system-config.entity';

export const CONFIG_KEYS = {
  HOURLY_WAGE: 'hourly_wage',
  BOX_UNIT_PRICE: 'box_unit_price',
  CARD_FEE_RATE: 'card_fee_rate',
  DELIVERY_FEE_RATE: 'delivery_fee_rate',
  ROYALTY_RATE: 'royalty_rate',
  ADVERTISING_RATE: 'advertising_rate',
} as const;

@Injectable()
export class SystemConfigService {
  constructor(
    @InjectRepository(SystemConfig)
    private readonly repo: Repository<SystemConfig>,
  ) {}

  async getAll(): Promise<SystemConfig[]> {
    return this.repo.find();
  }

  async getValue(key: string): Promise<number> {
    const cfg = await this.repo.findOne({ where: { key } });
    if (!cfg) throw new NotFoundException(`Config key "${key}" not found`);
    return Number(cfg.value);
  }

  async getConfigMap(): Promise<Record<string, number>> {
    const all = await this.repo.find();
    return Object.fromEntries(all.map((c) => [c.key, Number(c.value)]));
  }

  async upsert(key: string, value: number, description?: string, unit?: string) {
    let cfg = await this.repo.findOne({ where: { key } });
    if (cfg) {
      cfg.value = value;
      if (description) cfg.description = description;
      if (unit) cfg.unit = unit;
    } else {
      cfg = this.repo.create({ key, value, description, unit });
    }
    return this.repo.save(cfg);
  }

  async bulkUpsert(updates: { key: string; value: number }[]) {
    const results = await Promise.all(updates.map((u) => this.upsert(u.key, u.value)));
    return results;
  }
}
