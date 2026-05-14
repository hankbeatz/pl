import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PnlRecord } from '../entities/pnl-record.entity';
import { PnlCalculations } from '../entities/pnl-calculations.entity';
import { Store } from '../entities/store.entity';
import { User } from '../entities/user.entity';
import { DashboardService } from './dashboard.service';
import { DashboardController } from './dashboard.controller';
import { StoresModule } from '../stores/stores.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([PnlRecord, PnlCalculations, Store, User]),
    StoresModule,
  ],
  providers: [DashboardService],
  controllers: [DashboardController],
  exports: [DashboardService],
})
export class DashboardModule {}
