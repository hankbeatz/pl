import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard, RolesGuard } from '../auth/guards';
import { Roles, CurrentUser } from '../auth/decorators';
import { UserRole, User } from '../entities/user.entity';

@ApiTags('Dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('kpis')
  getKpis(
    @CurrentUser() user: User,
    @Query('yearFrom') yearFrom?: string,
    @Query('yearTo') yearTo?: string,
  ) {
    return this.dashboardService.getKpis(user, {
      yearFrom: yearFrom ? parseInt(yearFrom) : undefined,
      yearTo: yearTo ? parseInt(yearTo) : undefined,
    });
  }

  @Get('monthly-trend')
  getMonthlySalesTrend(
    @CurrentUser() user: User,
    @Query('year') year: string,
  ) {
    return this.dashboardService.getMonthlySalesTrend(user, parseInt(year) || new Date().getFullYear());
  }

  @Get('store-comparison')
  getStoreComparison(
    @CurrentUser() user: User,
    @Query('year') year: string,
    @Query('month') month?: string,
  ) {
    return this.dashboardService.getStoreComparison(
      user,
      parseInt(year) || new Date().getFullYear(),
      month ? parseInt(month) : undefined,
    );
  }

  @Get('cost-breakdown')
  getCostBreakdown(
    @CurrentUser() user: User,
    @Query('year') year: string,
    @Query('storeId') storeId?: string,
  ) {
    return this.dashboardService.getCostBreakdown(
      user,
      parseInt(year) || new Date().getFullYear(),
      storeId,
    );
  }

  @Get('admin-stats')
  @Roles(UserRole.ADMIN)
  getAdminStats() {
    return this.dashboardService.getAdminStats();
  }

  @Get('underperforming')
  @Roles(UserRole.OC, UserRole.HEAD, UserRole.ADMIN)
  getUnderperforming(
    @CurrentUser() user: User,
    @Query('year') year: string,
    @Query('month') month?: string,
    @Query('threshold') threshold?: string,
  ) {
    return this.dashboardService.getUnderperformingStores(
      user,
      parseInt(year) || new Date().getFullYear(),
      month ? parseInt(month) : undefined,
      threshold ? parseFloat(threshold) : 0,
    );
  }
}
