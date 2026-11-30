import { Controller, Get, Post, Put, Delete, Body, Param, Query, Req, UseGuards, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { AuthGuard, OptionalAuthGuard } from '../auth/auth.guard';
import { Roles, AuthenticatedUser } from '../auth/auth.decorators';
import { AuthService } from '../auth/auth.service';

@Controller('notifications')
export class NotificationsController {
  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly authService: AuthService,
  ) {}

  private async resolveAllowedIdentifiers(actor: AuthenticatedUser, requestedRole?: string): Promise<{ ids: string[]; role: 'vendor' | 'customer' | 'admin' }> {
    const lowerRole = (requestedRole || '').toLowerCase().trim();
    if (actor.role === 'admin' && (lowerRole === 'admin' || !lowerRole)) {
      return { ids: ['admin'], role: 'admin' };
    }
    if (lowerRole === 'vendor' || (actor.role === 'vendor' && lowerRole !== 'customer')) {
      const ownedVendorIds = await this.authService.getOwnedVendorIds(actor);
      const ids = Array.from(new Set([actor.id, actor.email, ...ownedVendorIds].filter(Boolean)));
      return { ids, role: 'vendor' };
    }
    const ids = Array.from(new Set([actor.id, actor.email].filter(Boolean)));
    return { ids, role: 'customer' };
  }

  private async verifyNotificationAccess(notif: any, actor: AuthenticatedUser, requireDirectOwnership = false): Promise<void> {
    if (actor.role === 'admin') return;
    const uid = String(notif.userId || '').trim();
    const targetRole = String(notif.targetRole || '').toLowerCase().trim();

    if (uid === 'admin' || uid === 'all-admins' || targetRole === 'admin') {
      throw new ForbiddenException('You do not have permission to access admin notifications.');
    }

    const isDirectUser =
      uid === actor.id ||
      (Boolean(actor.email) && uid.toLowerCase() === actor.email.toLowerCase());
    const ownedVendorIds = actor.role === 'vendor' ? await this.authService.getOwnedVendorIds(actor) : [];
    const isDirectVendor = actor.role === 'vendor' && ownedVendorIds.includes(uid);

    if (requireDirectOwnership) {
      if (!isDirectUser && !isDirectVendor) {
        throw new ForbiddenException('You can only delete notifications addressed directly to your account.');
      }
      return;
    }

    const isPublicBroadcast = uid === 'all' || targetRole === 'all';
    const isCustomerBroadcast = actor.role === 'customer' && (uid === 'all-customers' || targetRole === 'customer');
    const isVendorBroadcast = actor.role === 'vendor' && (uid === 'all-vendors' || targetRole === 'vendor');

    if (!isDirectUser && !isDirectVendor && !isPublicBroadcast && !isCustomerBroadcast && !isVendorBroadcast) {
      throw new ForbiddenException('You do not have access to this notification.');
    }
  }

  @Get()
  @UseGuards(OptionalAuthGuard)
  async getAll(
    @Req() req: any,
    @Query('userId') userId?: string,
    @Query('identifiers') identifiers?: string,
    @Query('role') role?: string,
    @Query('admin') admin?: string
  ) {
    const actor = req?.user as AuthenticatedUser | undefined;

    // Explicit admin or vendor feed requests require authentication
    if (!actor && (admin === 'true' || userId === 'admin' || role === 'admin' || role === 'vendor')) {
      throw new UnauthorizedException('Authentication required for this notification feed.');
    }

    // Anonymous callers may only read public general/customer broadcasts
    if (!actor) {
      const guestParams = { userId: undefined, identifiers: [], role: 'customer' };
      const [unreadCount, data] = await Promise.all([
        this.notificationsService.getUnreadCount(guestParams),
        this.notificationsService.findAll(guestParams),
      ]);
      return { success: true, unreadCount, data };
    }

    if (admin === 'true' || userId === 'admin' || role === 'admin') {
      if (actor.role !== 'admin') {
        throw new ForbiddenException('Administrator privileges required.');
      }
      const data = await this.notificationsService.findAllAdmin();
      const unreadCount = await this.notificationsService.getUnreadCount({ userId: 'admin', role: 'admin' });
      return {
        success: true,
        unreadCount,
        data,
      };
    }

    if (role === 'vendor' && actor.role !== 'vendor' && actor.role !== 'admin') {
      throw new ForbiddenException('Vendor privileges required.');
    }

    let params: { userId?: string; identifiers: string[]; role?: string; readerKey?: string };
    if (actor.role === 'admin' && (identifiers || userId)) {
      const idsList = identifiers
        ? identifiers.split(',').map((s) => s.trim()).filter(Boolean)
        : (userId ? [userId.trim()] : []);
      params = { userId: userId || undefined, identifiers: idsList, role, readerKey: actor.id };
    } else {
      const scoped = await this.resolveAllowedIdentifiers(actor, role);
      params = { userId: actor.id, identifiers: scoped.ids, role: scoped.role, readerKey: actor.id };
    }

    const unreadCount = await this.notificationsService.getUnreadCount(params);
    const data = await this.notificationsService.findAll(params);
    return {
      success: true,
      unreadCount,
      data,
    };
  }

  @Post()
  @UseGuards(AuthGuard)
  @Roles('admin')
  async createNotification(@Body() body: any) {
    const data = await this.notificationsService.createNotification(body);
    return {
      success: true,
      message: 'Notification created successfully in database',
      data,
    };
  }

  @Put('read-all')
  @UseGuards(AuthGuard)
  async markAllRead(
    @Req() req: any,
    @Query('userId') userId?: string,
    @Query('identifiers') identifiers?: string,
    @Query('role') role?: string,
    @Query('admin') admin?: string
  ) {
    const actor = req.user as AuthenticatedUser;
    if ((admin === 'true' || role === 'admin' || userId === 'admin') && actor.role !== 'admin') {
      throw new ForbiddenException('Administrator privileges required.');
    }

    if (actor.role === 'admin' && (admin === 'true' || identifiers || userId)) {
      const targetUserId = admin === 'true' ? 'admin' : (userId || undefined);
      const idsList = identifiers
        ? identifiers.split(',').map((s) => s.trim()).filter(Boolean)
        : (targetUserId ? [targetUserId] : []);

      await this.notificationsService.markAllAsRead({
        userId: targetUserId,
        identifiers: idsList,
        role: admin === 'true' ? 'admin' : role,
        readerKey: actor.id,
      });
    } else {
      const scoped = await this.resolveAllowedIdentifiers(actor, role);
      await this.notificationsService.markAllAsRead({
        userId: actor.id,
        identifiers: scoped.ids,
        role: scoped.role,
        readerKey: actor.id,
      });
    }

    return {
      success: true,
      message: 'All notifications marked as read in database',
    };
  }

  @Put(':id/read')
  @UseGuards(AuthGuard)
  async markRead(@Req() req: any, @Param('id') id: string) {
    const actor = req.user as AuthenticatedUser;
    const existing = await this.notificationsService.findById(id);
    if (existing) {
      await this.verifyNotificationAccess(existing, actor, false);
    }
    const updated = await this.notificationsService.markAsRead(id, actor.id);
    return {
      success: true,
      data: updated,
    };
  }

  @Delete(':id')
  @UseGuards(AuthGuard)
  async deleteNotification(@Req() req: any, @Param('id') id: string) {
    const actor = req.user as AuthenticatedUser;
    const existing = await this.notificationsService.findById(id);
    if (!existing) {
      return { success: false, message: 'Not found' };
    }
    await this.verifyNotificationAccess(existing, actor, true);
    const deleted = await this.notificationsService.deleteNotification(id);
    return {
      success: deleted,
      message: deleted ? 'Notification deleted successfully from database' : 'Not found',
    };
  }
}
