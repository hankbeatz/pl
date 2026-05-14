import {
  Controller, Get, Post, Put, Param, Body, Query,
  UseGuards, HttpCode,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { PnlService, SavePnlDto } from './pnl.service';
import { JwtAuthGuard, RolesGuard } from '../auth/guards';
import { Roles, CurrentUser } from '../auth/decorators';
import { UserRole, User } from '../entities/user.entity';
import { PnlStatus } from '../entities/pnl-record.entity';
import { IsString, IsOptional, IsNumber, IsInt, Min, Max, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';

class SaveInputsDto {
  @IsString() storeId: string;
  @IsInt() @Min(2020) year: number;
  @IsInt() @Min(1) @Max(12) month: number;
  inputs: any;
}

class ActionDto {
  @IsOptional() @IsString() comment?: string;
}

@ApiTags('P&L')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('pnl')
export class PnlController {
  constructor(private readonly pnlService: PnlService) {}

  @Get()
  findAll(
    @CurrentUser() user: User,
    @Query('storeId') storeId?: string,
    @Query('year') year?: string,
    @Query('month') month?: string,
    @Query('status') status?: PnlStatus,
  ) {
    return this.pnlService.findAll(user, {
      storeId,
      year: year ? parseInt(year) : undefined,
      month: month ? parseInt(month) : undefined,
      status,
    });
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: User) {
    return this.pnlService.findById(id, user);
  }

  @Get(':id/approvals')
  getApprovalHistory(@Param('id') id: string, @CurrentUser() user: User) {
    return this.pnlService.getApprovalHistory(id, user);
  }

  @Post('draft')
  saveDraft(@Body() dto: SaveInputsDto, @CurrentUser() user: User) {
    return this.pnlService.saveInputs(user, dto as SavePnlDto);
  }

  @Post(':id/submit')
  @HttpCode(200)
  submit(@Param('id') id: string, @CurrentUser() user: User) {
    return this.pnlService.submit(id, user);
  }

  @Post(':id/oc-approve')
  @Roles(UserRole.OC, UserRole.ADMIN)
  @HttpCode(200)
  ocApprove(@Param('id') id: string, @CurrentUser() user: User, @Body() dto: ActionDto) {
    return this.pnlService.ocApprove(id, user, dto.comment);
  }

  @Post(':id/oc-reject')
  @Roles(UserRole.OC, UserRole.ADMIN)
  @HttpCode(200)
  ocReject(@Param('id') id: string, @CurrentUser() user: User, @Body() dto: ActionDto) {
    return this.pnlService.ocReject(id, user, dto.comment);
  }

  @Post(':id/head-approve')
  @Roles(UserRole.HEAD, UserRole.ADMIN)
  @HttpCode(200)
  headApprove(@Param('id') id: string, @CurrentUser() user: User, @Body() dto: ActionDto) {
    return this.pnlService.headApprove(id, user, dto.comment);
  }

  @Post(':id/head-reject')
  @Roles(UserRole.HEAD, UserRole.ADMIN)
  @HttpCode(200)
  headReject(@Param('id') id: string, @CurrentUser() user: User, @Body() dto: ActionDto) {
    return this.pnlService.headReject(id, user, dto.comment);
  }
}
