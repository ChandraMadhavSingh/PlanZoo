import { Controller, Get, Post, Put, Delete, Param, Query, Body, NotFoundException, UseGuards } from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { AuthGuard } from '../auth/auth.guard';
import { Roles } from '../auth/auth.decorators';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  async getAll() {
    const data = await this.categoriesService.findAll();
    return {
      success: true,
      data,
    };
  }

  @Get('subcategories/all')
  async getAllSubcategories(@Query('categoryId') categoryId?: string) {
    const data = await this.categoriesService.findAllSubcategories(categoryId);
    return {
      success: true,
      data,
    };
  }

  @Get('subcategories/:slug')
  async getSubcategoryBySlug(@Param('slug') slug: string) {
    const subcategory = await this.categoriesService.findSubcategoryBySlug(slug);
    if (!subcategory) {
      throw new NotFoundException(`Subcategory '${slug}' not found`);
    }
    return {
      success: true,
      data: subcategory,
    };
  }

  @Get(':slug')
  async getBySlug(@Param('slug') slug: string) {
    const category = await this.categoriesService.findBySlug(slug);
    if (!category) {
      return { success: false, message: 'Category not found' };
    }
    return { success: true, data: category };
  }

  @Get(':categoryId/subcategories')
  async getSubcategoriesByCategory(@Param('categoryId') categoryId: string) {
    const data = await this.categoriesService.findAllSubcategories(categoryId);
    return {
      success: true,
      data,
    };
  }

  @Post()
  @UseGuards(AuthGuard)
  @Roles('admin')
  async createCategory(@Body() body: any) {
    const created = await this.categoriesService.createCategory(body);
    return {
      success: true,
      message: 'Category created successfully in database',
      data: created,
    };
  }

  @Post('subcategories')
  @UseGuards(AuthGuard)
  @Roles('admin')
  async createSubcategory(@Body() body: any) {
    const created = await this.categoriesService.createSubcategory(body);
    return {
      success: true,
      message: 'Subcategory created successfully in database',
      data: created,
    };
  }

  @Put(':id')
  @UseGuards(AuthGuard)
  @Roles('admin')
  async updateCategory(@Param('id') id: string, @Body() body: any) {
    const updated = await this.categoriesService.updateCategory(id, body);
    return {
      success: true,
      message: 'Category updated successfully in database',
      data: updated,
    };
  }

  @Put('subcategories/:id')
  @UseGuards(AuthGuard)
  @Roles('admin')
  async updateSubcategory(@Param('id') id: string, @Body() body: any) {
    const updated = await this.categoriesService.updateSubcategory(id, body);
    return {
      success: true,
      message: 'Subcategory updated successfully in database',
      data: updated,
    };
  }

  @Delete('subcategories/:id')
  @UseGuards(AuthGuard)
  @Roles('admin')
  async deleteSubcategory(@Param('id') id: string) {
    await this.categoriesService.deleteSubcategory(id);
    return {
      success: true,
      message: 'Subcategory deleted successfully from database',
    };
  }

  @Delete(':id')
  @UseGuards(AuthGuard)
  @Roles('admin')
  async deleteCategory(@Param('id') id: string) {
    await this.categoriesService.deleteCategory(id);
    return {
      success: true,
      message: 'Category deleted successfully from database',
    };
  }

  @Post('seed/sync')
  @UseGuards(AuthGuard)
  @Roles('admin')
  async triggerSeed() {
    const result = await this.categoriesService.seed();
    return {
      success: true,
      message: 'Categories and subcategories tables seeded & saved successfully',
      result,
    };
  }
}
