import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { ReviewsService } from './reviews.service';

@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get()
  async getAll(@Query('vendorId') vendorId?: string) {
    if (vendorId) {
      const data = await this.reviewsService.findByVendor(vendorId);
      return {
        success: true,
        data,
      };
    }
    const data = await this.reviewsService.findAll();
    return {
      success: true,
      data,
    };
  }

  @Post()
  async create(@Body() body: any) {
    const review = await this.reviewsService.create(body);
    return {
      success: true,
      message: 'Review saved in MySQL database successfully',
      data: review,
    };
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any) {
    const updated = await this.reviewsService.update(id, body);
    if (!updated) return { success: false, message: 'Review not found' };
    return {
      success: true,
      message: 'Review updated successfully in database',
      data: updated,
    };
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    const deleted = await this.reviewsService.delete(id);
    return {
      success: deleted,
      message: deleted ? 'Review deleted successfully from database' : 'Review not found',
    };
  }
}
