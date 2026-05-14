import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Approval } from '../entities/approval.entity';
import { PnlRecord } from '../entities/pnl-record.entity';
import { User } from '../entities/user.entity';
import { UserStoreMapping } from '../entities/user-store-mapping.entity';
import { ApprovalsService } from './approvals.service';
import { NotificationsModule } from '../notifications/notifications.module';
import { StoresModule } from '../stores/stores.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Approval, PnlRecord, User, UserStoreMapping]),
    NotificationsModule,
    StoresModule,
  ],
  providers: [ApprovalsService],
  exports: [ApprovalsService],
})
export class ApprovalsModule {}
