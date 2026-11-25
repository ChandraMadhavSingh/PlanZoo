import { Controller, Get, Post, Put, Delete, Param, Query, Body } from '@nestjs/common';
import { VendorsService } from './vendors.service';

@Controller('vendors')
export class VendorsController {
  constructor(private readonly vendorsService: VendorsService) {}

  @Get()
  async getAll(
    @Query('query') query?: string,
    @Query('category') category?: string,
    @Query('subcategory') subcategory?: string,
    @Query('city') city?: string,
    @Query('pincode') pincode?: string,
    @Query('minPrice') minPrice?: string,
    @Query('maxPrice') maxPrice?: string,
    @Query('minRating') minRating?: string,
    @Query('verifiedOnly') verifiedOnly?: string,
    @Query('liveOnly') liveOnly?: string,
    @Query('date') date?: string,
    @Query('sort') sort?: any
  ) {
    const filters = {
      query,
      category,
      subcategory,
      city,
      pincode,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      minRating: minRating ? Number(minRating) : undefined,
      verifiedOnly: verifiedOnly === 'true',
      liveOnly: liveOnly === 'true' ? true : (liveOnly === 'false' ? false : undefined),
      date,
      sort,
    };

    const data = await this.vendorsService.findAll(filters);
    return {
      success: true,
      total: data.length,
      data,
    };
  }

  @Get('featured')
  async getFeatured() {
    const data = await this.vendorsService.getFeatured();
    return {
      success: true,
      data,
    };
  }

  @Get('cities')
  async getCities() {
    const data = await this.vendorsService.getCities();
    return {
      success: true,
      data,
    };
  }

  // Visit Count & Visitor Analytics endpoint (Aggregated across vendor IDs or all vendors)
  @Get('analytics/visits')
  async getAggregatedAnalytics(@Query('vendorIds') vendorIds?: string) {
    const ids = vendorIds ? vendorIds.split(',').map((id) => id.trim()).filter(Boolean) : [];
    const data = await this.vendorsService.getVisitAnalytics(ids);
    return {
      success: true,
      data,
    };
  }

  // Lead Count & Contact Analytics endpoint (Chat, WhatsApp, Call)
  @Get('analytics/leads')
  async getAggregatedLeads(@Query('vendorIds') vendorIds?: string) {
    const ids = vendorIds ? vendorIds.split(',').map((id) => id.trim()).filter(Boolean) : [];
    const data = await this.vendorsService.getLeadAnalytics(ids);
    return {
      success: true,
      data,
    };
  }

  // Admin Dashboard: All subscribed vendors, plan validity, and payment records
  @Get('admin/subscriptions')
  async getAdminSubscriptions() {
    const data = await this.vendorsService.getAllVendorSubscriptionsAdmin();
    return {
      success: true,
      data,
    };
  }

  @Get(':id')
  async getOne(@Param('id') id: string) {
    const vendor = await this.vendorsService.findById(id);
    if (!vendor) {
      return { success: false, message: 'Vendor not found', data: null };
    }
    return { success: true, data: vendor };
  }

  @Post(':id/visit')
  async recordVisit(@Param('id') vendorId: string, @Body() body: any) {
    const data = await this.vendorsService.recordVisit(vendorId, body || {});
    return {
      success: !data.ignored,
      message: data.ignored ? data.message : 'Vendor visit recorded successfully in database',
      data,
    };
  }

  @Get(':id/analytics/visits')
  async getVendorAnalytics(@Param('id') vendorId: string) {
    const data = await this.vendorsService.getVisitAnalytics([vendorId]);
    return {
      success: true,
      data,
    };
  }

  @Post(':id/lead')
  async recordLead(@Param('id') vendorId: string, @Body() body: any) {
    const data = await this.vendorsService.recordLead(vendorId, body || {});
    return {
      success: true,
      message: 'Vendor lead recorded successfully in database',
      data,
    };
  }

  @Get(':id/leads')
  async getVendorLeads(@Param('id') vendorId: string) {
    const data = await this.vendorsService.getLeadAnalytics([vendorId]);
    return {
      success: true,
      data,
    };
  }

