import { Controller, Get, Post, Put, Delete, Body, Param, Query, Req, UseGuards, ForbiddenException, NotFoundException } from '@nestjs/common';
import { VendorQueriesService } from './vendor-queries.service';
import { AuthGuard } from '../auth/auth.guard';
import { Roles, AuthenticatedUser } from '../auth/auth.decorators';

@Controller('vendor-queries')
@UseGuards(AuthGuard)
export class VendorQueriesController {
  constructor(private readonly vendorQueriesService: VendorQueriesService) {}

  @Get()
  @Roles('vendor', 'admin')
  async getAll(
    @Req() req: any,
    @Query('vendorUserId') vendorUserId?: string,
    @Query('vendorEmail') vendorEmail?: string,
    @Query('status') status?: string
  ) {
    const actor = req.user as AuthenticatedUser;
    const data = actor.role === 'admin'
      ? await this.vendorQueriesService.findAll({ vendorUserId, vendorEmail, status })
      : await this.vendorQueriesService.findAll({
          vendorUserId: actor.id,
          vendorEmail: actor.email || undefined,
          status,
        });
    return {
      success: true,
      data,
    };
  }

  @Post()
  @Roles('vendor', 'admin')
  async create(@Req() req: any, @Body() body: any) {
    const actor = req.user as AuthenticatedUser;
    const payload = actor.role === 'admin'
      ? body
      : {
          ...body,
          vendorUserId: actor.id,
          vendorEmail: actor.email || body?.vendorEmail || null,
          vendorName: body?.vendorName || actor.name || 'Vendor Partner',
          vendorPhone: body?.vendorPhone || actor.phone || null,
        };
    const data = await this.vendorQueriesService.create(payload);
    return {
      success: true,
      message: 'Query submitted successfully',
      data,
    };
  }

  @Put(':id')
  @Roles('admin')
  async update(
    @Param('id') id: string,
    @Body() body: { status?: string; adminReply?: string }
  ) {
    const data = await this.vendorQueriesService.update(id, body);
    return {
      success: true,
      message: 'Query updated successfully',
      data,
    };
  }

  @Delete(':id')
  @Roles('vendor', 'admin')
  async remove(@Req() req: any, @Param('id') id: string) {
    const actor = req.user as AuthenticatedUser;
    const existing = await this.vendorQueriesService.findById(id);
    if (!existing) {
      throw new NotFoundException('Query not found');
    }
    if (actor.role !== 'admin') {
      const sameUser = existing.vendorUserId && existing.vendorUserId === actor.id;
      const sameEmail = actor.email && existing.vendorEmail && existing.vendorEmail.toLowerCase() === actor.email.toLowerCase();
      if (!sameUser && !sameEmail) {
        throw new ForbiddenException('You can only delete your own queries.');
      }
    }
    const deleted = await this.vendorQueriesService.delete(id);
    return {
      success: deleted,
      message: deleted ? 'Query deleted successfully' : 'Query not found',
    };
  }
}
