import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  SubscriptionPlansService,
  SubscriptionPlanRecord,
} from './subscription-plans.service';
import { AuthGuard } from '../auth/auth.guard';
import { Roles } from '../auth/auth.decorators';

@Controller('subscription-plans')
export class SubscriptionPlansController {
  constructor(private readonly service: SubscriptionPlansService) {}

  @Get()
  async getAll(@Query('all') all?: string) {
    const includeInactive = all === 'true' || all === '1';
    const data = await this.service.findAll(includeInactive);
    return {
      success: true,
      data,
    };
  }

  @Get(':id')
  async getOne(@Param('id') id: string) {
    const data = await this.service.findOne(id);
    return {
      success: true,
      data,
    };
  }

  @Post()
  @UseGuards(AuthGuard)
  @Roles('admin')
  async create(
    @Body()
    body: {
      id?: string;
      name: string;
      subtitle?: string;
      monthlyPrice: number;
      sixMonthDiscountPercent?: number;
      sixMonthPrice: number;
      yearlyDiscountPercent?: number;
      yearlyPrice: number;
      isPopular?: boolean;
      features?: string[];
      displayOrder?: number;
      isActive?: boolean;
    }
  ) {
    const data = await this.service.create(body);
    return {
      success: true,
      message: 'Subscription plan created successfully',
      data,
    };
  }

  @Put(':id')
  @UseGuards(AuthGuard)
  @Roles('admin')
  async update(
    @Param('id') id: string,
    @Body() body: Partial<SubscriptionPlanRecord>
  ) {
    const data = await this.service.update(id, body);
    return {
      success: true,
      message: `Subscription plan '${data.name}' updated successfully`,
      data,
    };
  }

  @Delete(':id')
  @UseGuards(AuthGuard)
  @Roles('admin')
  async delete(@Param('id') id: string) {
    const data = await this.service.delete(id);
    return {
      success: true,
      message: 'Subscription plan deleted successfully',
      data,
    };
  }
}

