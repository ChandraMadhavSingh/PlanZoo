import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { VendorQueriesService } from './vendor-queries.service';

@Controller('vendor-queries')
export class VendorQueriesController {
  constructor(private readonly vendorQueriesService: VendorQueriesService) {}

  @Get()
  async getAll(
    @Query('vendorUserId') vendorUserId?: string,
    @Query('vendorEmail') vendorEmail?: string,
    @Query('status') status?: string
  ) {
    const data = await this.vendorQueriesService.findAll({
      vendorUserId,
      vendorEmail,
      status,
    });
    return {
      success: true,
      data,
    };
  }

  @Post()
  async create(@Body() body: any) {
    const data = await this.vendorQueriesService.create(body);
    return {
      success: true,
      message: 'Query submitted successfully',
      data,
    };
  }

  @Put(':id')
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
  async remove(@Param('id') id: string) {
    const deleted = await this.vendorQueriesService.delete(id);
    return {
      success: deleted,
      message: deleted ? 'Query deleted successfully' : 'Query not found',
    };
  }
}
