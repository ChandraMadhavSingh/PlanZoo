import { Controller, Get, Post, Put, Delete, Body, Param, Query, Req, UseGuards, BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { ReviewsService } from './reviews.service';
import { AuthService } from '../auth/auth.service';
import { AuthGuard } from '../auth/auth.guard';
import { AuthenticatedUser } from '../auth/auth.decorators';

@Controller('reviews')
export class ReviewsController {
  constructor(
    private readonly reviewsService: ReviewsService,
    private readonly authService: AuthService,
  ) {}

  // Reviewer account IDs are internal and must not be public.
  private publicView<T extends { userId?: string }>(r: T): T {
    const { userId, ...rest } = r as any;
    return rest as T;
  }

  @Get()
  async getAll(@Query('vendorId') vendorId?: string) {
    if (vendorId) {
      const data = await this.reviewsService.findByVendor(vendorId);
      return {
        success: true,
        data: data.map((r) => this.publicView(r)),
      };
    }
    const data = await this.reviewsService.findAll();
    return {
      success: true,
      data: data.map((r) => this.publicView(r)),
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
    if (!(await this.reviewsService.vendorExists(vendorId))) {
      throw new NotFoundException('Vendor not found.');
    }
    if (actor.role !== 'admin') {
      if (actor.role === 'vendor' && (await this.authService.isVendorOwner(vendorId, actor))) {
        throw new ForbiddenException('You cannot review your own listing.');
      }
      if (await this.reviewsService.userHasReviewed(vendorId, actor.id)) {
        throw new BadRequestException('You have already reviewed this vendor. Edit your existing review instead.');
      }
    }
    const rating = Number(body?.rating);
    if (!Number.isFinite(rating)) {
      throw new BadRequestException('rating must be a number between 1 and 5.');
    }
    if (body?.comment !== undefined && (typeof body.comment !== 'string' || body.comment.length > 2000)) {
      throw new BadRequestException('comment must be text of at most 2000 characters.');
    }
    const safePayload: any = {
      vendorId,
      rating: body?.rating,
      ratings: body?.ratings,
      comment: body?.comment,
      eventType: body?.eventType,
      eventDate: body?.eventDate,
      photos: Array.isArray(body?.photos) ? body.photos.slice(0, 5).filter((x: any) => typeof x === 'string' && x.length < 2000000) : [],
      userId: actor.id,
      customerName: actor.role === 'admin' ? (body?.customerName || actor.name) : actor.name,
      customerAvatar: body?.customerAvatar,
      // Only administrators can explicitly attach the verifiedBooking flag on creation
      verifiedBooking: actor.role === 'admin' ? Boolean(body?.verifiedBooking) : false,
    };
    const review = await this.reviewsService.create(safePayload);
    return {
      success: true,
      message: 'Review saved in MySQL database successfully',
      data: this.publicView(review),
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
      : { rating: body?.rating, comment: typeof body?.comment === 'string' ? body.comment.slice(0, 2000) : undefined, eventType: body?.eventType };
    const updated = await this.reviewsService.update(id, safeBody);
    return {
      success: true,
      message: 'Review updated successfully in database',
      data: updated ? this.publicView(updated) : updated,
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
