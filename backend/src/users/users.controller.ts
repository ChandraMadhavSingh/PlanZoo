import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async getAllUsers() {
    const data = await this.usersService.findAllUsers();
    return {
      success: true,
      total: data.length,
      data,
    };
  }

  @Post()
  async createUser(@Body() body: any) {
    const data = await this.usersService.createUser(body);
    return {
      success: true,
      message: 'User created successfully in database',
      data,
    };
  }

  @Get('customers')
  async getCustomers() {
    const data = await this.usersService.findAllCustomers();
    return {
      success: true,
      data,
    };
  }

  @Get('vendors')
  async getVendors() {
    const data = await this.usersService.findAllVendors();
    return {
      success: true,
      data,
    };
  }


  @Post('check')
  async check(@Body() body: { identifier: string }) {
    const res = await this.usersService.checkUser(body?.identifier);
    return {
      success: true,
      ...res,
    };
  }

  @Post('check-user')
  async checkUserAlias(@Body() body: { identifier: string }) {
    const res = await this.usersService.checkUser(body?.identifier);
    return {
      success: true,
      ...res,
    };
  }

  @Post('login')
  async login(@Body() body: { email?: string; phone?: string; identifier?: string; password?: string; customerId?: string; portal?: 'customer' | 'vendor' | 'admin' }) {
    const res = await this.usersService.login(body);
    return {
      success: true,
      message: 'Login successful',
      data: res.user,
      token: res.token,
    };
  }

  @Post('logout')
  async logout(@Body() body: { id?: string; portal?: 'customer' | 'vendor' }) {
    if (body?.id) {
      await this.usersService.logoutPortal(body.id, body.portal);
    }
    return {
      success: true,
      message: 'Logged out successfully',
    };
  }

  @Post('register')
  async register(@Body() body: { name: string; email: string; password?: string; phone?: string; city?: string }) {
    const res = await this.usersService.register(body);
    return {
      success: true,
      message: 'Customer account created successfully in MySQL database',
      data: res.user,
      token: res.token,
    };
  }

  @Get('profile/:id?')
  async getProfile(@Param('id') id?: string, @Query('id') queryId?: string) {
    const targetId = id || queryId;
    if (!targetId) {
      return {
        success: false,
        data: null,
        message: 'User ID is required',
      };
    }
    const data = await this.usersService.getProfile(targetId);
    if (!data) {
      return {
        success: false,
        data: null,
        message: `Account with ID "${targetId}" not found in database`,
      };
    }
    return {
      success: true,
      data,
    };
  }

  @Put('profile/:id?')
  async updateProfile(@Body() body: any, @Param('id') id?: string, @Query('id') queryId?: string) {
    const targetId = id || queryId;
    if (!targetId) {
      return { success: false, message: 'User ID is required' };
    }
    const updated = await this.usersService.updateProfile(body, targetId);
    return {
      success: true,
      message: 'Profile updated and saved in MySQL database',
      data: updated,
    };
  }

  @Delete('profile/:id?/avatar')
  async deleteAvatar(@Param('id') id?: string, @Query('id') queryId?: string) {
    const targetId = id || queryId;
    if (!targetId) {
      return { success: false, message: 'User ID is required' };
    }
    const updated = await this.usersService.updateProfile({ avatar: '' }, targetId);
    return {
      success: true,
      message: 'Profile photo deleted successfully',
      data: updated,
    };
  }

  @Put(':id/suspend')
  async suspendUser(
    @Param('id') id: string,
    @Body() body: { suspend: boolean; reason?: string }
  ) {
    const updated = await this.usersService.suspendUser(
      id,
      Boolean(body.suspend),
      body.reason
    );
    return {
      success: true,
      message: body.suspend
        ? 'User account suspended successfully'
        : 'User account reactivated successfully',
      data: updated,
    };
  }

  @Put(':id')
  async updateUser(@Param('id') id: string, @Body() body: any) {
    const updated = await this.usersService.updateProfile(body, id);
    return {
      success: true,
      message: 'User updated successfully in database',
      data: updated,
    };
  }

  @Delete(':id')
  async deleteUser(@Param('id') id: string) {
    const deleted = await this.usersService.deleteUser(id);
    return {
      success: deleted,
      message: deleted ? 'User deleted successfully from database' : 'User not found',
    };
  }
}
