import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Put,
} from '@nestjs/common';
import type { AuthUser, Notification } from '@vola/shared';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { NotificationsService } from './notifications.service.js';

@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get('unread')
  findUnread(@CurrentUser() user: AuthUser): Promise<Notification[]> {
    return this.notificationsService.findUnread(user);
  }

  @Put(':notificationId/read')
  @HttpCode(HttpStatus.NO_CONTENT)
  markAsRead(
    @CurrentUser() user: AuthUser,
    @Param('notificationId', ParseIntPipe) notificationId: number,
  ): Promise<void> {
    return this.notificationsService.markAsRead(user, notificationId);
  }
}
