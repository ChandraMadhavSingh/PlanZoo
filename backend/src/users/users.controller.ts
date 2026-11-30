import { Controller, Get, Post, Put, Delete, Body, Param, Query, Req, UseGuards, ForbiddenException } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { UsersService } from './users.service';
import { AuthGuard, OptionalAuthGuard } from '../auth/auth.guard';
import { Roles, AuthenticatedUser } from '../auth/auth.decorators';
import { CheckIdentifierDto, LoginDto, RegisterDto } from './users.dto';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @UseGuards(AuthGuard)
  @Roles('admin')
  async getAllUsers() {
    const data = await this.usersService.findAllUsers();
    return {
      success: true,
      total: data.length,
      data,
    };
  }

  @Post()
  @UseGuards(AuthGuard)
  @Roles('admin')
  async createUser(@Body() body: any) {
    const data = await this.usersService.createUser(body);
    return {
      success: true,
      message: 'User created successfully in database',
      data,
    };
  }

  @Get('customers')
  @UseGuards(AuthGuard)
  @Roles('admin')
  async getCustomers() {
    const data = await this.usersService.findAllCustomers();
    return {
      success: true,
      data,
    };
  }

  @Get('vendors')
  @UseGuards(AuthGuard)
  @Roles('admin')
  async getVendors() {
    const data = await this.usersService.findAllVendors();
    return {
      success: true,
      data,
    };
  }


  @Post('check')
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  async check(@Body() body: CheckIdentifierDto) {
    const res = await this.usersService.checkUser(body?.identifier);
    return {
      success: true,
      ...res,
    };
  }

  @Post('check-user')
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  async checkUserAlias(@Body() body: CheckIdentifierDto) {
    const res = await this.usersService.checkUser(body?.identifier);
    return {
      success: true,
      ...res,
    };
  }

  @Post('login')
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  async login(@Body() body: LoginDto) {
    const res = await this.usersService.login(body);
    return {
      success: true,
      message: 'Login successful',
      data: res.user,
      token: res.token,
    };
  }

  @Post('logout')
  @UseGuards(OptionalAuthGuard)
  async logout(@Req() req: any, @Body() body: { id?: string; portal?: 'customer' | 'vendor' }) {
    const actor = req?.user as AuthenticatedUser | undefined;
    if (actor && (!body?.id || body.id === actor.id || actor.role === 'admin')) {
      const targetId = body?.id && actor.role === 'admin' ? body.id : actor.id;
      await this.usersService.logoutPortal(targetId, body?.portal);
    }
    return {
      success: true,
      message: 'Logged out successfully',
    };
  }

  @Post('register')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async register(@Body() body: RegisterDto) {
    const res = await this.usersService.register(body);
    return {
      success: true,
      message: 'Account created successfully in MySQL database',
      data: res.user,
      token: res.token,
    };
  }

  @Get('profile/:id?')
  @UseGuards(AuthGuard)
  async getProfile(@Req() req: any, @Param('id') id?: string, @Query('id') queryId?: string) {
    const actor = req.user as AuthenticatedUser;
    const targetId = id || queryId || actor.id;
    if (targetId !== actor.id && actor.role !== 'admin') {
      throw new ForbiddenException('You can only access your own profile.');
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
  @UseGuards(AuthGuard)
  async updateProfile(@Req() req: any, @Body() body: any, @Param('id') id?: string, @Query('id') queryId?: string) {
    const actor = req.user as AuthenticatedUser;
    const targetId = id || queryId || actor.id;
    if (targetId !== actor.id && actor.role !== 'admin') {
      throw new ForbiddenException('You can only update your own profile.');
    }
    const updated = await this.usersService.updateProfile(body, targetId, actor);
    return {
      success: true,
      message: 'Profile updated and saved in MySQL database',
      data: updated,
    };
  }

  @Delete('profile/:id?/avatar')
  @UseGuards(AuthGuard)
  async deleteAvatar(@Req() req: any, @Param('id') id?: string, @Query('id') queryId?: string) {
    const actor = req.user as AuthenticatedUser;
    const targetId = id || queryId || actor.id;
    if (targetId !== actor.id && actor.role !== 'admin') {
      throw new ForbiddenException('You can only modify your own avatar.');
    }
    const updated = await this.usersService.updateProfile({ avatar: '' }, targetId, actor);
    return {
      success: true,
      message: 'Profile photo deleted successfully',
      data: updated,
    };
  }

  @Put(':id/suspend')
  @UseGuards(AuthGuard)
  @Roles('admin')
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
  @UseGuards(AuthGuard)
  async updateUser(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    const actor = req.user as AuthenticatedUser;
    if (id !== actor.id && actor.role !== 'admin') {
      throw new ForbiddenException('You can only update your own account.');
    }
    const updated = await this.usersService.updateProfile(body, id, actor);
    return {
      success: true,
      message: 'User updated successfully in database',
      data: updated,
    };
  }

  @Delete(':id')
  @UseGuards(AuthGuard)
  @Roles('admin')
  async deleteUser(@Param('id') id: string) {
    const deleted = await this.usersService.deleteUser(id);
    return {
      success: deleted,
      message: deleted ? 'User deleted successfully from database' : 'User not found',
    };
  }
}
