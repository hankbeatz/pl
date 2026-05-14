import { Controller, Get, Put, Param, UseGuards, HttpCode } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../auth/guards';
import { CurrentUser } from '../auth/decorators';
import { User } from '../entities/user.entity';

@ApiTags('Notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly service: NotificationsService) {}

  @Get()
  getMyNotifications(@CurrentUser() user: User) {
    return this.service.getForUser(user.id);
  }

  @Get('unread-count')
  getUnreadCount(@CurrentUser() user: User) {
    return this.service.getUnreadCount(user.id).then((count) => ({ count }));
  }

  @Put(':id/read')
  @HttpCode(204)
  markRead(@Param('id') id: string, @CurrentUser() user: User) {
    return this.service.markRead(id, user.id);
  }

  @Put('read-all')
  @HttpCode(204)
  markAllRead(@CurrentUser() user: User) {
    return this.service.markAllRead(user.id);
  }
}
