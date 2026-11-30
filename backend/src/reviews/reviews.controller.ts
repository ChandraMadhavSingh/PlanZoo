import { Controller, Get, Post, Put, Delete, Body, Param, Query, Req, UseGuards, BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { ReviewsService } from './reviews.service';
import { AuthGuard } from '../auth/auth.guard';
import { AuthenticatedUser } from '../auth/auth.decorators';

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
  @UseGuards(AuthGuard)
  async create(@Req() req: any, @Body() body: any) {
    const actor = req.user as AuthenticatedUser;
    const vendorId = String(body?.vendorId || '').trim();
    if (!vendorId) {
      throw new BadRequestException('vendorId is required.');
    }
    const safePayload: any = {
      vendorId,
      rating: body?.rating,
      ratings: body?.ratings,
      comment: body?.comment,
      eventType: body?.eventType,
      eventDate: body?.eventDate,
      photos: Array.isArray(body?.photos) ? body.photos : [],
      userId: actor.id,
      customerName: body?.customerName || actor.name,
      customerAvatar: body?.customerAvatar,
      // Only administrators can explicitly attach the verifiedBooking flag on creation
      verifiedBooking: actor.role === 'admin' ? Boolean(body?.verifiedBooking) : false,
    };
    const review = await this.reviewsService.create(safePayload);
    return {
      success: true,
      message: 'Review saved in MySQL database successfully',
      data: review,
    };
  }

  @Put(':id')
  @UseGuards(AuthGuard)
  async update(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    const actor = req.user as AuthenticatedUser;
    const existing = await this.reviewsService.findById(id);
    if (!existing) throw new NotFoundException('Review not found');
    if (actor.role !== 'admin' && (!existing.userId || existing.userId !== actor.id)) {
      throw new ForbiddenException('You can only edit your own reviews.');
    }
    const safeBody = actor.role === 'admin'
      ? body
      : { rating: body.rating, comment: body.comment, eventType: body.eventType };
    const updated = await this.reviewsService.update(id, safeBody);
    return {
      success: true,
      message: 'Review updated successfully in database',
      data: updated,
    };
  }

  @Delete(':id')
  @UseGuards(AuthGuard)
  async delete(@Req() req: any, @Param('id') id: string) {
    const actor = req.user as AuthenticatedUser;
    const existing = await this.reviewsService.findById(id);
    if (!existing) return { success: false, message: 'Review not found' };
    if (actor.role !== 'admin' && (!existing.userId || existing.userId !== actor.id)) {
      throw new ForbiddenException('You can only delete your own reviews.');
    }
    const deleted = await this.reviewsService.delete(id);
    return {
      success: deleted,
      message: deleted ? 'Review deleted successfully from database' : 'Review not found',
    };
  }
}
