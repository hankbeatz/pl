import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { StoresModule } from './stores/stores.module';
import { PnlModule } from './pnl/pnl.module';
import { ApprovalsModule } from './approvals/approvals.module';
import { NotificationsModule } from './notifications/notifications.module';
import { ExportModule } from './export/export.module';
import { SystemConfigModule } from './system-config/system-config.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { User } from './entities/user.entity';
import { Store } from './entities/store.entity';
import { UserStoreMapping } from './entities/user-store-mapping.entity';
import { SystemConfig } from './entities/system-config.entity';
import { PnlRecord } from './entities/pnl-record.entity';
import { PnlInputs } from './entities/pnl-inputs.entity';
import { PnlCalculations } from './entities/pnl-calculations.entity';
import { Approval } from './entities/approval.entity';
import { Notification } from './entities/notification.entity';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (cfg: ConfigService) => ({
        type: 'postgres',
        host: cfg.get('DB_HOST', 'localhost'),
        port: +cfg.get('DB_PORT', 5432),
        username: cfg.get('DB_USER', 'pluser'),
        password: cfg.get('DB_PASS', 'plpass'),
        database: cfg.get('DB_NAME', 'pl_management'),
        entities: [
          User,
          Store,
          UserStoreMapping,
          SystemConfig,
          PnlRecord,
          PnlInputs,
          PnlCalculations,
          Approval,
          Notification,
        ],
        synchronize: cfg.get('NODE_ENV') !== 'production',
        logging: cfg.get('NODE_ENV') === 'development',
      }),
    }),
    AuthModule,
    UsersModule,
    StoresModule,
    PnlModule,
    ApprovalsModule,
    NotificationsModule,
    ExportModule,
    SystemConfigModule,
    DashboardModule,
  ],
})
export class AppModule {}
