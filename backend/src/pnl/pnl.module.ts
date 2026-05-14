import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PnlRecord } from '../entities/pnl-record.entity';
import { PnlInputs } from '../entities/pnl-inputs.entity';
import { PnlCalculations } from '../entities/pnl-calculations.entity';
import { PnlService } from './pnl.service';
import { PnlController } from './pnl.controller';
import { ApprovalsModule } from '../approvals/approvals.module';
import { StoresModule } from '../stores/stores.module';
import { SystemConfigModule } from '../system-config/system-config.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([PnlRecord, PnlInputs, PnlCalculations]),
    ApprovalsModule,
    StoresModule,
    SystemConfigModule,
  ],
  providers: [PnlService],
  controllers: [PnlController],
  exports: [PnlService],
})
export class PnlModule {}
