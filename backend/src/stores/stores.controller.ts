import {
  Controller, Get, Post, Put, Delete, Param, Body,
  UseGuards, HttpCode,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { StoresService } from './stores.service';
import { JwtAuthGuard, RolesGuard } from '../auth/guards';
import { Roles, CurrentUser } from '../auth/decorators';
import { UserRole, User } from '../entities/user.entity';
import { IsString, IsOptional } from 'class-validator';

class CreateStoreDto {
  @IsString() code: string;
  @IsString() name: string;
  @IsOptional() @IsString() address?: string;
  @IsOptional() @IsString() region?: string;
}

class AssignOcDto {
  @IsString() ocUserId: string;
}

@ApiTags('Stores')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('stores')
export class StoresController {
  constructor(private readonly storesService: StoresService) {}

  @Get()
  getMyStores(@CurrentUser() user: User) {
    return this.storesService.getStoresForUser(user);
  }

  @Get('all')
  @Roles(UserRole.ADMIN, UserRole.HEAD)
  getAll() {
    return this.storesService.findAll();
  }

  @Post()
  @Roles(UserRole.ADMIN)
  create(@Body() dto: CreateStoreDto) {
    return this.storesService.create(dto);
  }

  @Put(':id')
  @Roles(UserRole.ADMIN)
  update(@Param('id') id: string, @Body() dto: Partial<CreateStoreDto>) {
    return this.storesService.update(id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @HttpCode(204)
  delete(@Param('id') id: string) {
    return this.storesService.delete(id);
  }

  @Post(':id/assign-oc')
  @Roles(UserRole.ADMIN)
  assignOc(@Param('id') storeId: string, @Body() dto: AssignOcDto) {
    return this.storesService.assignOcToStore(dto.ocUserId, storeId);
  }

  @Delete(':id/assign-oc/:ocUserId')
  @Roles(UserRole.ADMIN)
  @HttpCode(204)
  removeOc(@Param('id') storeId: string, @Param('ocUserId') ocUserId: string) {
    return this.storesService.removeOcFromStore(ocUserId, storeId);
  }
}
