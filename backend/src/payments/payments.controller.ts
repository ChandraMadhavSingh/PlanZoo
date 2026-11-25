import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { PaymentsService } from './payments.service';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get()
  async getAll() {
    const data = await this.paymentsService.findAll();
    return {
      success: true,
      data,
    };
  }

  @Post()
  async createPayment(@Body() body: any) {
    const data = await this.paymentsService.createPayment(body);
    return {
      success: true,
      message: 'Payment record created successfully in database',
      data,
    };
  }

  @Get('summary')
  async getSummary(@Query('userId') userId?: string) {
    const data = await this.paymentsService.getSummary(userId);
    return {
      success: true,
      data,
    };
  }

  @Get(':id')
  async getOne(@Param('id') id: string) {
    const payment = await this.paymentsService.findById(id);
    if (!payment) return { success: false, message: 'Payment record not found' };
    return { success: true, data: payment };
  }

  @Put(':id')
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
  async validateCoupon(@Body() body: { code: string; amount: number; userId?: string }) {
    const res = await this.paymentsService.validateCoupon(body.code, body.amount, body.userId);
    return res;
  }
}
