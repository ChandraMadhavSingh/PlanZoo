import { Controller, Get, Post, Put, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { ContentService } from './content.service';
import { AuthGuard } from '../auth/auth.guard';
import { Roles } from '../auth/auth.decorators';

@Controller('content')
export class ContentController {
  constructor(private readonly contentService: ContentService) {}

  @Get('sections')
  async getAllSections() {
    const data = await this.contentService.getAllSections();
    return {
      success: true,
      data,
    };
  }

  @Get('sections/:key')
  async getSectionByKey(@Param('key') key: string) {
    const data = await this.contentService.getSectionByKey(key);
    return {
      success: true,
      data,
    };
  }

  @Put('sections/:key')
  @UseGuards(AuthGuard)
  @Roles('admin')
  async updateSection(@Param('key') key: string, @Body() body: any) {
    await this.contentService.updateSection(key, body);
    const data = await this.contentService.getSectionByKey(key);
    return {
      success: true,
      message: `Section ${key} updated successfully`,
      data,
    };
  }

  @Get('category-tabs')
  async getCategoryTabs() {
    const data = await this.contentService.getCategoryTabs();
    return {
      success: true,
      total: data.length,
      data,
    };
  }

  @Post('category-tabs')
  @UseGuards(AuthGuard)
  @Roles('admin')
  async createCategoryTab(@Body() body: any) {
    const data = await this.contentService.createCategoryTab(body);
    return {
      success: true,
      message: 'Category tab created successfully in database',
      data,
    };
  }

  @Put('category-tabs/:id')
  @UseGuards(AuthGuard)
  @Roles('admin')
  async updateCategoryTab(@Param('id') id: string, @Body() body: any) {
    const data = await this.contentService.updateCategoryTab(id, body);
    return {
      success: true,
      message: 'Category tab updated successfully in database',
      data,
    };
  }

  @Delete('category-tabs/:id')
  @UseGuards(AuthGuard)
  @Roles('admin')
  async deleteCategoryTab(@Param('id') id: string) {
    const deleted = await this.contentService.deleteCategoryTab(id);
    return {
      success: deleted,
      message: deleted ? 'Category tab deleted successfully' : 'Not found',
    };
  }

  @Get('event-types')
  async getEventTypes() {
    const data = await this.contentService.getEventTypes();
    return {
      success: true,
      total: data.length,
      data,
    };
  }

  @Post('event-types')
  @UseGuards(AuthGuard)
  @Roles('admin')
  async createEventType(@Body() body: any) {
    const data = await this.contentService.createEventType(body);
    return {
      success: true,
      message: 'Event type created successfully in database',
      data,
    };
  }

  @Put('event-types/:id')
  @UseGuards(AuthGuard)
  @Roles('admin')
  async updateEventType(@Param('id') id: string, @Body() body: any) {
    const data = await this.contentService.updateEventType(id, body);
    return {
      success: true,
      message: 'Event type updated successfully in database',
      data,
    };
  }

  @Delete('event-types/:id')
  @UseGuards(AuthGuard)
  @Roles('admin')
  async deleteEventType(@Param('id') id: string) {
    const deleted = await this.contentService.deleteEventType(id);
    return {
      success: deleted,
      message: deleted ? 'Event type deleted successfully' : 'Not found',
    };
  }

  @Get('popular-locations')
  async getPopularLocations() {
    const data = await this.contentService.getPopularLocations();
    return {
      success: true,
      total: data.length,
      data,
    };
  }

  @Post('popular-locations')
  @UseGuards(AuthGuard)
  @Roles('admin')
  async createPopularLocation(@Body() body: any) {
    const data = await this.contentService.createPopularLocation(body);
    return {
      success: true,
      message: 'Popular location created successfully in database',
      data,
    };
  }

  @Put('popular-locations/:id')
  @UseGuards(AuthGuard)
  @Roles('admin')
  async updatePopularLocation(@Param('id') id: string, @Body() body: any) {
    const data = await this.contentService.updatePopularLocation(id, body);
    return {
      success: true,
      message: 'Popular location updated successfully in database',
      data,
    };
  }

  @Delete('popular-locations/:id')
  @UseGuards(AuthGuard)
  @Roles('admin')
  async deletePopularLocation(@Param('id') id: string) {
    const deleted = await this.contentService.deletePopularLocation(id);
    return {
      success: deleted,
      message: deleted ? 'Popular location deleted successfully' : 'Not found',
    };
  }
}
