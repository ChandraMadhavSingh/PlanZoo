import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { BookingsService } from './bookings.service';

@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get()
  async getAll(
    @Query('customerId') customerId?: string,
    @Query('status') status?: string,
    @Query('vendorId') vendorId?: string
  ) {
    const data = await this.bookingsService.findAll(customerId, status, vendorId);
    return {
      success: true,
      data,
    };
  }

  @Get(':id')
  async getOne(@Param('id') id: string) {
    const booking = await this.bookingsService.findById(id);
    if (!booking) return { success: false, message: 'Booking not found' };
    return { success: true, data: booking };
  }

  @Post()
  async create(@Body() body: any) {
    const booking = await this.bookingsService.create(body);
    return {
      success: true,
      message: 'Booking created and saved in MySQL database',
      data: booking,
    };
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any) {
    const updated = await this.bookingsService.update(id, body);
    if (!updated) return { success: false, message: 'Booking not found' };
    return { success: true, message: 'Booking updated successfully in database', data: updated };
  }

  @Put(':id/status')
  async updateStatus(@Param('id') id: string, @Body('status') status: any) {
    const updated = await this.bookingsService.updateStatus(id, status);
    if (!updated) return { success: false, message: 'Booking not found' };
    return { success: true, data: updated };
  }

  @Post(':id/pay-advance')
  async payAdvance(@Param('id') id: string, @Body('amount') amount: number) {
    const updated = await this.bookingsService.payAdvance(id, amount);
    if (!updated) return { success: false, message: 'Booking not found' };
    return { success: true, message: 'Advance payment saved to database', data: updated };
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    const deleted = await this.bookingsService.delete(id);
    return {
      success: deleted,
      message: deleted ? 'Booking deleted successfully from database' : 'Booking not found',
    };
  }
}
