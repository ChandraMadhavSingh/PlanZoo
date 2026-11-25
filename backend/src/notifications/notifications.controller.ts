import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { NotificationsService } from './notifications.service';

@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  async getAll(
    @Query('userId') userId?: string,
    @Query('identifiers') identifiers?: string,
    @Query('role') role?: string,
    @Query('admin') admin?: string
  ) {
    if (admin === 'true' || userId === 'admin' || role === 'admin') {
      const data = await this.notificationsService.findAllAdmin();
      const unreadCount = await this.notificationsService.getUnreadCount({ userId: 'admin', role: 'admin' });
      return {
        success: true,
        unreadCount,
        data,
      };
    }

    const idsList = identifiers
      ? identifiers.split(',').map((s) => s.trim()).filter(Boolean)
      : (userId ? [userId.trim()] : []);

    const params = {
      userId: userId || undefined,
      identifiers: idsList,
      role,
    };

    const unreadCount = await this.notificationsService.getUnreadCount(params);
    const data = await this.notificationsService.findAll(params);
    return {
      success: true,
      unreadCount,
      data,
    };
  }

  @Post()
  async createNotification(@Body() body: any) {
    const data = await this.notificationsService.createNotification(body);
    return {
      success: true,
      message: 'Notification created successfully in database',
      data,
    };
  }

  @Put(':id/read')
  async markRead(@Param('id') id: string) {
    const updated = await this.notificationsService.markAsRead(id);
    return {
      success: true,
      data: updated,
    };
  }

  @Put('read-all')
  async markAllRead(
    @Query('userId') userId?: string,
    @Query('identifiers') identifiers?: string,
    @Query('role') role?: string,
    @Query('admin') admin?: string
  ) {
    const targetUserId = admin === 'true' ? 'admin' : (userId || undefined);
    const idsList = identifiers
      ? identifiers.split(',').map((s) => s.trim()).filter(Boolean)
      : (targetUserId ? [targetUserId] : []);

    await this.notificationsService.markAllAsRead({
      userId: targetUserId,
      identifiers: idsList,
      role: admin === 'true' ? 'admin' : role,
    });
    return {
      success: true,
      message: 'All notifications marked as read in database',
    };
  }

  @Delete(':id')
  async deleteNotification(@Param('id') id: string) {
    const deleted = await this.notificationsService.deleteNotification(id);
    return {
      success: deleted,
      message: deleted ? 'Notification deleted successfully from database' : 'Not found',
    };
  }
}
