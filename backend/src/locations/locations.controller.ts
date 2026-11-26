import { Controller, Get, Post, Put, Delete, Body, Param, Query, NotFoundException, UseGuards } from '@nestjs/common';
import { LocationsService } from './locations.service';
import { AuthGuard } from '../auth/auth.guard';
import { Roles } from '../auth/auth.decorators';

@Controller('locations')
export class LocationsController {
  constructor(private readonly locationsService: LocationsService) {}

  @Post('cities')
  @UseGuards(AuthGuard)
  @Roles('vendor', 'admin')
  async ensureCity(@Body() body: { name: string; stateName?: string; stateId?: string }) {
    const data = await this.locationsService.ensureCity(body.name, body.stateName, body.stateId);
    return {
      success: true,
      message: 'City verified and saved into database',
      data,
    };
  }

  @Put('cities/:id')
  @UseGuards(AuthGuard)
  @Roles('admin')
  async updateCity(@Param('id') id: string, @Body() body: any) {
    const data = await this.locationsService.updateCity(id, body);
    if (!data) return { success: false, message: 'City not found' };
    return {
      success: true,
      message: 'City updated successfully in database',
      data,
    };
  }

  @Delete('cities/:id')
  @UseGuards(AuthGuard)
  @Roles('admin')
  async deleteCity(@Param('id') id: string) {
    const deleted = await this.locationsService.deleteCity(id);
    return {
      success: deleted,
      message: deleted ? 'City deleted successfully from database' : 'City not found',
    };
  }

  @Get('states')
  async getAllStates() {
    const data = await this.locationsService.getAllStates();
    return {
      success: true,
      total: data.length,
      data,
    };
  }

  @Get('popular')
  async getPopularCities() {
    const data = await this.locationsService.getPopularCities();
    return {
      success: true,
      total: data.length,
      data,
    };
  }

  @Get('names')
  async getCityNames() {
    const data = await this.locationsService.getCityNames();
    return {
      success: true,
      total: data.length,
      data,
    };
  }

  @Get('cities')
  async getAllCities(
    @Query('stateId') stateId?: string,
    @Query('stateCode') stateCode?: string,
    @Query('query') query?: string,
    @Query('popular') popular?: string,
    @Query('tier') tier?: string,
    @Query('limit') limit?: string
  ) {
    const isPopular = popular !== undefined ? popular === 'true' || popular === '1' : undefined;
    const data = await this.locationsService.getAllCities({
      stateId,
      stateCode,
      query,
      isPopular,
      tier,
      limit: limit ? Number(limit) : undefined,
    });
    return {
      success: true,
      total: data.length,
      data,
    };
  }

  @Get('states/:id')
  async getStateById(@Param('id') id: string) {
    const state = await this.locationsService.getStateById(id);
    if (!state) {
      throw new NotFoundException(`State with ID '${id}' not found`);
    }
    return {
      success: true,
      data: state,
    };
  }

  @Get('states/:id/cities')
  async getCitiesByState(@Param('id') stateId: string) {
    const data = await this.locationsService.getCitiesByState(stateId);
    return {
      success: true,
      total: data.length,
      data,
    };
  }
}
