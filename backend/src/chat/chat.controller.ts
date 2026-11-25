import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { ChatService } from './chat.service';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get('threads')
  async getThreads(
    @Query('vendorId') vendorId?: string,
    @Query('customerId') customerId?: string
  ) {
    const data = await this.chatService.getThreads({ vendorId, customerId });
    return {
      success: true,
      data,
    };
  }

  @Get('vendor-threads')
  async getVendorThreads(@Query('vendorIds') vendorIdsStr?: string) {
    const vendorIds = (vendorIdsStr || '').split(',').map((id) => id.trim()).filter(Boolean);
    const data = await this.chatService.getVendorThreads(vendorIds);
    return {
      success: true,
      data,
    };
  }

  @Get('threads/:threadId/messages')
  async getMessages(@Param('threadId') threadId: string) {
    const data = await this.chatService.getMessages(threadId);
    return {
      success: true,
      data,
    };
  }

  @Post('threads/:threadId/messages')
  async sendMessage(@Param('threadId') threadId: string, @Body() body: any) {
    const msg = await this.chatService.sendMessage(
      threadId,
      body.text,
      body.sender || 'customer',
      {
        senderName: body.senderName,
        attachments: body.attachments,
        packageCard: body.packageCard,
        paymentCard: body.paymentCard,
      }
    );
    return {
      success: true,
      data: msg,
    };
  }

  @Post('threads/:threadId/read')
  async markAsRead(
    @Param('threadId') threadId: string,
    @Body('reader') reader?: 'vendor' | 'customer'
  ) {
    await this.chatService.markAsRead(threadId, reader || 'vendor');
    return {
      success: true,
      data: { read: true },
    };
  }

  @Post('connect/:vendorId')
  async connectWithVendor(@Param('vendorId') vendorId: string, @Body() body?: any) {
    const thread = await this.chatService.getOrCreateThreadByVendor(vendorId, body);
    return {
      success: true,
      data: thread,
    };
  }
}
