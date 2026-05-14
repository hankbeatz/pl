import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PnlRecord } from '../entities/pnl-record.entity';
import { Approval } from '../entities/approval.entity';
import { ExportService } from './export.service';
import { ExportController } from './export.controller';
import { StoresModule } from '../stores/stores.module';

@Module({
  imports: [TypeOrmModule.forFeature([PnlRecord, Approval]), StoresModule],
  providers: [ExportService],
  controllers: [ExportController],
})
export class ExportModule {}
