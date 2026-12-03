import { Controller, Get, Post, Put, Delete, Param, Query, Body, Req, UseGuards, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { VendorsService } from './vendors.service';
import { AuthGuard, OptionalAuthGuard } from '../auth/auth.guard';
import { Roles, AuthenticatedUser } from '../auth/auth.decorators';
import { AuthService } from '../auth/auth.service';

@Controller('vendors')
export class VendorsController {
  constructor(
    private readonly vendorsService: VendorsService,
    private readonly authService: AuthService,
  ) {}

  private async ensureVendorOwnership(vendorId: string, actor: AuthenticatedUser): Promise<void> {
    if (actor.role === 'admin') return;
    const owns = await this.authService.isVendorOwner(vendorId, actor);
    if (!owns) {
      throw new ForbiddenException('You can only access or modify your own vendor services.');
    }
  }

  @Get()
  @UseGuards(OptionalAuthGuard)
  async getAll(
    @Req() req: any,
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

    const data = await this.vendorsService.findAll(filters, req?.user || null);
    return {
      success: true,
      total: data.length,
      data,
    };
  }

  @Get('featured')
  @UseGuards(OptionalAuthGuard)
  async getFeatured(@Req() req: any) {
    const data = await this.vendorsService.getFeatured(req?.user || null);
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

  // Visit Count & Visitor Analytics endpoint (Aggregated across vendor IDs or admin)
  @Get('analytics/visits')
  @UseGuards(AuthGuard)
  @Roles('vendor', 'admin')
  async getAggregatedAnalytics(@Req() req: any, @Query('vendorIds') vendorIds?: string) {
    const actor = req.user as AuthenticatedUser;
    const requestedIds = vendorIds ? vendorIds.split(',').map((id) => id.trim()).filter(Boolean) : [];
    let targetIds = requestedIds;

    if (actor.role !== 'admin') {
      const owned = await this.authService.getOwnedVendorIds(actor);
      if (requestedIds.length > 0) {
        const forbidden = requestedIds.filter((id) => !owned.includes(id));
        if (forbidden.length > 0) {
          throw new ForbiddenException('You can only view visit analytics for your own services.');
        }
        targetIds = requestedIds;
      } else {
        targetIds = owned;
      }
      if (targetIds.length === 0) {
        return {
          success: true,
          data: { totalVisits: 0, uniqueVisitors: 0, todayVisits: 0, monthVisits: 0, visits: [] },
        };
      }
    }

    const data = await this.vendorsService.getVisitAnalytics(targetIds);
    return {
      success: true,
      data,
    };
  }

  // Lead Count & Contact Analytics endpoint (Chat, WhatsApp, Call)
  @Get('analytics/leads')
  @UseGuards(AuthGuard)
  @Roles('vendor', 'admin')
  async getAggregatedLeads(@Req() req: any, @Query('vendorIds') vendorIds?: string) {
    const actor = req.user as AuthenticatedUser;
    const requestedIds = vendorIds ? vendorIds.split(',').map((id) => id.trim()).filter(Boolean) : [];
    let targetIds = requestedIds;

    if (actor.role !== 'admin') {
      const owned = await this.authService.getOwnedVendorIds(actor);
      if (requestedIds.length > 0) {
        const forbidden = requestedIds.filter((id) => !owned.includes(id));
        if (forbidden.length > 0) {
          throw new ForbiddenException('You can only view lead analytics for your own services.');
        }
        targetIds = requestedIds;
      } else {
        targetIds = owned;
      }
      if (targetIds.length === 0) {
        return {
          success: true,
          data: { totalLeads: 0, chatLeads: 0, whatsappLeads: 0, callLeads: 0, todayLeads: 0, monthLeads: 0, leads: [] },
        };
      }
    }

    const data = await this.vendorsService.getLeadAnalytics(targetIds);
    return {
      success: true,
      data,
    };
  }

  // Admin Dashboard: All subscribed vendors, plan validity, and payment records
  @Get('admin/subscriptions')
  @UseGuards(AuthGuard)
  @Roles('admin')
  async getAdminSubscriptions() {
    const data = await this.vendorsService.getAllVendorSubscriptionsAdmin();
    return {
      success: true,
      data,
    };
  }

  @Get(':id')
  @UseGuards(OptionalAuthGuard)
  async getOne(@Req() req: any, @Param('id') id: string) {
    const vendor = await this.vendorsService.findById(id, req?.user || null);
    if (!vendor) {
      return { success: false, message: 'Vendor not found', data: null };
    }
    return { success: true, data: vendor };
  }

  @Post(':id/visit')
  @UseGuards(OptionalAuthGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async recordVisit(@Req() req: any, @Param('id') vendorId: string, @Body() body: any) {
    const actor = req?.user as AuthenticatedUser | undefined;
    const payload = actor
      ? {
          ...(body || {}),
          visitorId: actor.id,
          visitorName: actor.name || body?.visitorName,
          ipAddress: req?.ip || body?.ipAddress || null,
        }
      : { ipAddress: req?.ip || null };
    if (!(await this.vendorsService.vendorExists(vendorId))) {
      throw new NotFoundException('Vendor not found.');
    }
    const data = await this.vendorsService.recordVisit(vendorId, payload);
    return {
      success: !data.ignored,
      message: data.ignored ? data.message : 'Vendor visit recorded successfully in database',
      data,
    };
  }

  @Get(':id/analytics/visits')
  @UseGuards(AuthGuard)
  @Roles('vendor', 'admin')
  async getVendorAnalytics(@Req() req: any, @Param('id') vendorId: string) {
    await this.ensureVendorOwnership(vendorId, req.user as AuthenticatedUser);
    const data = await this.vendorsService.getVisitAnalytics([vendorId]);
    return {
      success: true,
      data,
    };
  }

  @Post(':id/lead')
  @UseGuards(OptionalAuthGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async recordLead(@Req() req: any, @Param('id') vendorId: string, @Body() body: any) {
    const actor = req?.user as AuthenticatedUser | undefined;
    const payload = actor
      ? {
          ...(body || {}),
          customerId: actor.id,
          customerName: body?.customerName || actor.name || 'Customer',
          customerEmail: actor.email || body?.customerEmail || null,
          customerPhone: actor.phone || body?.customerPhone || null,
        }
      : null;
    if (!payload) {
      return { success: false, message: 'Lead not recorded: please log in first.', data: { ignored: true } };
    }
    if (!(await this.vendorsService.vendorExists(vendorId))) {
      throw new NotFoundException('Vendor not found.');
    }
    if (!['chat', 'whatsapp', 'call'].includes(payload.type)) {
      payload.type = 'chat';
    }
    const data = await this.vendorsService.recordLead(vendorId, payload);
    return {
      success: true,
      message: 'Vendor lead recorded successfully in database',
      data,
    };
  }

  @Get(':id/leads')
  @UseGuards(AuthGuard)
  @Roles('vendor', 'admin')
  async getVendorLeads(@Req() req: any, @Param('id') vendorId: string) {
    await this.ensureVendorOwnership(vendorId, req.user as AuthenticatedUser);
    const data = await this.vendorsService.getLeadAnalytics([vendorId]);
    return {
      success: true,
      data,
    };
  }

  @Get(':id/similar')
  @UseGuards(OptionalAuthGuard)
  async getSimilar(@Req() req: any, @Param('id') id: string) {
    const data = await this.vendorsService.getSimilar(id, req?.user || null);
    return {
      success: true,
      data,
    };
  }

  @Post()
  @UseGuards(AuthGuard)
  @Roles('vendor', 'admin')
  async create(@Req() req: any, @Body() body: any) {
    const data = await this.vendorsService.create(body, req.user as AuthenticatedUser);
    return {
      success: true,
      message: 'Vendor service registered successfully',
      data,
    };
  }

  @Put(':id')
  @UseGuards(AuthGuard)
  @Roles('vendor', 'admin')
  async update(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    const actor = req.user as AuthenticatedUser;
    await this.ensureVendorOwnership(id, actor);
    const data = await this.vendorsService.update(id, body, actor);
    return {
      success: true,
      message: 'Vendor service updated successfully',
      data,
    };
  }

  @Put(':id/suspend')
  @UseGuards(AuthGuard)
  @Roles('admin')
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
  @UseGuards(AuthGuard)
  @Roles('admin')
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

  // Admin only: no payment gateway verifies money yet. The admin activates a plan
  // after receiving the fee. Reopen to vendors only after server-side payment verification.
  @Post(':id/subscribe')
  @UseGuards(AuthGuard)
  @Roles('admin')
  async subscribe(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: { planDuration: 'monthly' | '6months' | 'yearly'; amount: number; paymentMethod?: string; tier?: string }
  ) {
    const actor = req.user as AuthenticatedUser;
    const data = await this.vendorsService.subscribeVendor(id, body, actor);
    return {
      success: true,
      message: 'Subscription activated successfully. Your service is now live on PlanZoo!',
      data,
    };
  }

  @Post(':id/extend-subscription')
  @UseGuards(AuthGuard)
  @Roles('admin')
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
  @UseGuards(AuthGuard)
  @Roles('vendor', 'admin')
  async getSubscriptions(@Req() req: any, @Param('id') id: string) {
    await this.ensureVendorOwnership(id, req.user as AuthenticatedUser);
    const data = await this.vendorsService.getSubscriptions(id);
    return {
      success: true,
      total: data.length,
      data,
    };
  }

  @Delete(':id')
  @UseGuards(AuthGuard)
  @Roles('vendor', 'admin')
  async delete(@Req() req: any, @Param('id') id: string) {
    await this.ensureVendorOwnership(id, req.user as AuthenticatedUser);
    await this.vendorsService.delete(id);
    return {
      success: true,
      message: 'Vendor deleted successfully',
    };
  }

  // Dedicated Subservice Package Endpoints (vendor_packages database table)
  @Get(':id/packages')
  @UseGuards(OptionalAuthGuard)
  async getPackages(@Req() req: any, @Param('id') vendorId: string) {
    const vendor = await this.vendorsService.findById(vendorId, req?.user || null);
    if (!vendor) {
      return { success: true, total: 0, data: [] };
    }
    const data = await this.vendorsService.getPackages(vendorId);
    return {
      success: true,
      total: data.length,
      data,
    };
  }

  @Get(':id/packages/:pkgId')
  @UseGuards(OptionalAuthGuard)
  async getPackage(@Req() req: any, @Param('id') vendorId: string, @Param('pkgId') pkgId: string) {
    const vendor = await this.vendorsService.findById(vendorId, req?.user || null);
    if (!vendor) {
      return { success: false, message: 'Subservice package not found', data: null };
    }
    const data = await this.vendorsService.getPackage(vendorId, pkgId);
    if (!data) {
      return { success: false, message: 'Subservice package not found', data: null };
    }
    return { success: true, data };
  }

  @Post(':id/packages')
  @UseGuards(AuthGuard)
  @Roles('vendor', 'admin')
  async createPackage(@Req() req: any, @Param('id') vendorId: string, @Body() body: any) {
    const actor = req.user as AuthenticatedUser;
    await this.ensureVendorOwnership(vendorId, actor);
    const data = await this.vendorsService.createPackage(vendorId, body, actor);
    return {
      success: true,
      message: 'Subservice package created successfully in database',
      data,
    };
  }

  @Put(':id/packages/:pkgId')
  @UseGuards(AuthGuard)
  @Roles('vendor', 'admin')
  async updatePackage(
    @Req() req: any,
    @Param('id') vendorId: string,
    @Param('pkgId') pkgId: string,
    @Body() body: any
  ) {
    const actor = req.user as AuthenticatedUser;
    await this.ensureVendorOwnership(vendorId, actor);
    const data = await this.vendorsService.updatePackage(vendorId, pkgId, body, actor);
    return {
      success: true,
      message: 'Subservice package updated successfully in database',
      data,
    };
  }

  @Delete(':id/packages/:pkgId')
  @UseGuards(AuthGuard)
  @Roles('vendor', 'admin')
  async deletePackage(@Req() req: any, @Param('id') vendorId: string, @Param('pkgId') pkgId: string) {
    await this.ensureVendorOwnership(vendorId, req.user as AuthenticatedUser);
    await this.vendorsService.deletePackage(vendorId, pkgId);
    return {
      success: true,
      message: 'Subservice package deleted successfully from database',
    };
  }
}

