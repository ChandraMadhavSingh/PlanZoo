import { Controller, Get, Post, Put, Delete, Body, Param, Query, Req, UseGuards } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { AuthGuard } from '../auth/auth.guard';
import { Roles, AuthenticatedUser } from '../auth/auth.decorators';

@Controller('payments')
@UseGuards(AuthGuard)
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get()
  @Roles('admin')
  async getAll() {
    const data = await this.paymentsService.findAll();
    return {
      success: true,
      data,
    };
  }

  @Post()
  @Roles('admin')
  async createPayment(@Body() body: any) {
    const data = await this.paymentsService.createPayment(body);
    return {
      success: true,
      message: 'Payment record created successfully in database',
      data,
    };
  }

  @Get('summary')
  async getSummary(@Req() req: any, @Query('userId') userId?: string) {
    const actor = req.user as AuthenticatedUser;
    const targetUserId = actor.role === 'admin' && userId ? userId : actor.id;
    const data = await this.paymentsService.getSummary(targetUserId);
    return {
      success: true,
      data,
    };
  }

  @Get(':id')
  @Roles('admin')
  async getOne(@Param('id') id: string) {
    const payment = await this.paymentsService.findById(id);
    if (!payment) return { success: false, message: 'Payment record not found' };
    return { success: true, data: payment };
  }

  @Put(':id')
  @Roles('admin')
  async updatePayment(@Param('id') id: string, @Body() body: any) {
    const updated = await this.paymentsService.updatePayment(id, body);
    if (!updated) return { success: false, message: 'Payment record not found' };
    return {
      success: true,
      message: 'Payment record updated successfully in database',
      data: updated,
    };
  }

  @Delete(':id')
  @Roles('admin')
  async deletePayment(@Param('id') id: string) {
    const deleted = await this.paymentsService.deletePayment(id);
    return {
      success: deleted,
      message: deleted ? 'Payment record deleted successfully' : 'Payment record not found',
    };
  }

  @Post('process')
  async process(@Body() body: any) {
    const txn = await this.paymentsService.processPayment(body);
    return {
      success: true,
      message: 'Payment completed and recorded in MySQL',
      data: txn,
    };
  }

  @Post('validate-coupon')
  async validateCoupon(@Req() req: any, @Body() body: { code: string; amount: number; userId?: string }) {
    const actor = req.user as AuthenticatedUser;
    const targetUserId = actor.role === 'admin' && body?.userId ? body.userId : actor.id;
    const res = await this.paymentsService.validateCoupon(body.code, body.amount, targetUserId);
    return res;
  }
}