  @Get(':id/similar')
  async getSimilar(@Param('id') id: string) {
    const data = await this.vendorsService.getSimilar(id);
    return {
      success: true,
      data,
    };
  }

  @Post()
  async create(@Body() body: any) {
    const data = await this.vendorsService.create(body);
    return {
      success: true,
      message: 'Vendor service registered successfully',
      data,
    };
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any) {
    const data = await this.vendorsService.update(id, body);
    return {
      success: true,
      message: 'Vendor service updated successfully',
      data,
    };
  }

  @Put(':id/suspend')
  async suspendService(
    @Param('id') id: string,
    @Body() body: { suspend: boolean; reason?: string }
  ) {
    const data = await this.vendorsService.suspendService(id, body.suspend, body.reason);
    return {
      success: true,
      message: body.suspend
        ? 'Vendor service has been suspended'
        : 'Vendor service has been reactivated',
      data,
    };
  }

  @Put(':id/owner')
  async updateOwner(
    @Param('id') id: string,
    @Body() body: { businessOwner: string }
  ) {
    const data = await this.vendorsService.updateOwner(id, body.businessOwner);
    return {
      success: true,
      message: 'Vendor owner name updated successfully',
      data,
    };
  }

  @Post(':id/subscribe')
  async subscribe(
    @Param('id') id: string,
    @Body() body: { planDuration: 'monthly' | '6months' | 'yearly'; amount: number; paymentMethod?: string; tier?: string }
  ) {
    const data = await this.vendorsService.subscribeVendor(id, body);
    return {
      success: true,
      message: 'Subscription activated successfully. Your service is now live on PlanZoo!',
      data,
    };
  }

  @Post(':id/extend-subscription')
  async extendSubscription(
    @Param('id') id: string,
    @Body() body: { days?: number; months?: number; years?: number; newExpiresAt?: string; planTier?: string; note?: string }
  ) {
    const res = await this.vendorsService.extendVendorSubscription(id, body);
    return {
      success: true,
      message: res.message,
      data: res,
    };
  }

  @Get(':id/subscriptions')
  async getSubscriptions(@Param('id') id: string) {
    const data = await this.vendorsService.getSubscriptions(id);
    return {
      success: true,
      total: data.length,
      data,
    };
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    await this.vendorsService.delete(id);
    return {
      success: true,
      message: 'Vendor deleted successfully',
    };
  }

  // Dedicated Subservice Package Endpoints (vendor_packages database table)
  @Get(':id/packages')
  async getPackages(@Param('id') vendorId: string) {
    const data = await this.vendorsService.getPackages(vendorId);
    return {
      success: true,
      total: data.length,
      data,
    };
  }

  @Get(':id/packages/:pkgId')
  async getPackage(@Param('id') vendorId: string, @Param('pkgId') pkgId: string) {
    const data = await this.vendorsService.getPackage(vendorId, pkgId);
    if (!data) {
      return { success: false, message: 'Subservice package not found', data: null };
    }
    return { success: true, data };
  }

  @Post(':id/packages')
  async createPackage(@Param('id') vendorId: string, @Body() body: any) {
    const data = await this.vendorsService.createPackage(vendorId, body);
    return {
      success: true,
      message: 'Subservice package created successfully in database',
      data,
    };
  }

  @Put(':id/packages/:pkgId')
  async updatePackage(
    @Param('id') vendorId: string,
    @Param('pkgId') pkgId: string,
    @Body() body: any
  ) {
    const data = await this.vendorsService.updatePackage(vendorId, pkgId, body);
    return {
      success: true,
      message: 'Subservice package updated successfully in database',
      data,
    };
  }

  @Delete(':id/packages/:pkgId')
  async deletePackage(@Param('id') vendorId: string, @Param('pkgId') pkgId: string) {
    await this.vendorsService.deletePackage(vendorId, pkgId);
    return {
      success: true,
      message: 'Subservice package deleted successfully from database',
    };
  }
}

