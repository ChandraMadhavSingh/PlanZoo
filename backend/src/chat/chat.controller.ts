import { Controller, Get, Post, Body, Param, Query, Req, UseGuards, ForbiddenException, NotFoundException, BadRequestException } from '@nestjs/common';
import { ChatService } from './chat.service';
import { AuthGuard } from '../auth/auth.guard';
import { Roles, AuthenticatedUser } from '../auth/auth.decorators';
import { AuthService } from '../auth/auth.service';

@Controller('chat')
@UseGuards(AuthGuard)
export class ChatController {
  constructor(
    private readonly chatService: ChatService,
    private readonly authService: AuthService,
  ) {}

  private async verifyThreadAccess(threadId: string, actor: AuthenticatedUser): Promise<{ roleInThread: 'admin' | 'vendor' | 'customer' }> {
    const thread = await this.chatService.getThreadRow(threadId);
    if (!thread) {
      throw new NotFoundException('Chat thread not found.');
    }
    if (actor.role === 'admin') {
      return { roleInThread: 'admin' };
    }
    if (actor.role === 'vendor' && await this.authService.isVendorOwner(thread.vendor_id, actor)) {
      return { roleInThread: 'vendor' };
    }
    const sameCustomerId = thread.customer_id && thread.customer_id === actor.id;
    // Email only identifies the customer on old threads that have no customer_id.
    const sameCustomerEmail = !thread.customer_id && actor.email && thread.customer_email && thread.customer_email.toLowerCase() === actor.email.toLowerCase();
    if (sameCustomerId || sameCustomerEmail) {
      return { roleInThread: 'customer' };
    }
    throw new ForbiddenException('You do not have permission to access this conversation.');
  }

  @Get('threads')
  async getThreads(
    @Req() req: any,
    @Query('vendorId') vendorId?: string,
    @Query('customerId') customerId?: string
  ) {
    const actor = req.user as AuthenticatedUser;
    if (actor.role === 'admin') {
      const data = await this.chatService.getThreads({ vendorId, customerId });
      return { success: true, data };
    }

    if (actor.role === 'vendor') {
      const owned = await this.authService.getOwnedVendorIds(actor);
      if (owned.length === 0) {
        return { success: true, data: [] };
      }
      if (vendorId) {
        const requested = vendorId.split(',').map((s) => s.trim()).filter(Boolean);
        const allowed = requested.filter((id) => owned.includes(id));
        if (allowed.length === 0) {
          return { success: true, data: [] };
        }
        const data = await this.chatService.getThreads({ vendorId: allowed.join(',') });
        return { success: true, data };
      }
      const data = await this.chatService.getThreads({ vendorId: owned.join(',') });
      return { success: true, data };
    }

    // Customer: ignore forged vendorId / customerId params and return only caller's own chats
    const data = await this.chatService.getThreads({
      customerId: actor.id,
      customerEmail: actor.email || undefined,
    });
    return {
      success: true,
      data,
    };
  }

  @Get('vendor-threads')
  @Roles('vendor', 'admin')
  async getVendorThreads(@Req() req: any, @Query('vendorIds') vendorIdsStr?: string) {
    const actor = req.user as AuthenticatedUser;
    const requested = (vendorIdsStr || '').split(',').map((id) => id.trim()).filter(Boolean);
    if (actor.role === 'admin') {
      const data = await this.chatService.getVendorThreads(requested);
      return { success: true, data };
    }
    const owned = await this.authService.getOwnedVendorIds(actor);
    const allowed = requested.length > 0 ? requested.filter((id) => owned.includes(id)) : owned;
    const data = await this.chatService.getVendorThreads(allowed);
    return {
      success: true,
      data,
    };
  }

  @Get('threads/:threadId/messages')
  async getMessages(@Req() req: any, @Param('threadId') threadId: string) {
    await this.verifyThreadAccess(threadId, req.user as AuthenticatedUser);
    const data = await this.chatService.getMessages(threadId);
    return {
      success: true,
      data,
    };
  }

