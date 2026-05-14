import { Controller, Get, Put, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { SystemConfigService } from './system-config.service';
import { JwtAuthGuard, RolesGuard } from '../auth/guards';
import { Roles } from '../auth/decorators';
import { UserRole } from '../entities/user.entity';
import { IsNumber, IsString, IsOptional, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class ConfigUpdateItem {
  @IsString() key: string;
  @IsNumber() value: number;
}

class BulkUpdateDto {
  @IsArray() @ValidateNested({ each: true }) @Type(() => ConfigUpdateItem)
  configs: ConfigUpdateItem[];
}

@ApiTags('System Config')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('system-config')
export class SystemConfigController {
  constructor(private readonly service: SystemConfigService) {}

  @Get()
  getAll() {
    return this.service.getAll();
  }

  @Put()
  @Roles(UserRole.ADMIN)
  bulkUpdate(@Body() dto: BulkUpdateDto) {
    return this.service.bulkUpsert(dto.configs);
  }
}