  @Post('threads/:threadId/messages')
  async sendMessage(@Req() req: any, @Param('threadId') threadId: string, @Body() body: any) {
    const actor = req.user as AuthenticatedUser;
    const { roleInThread } = await this.verifyThreadAccess(threadId, actor);
    const sender: 'customer' | 'vendor' | 'system' =
      roleInThread === 'admin'
        ? (['customer', 'vendor', 'system'].includes(body?.sender) ? body.sender : 'system')
        : roleInThread === 'vendor'
        ? 'vendor'
        : 'customer';

    const text = typeof body?.text === 'string' ? body.text.trim() : '';
    if (text.length > 5000) {
      throw new BadRequestException('Message is too long.');
    }
    // Only the vendor side (or admin) may attach cards; customers cannot forge them.
    let packageCard: any = undefined;
    let paymentCard: any = undefined;
    if (roleInThread !== 'customer') {
      const pc = body?.packageCard;
      if (pc && typeof pc === 'object') {
        const price = Number(pc.price);
        packageCard = {
          packageName: String(pc.packageName || '').slice(0, 120),
          price: Number.isFinite(price) && price >= 0 ? price : 0,
          features: Array.isArray(pc.features) ? pc.features.slice(0, 20).map((f: any) => String(f).slice(0, 200)) : [],
        };
      }
      const pay = body?.paymentCard;
      if (pay && typeof pay === 'object') {
        const amount = Number(pay.amount);
        if (!Number.isFinite(amount) || amount <= 0 || amount > 10000000) {
          throw new BadRequestException('Payment request amount must be between 1 and 10,000,000.');
        }
        paymentCard = {
          referenceId: pay.referenceId ? String(pay.referenceId).slice(0, 64) : undefined,
          amount,
          reason: String(pay.reason || '').slice(0, 200),
          paid: false,
        };
      }
    }
    const attachments = Array.isArray(body?.attachments)
      ? body.attachments
          .slice(0, 10)
          .filter((a: any) => a && typeof a.url === 'string' && /^(https:\/\/|data:image\/(png|jpe?g|webp|gif);base64,)/i.test(a.url))
          .map((a: any) => ({ type: a.type === 'image' ? 'image' : 'file', url: a.url, name: String(a.name || 'file').slice(0, 200) }))
      : undefined;
    if (!text && !(attachments && attachments.length) && !packageCard && !paymentCard) {
      throw new BadRequestException('Message cannot be empty.');
    }

    const msg = await this.chatService.sendMessage(
      threadId,
      text,
      sender,
      {
        senderName: roleInThread === 'admin' ? body.senderName : undefined,
        attachments,
        packageCard,
        paymentCard,
      }
    );
    return {
      success: true,
      data: msg,
    };
  }

  @Post('threads/:threadId/read')
  async markAsRead(
    @Req() req: any,
    @Param('threadId') threadId: string,
    @Body('reader') reader?: 'vendor' | 'customer'
  ) {
    const actor = req.user as AuthenticatedUser;
    const { roleInThread } = await this.verifyThreadAccess(threadId, actor);
    const safeReader: 'vendor' | 'customer' =
      roleInThread === 'admin'
        ? (reader || 'vendor')
        : roleInThread === 'vendor'
        ? 'vendor'
        : 'customer';
    await this.chatService.markAsRead(threadId, safeReader);
    return {
      success: true,
      data: { read: true },
    };
  }

  @Post('connect/:vendorId')
  async connectWithVendor(@Req() req: any, @Param('vendorId') vendorId: string, @Body() body?: any) {
    const actor = req.user as AuthenticatedUser;
    if (!(await this.chatService.vendorExists(vendorId))) {
      throw new NotFoundException('Vendor not found.');
    }
    if (actor.role === 'vendor' && (await this.authService.isVendorOwner(vendorId, actor))) {
      throw new BadRequestException('You cannot start a chat with your own listing.');
    }
    const thread = await this.chatService.getOrCreateThreadByVendor(vendorId, {
      customerId: actor.id,
      customerName: actor.name || 'Customer',
      customerPhone: actor.phone || '',
      customerEmail: actor.email || '',
      customerAvatar: body?.customerAvatar,
    });
    return {
      success: true,
      data: thread,
    };
  }
}
