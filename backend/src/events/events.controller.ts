import { Controller, Get, Post, Put, Delete, Body, Param, Query, Req, UseGuards, ForbiddenException } from '@nestjs/common';
import { EventsService } from './events.service';
import { AuthGuard } from '../auth/auth.guard';
import { AuthenticatedUser } from '../auth/auth.decorators';

@Controller('events')
@UseGuards(AuthGuard)
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  async getAll(@Req() req: any, @Query('userId') userId?: string) {
    const actor = req.user as AuthenticatedUser;
    const targetUserId = actor.role === 'admin' && userId ? userId : actor.id;
    const data = await this.eventsService.findAll(targetUserId);
    return {
      success: true,
      data,
    };
  }

  @Get(':id')
  async getOne(@Req() req: any, @Param('id') id: string) {
    const actor = req.user as AuthenticatedUser;
    const event = await this.eventsService.findById(id);
    if (!event) return { success: false, message: 'Event not found' };
    if (actor.role !== 'admin' && event.userId && event.userId !== actor.id) {
      throw new ForbiddenException('Access denied.');
    }
    return { success: true, data: event };
  }

  @Post()
  async create(@Req() req: any, @Body() body: any) {
    const actor = req.user as AuthenticatedUser;
    const event = await this.eventsService.create({ ...body, userId: actor.id });
    return {
      success: true,
      message: 'Event created successfully in database',
      data: event,
    };
  }

  @Put(':id')
  async update(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    const actor = req.user as AuthenticatedUser;
    const existing = await this.eventsService.findById(id);
    if (existing && actor.role !== 'admin' && existing.userId && existing.userId !== actor.id) {
      throw new ForbiddenException('Access denied.');
    }
    const updated = await this.eventsService.update(id, body);
    if (!updated) return { success: false, message: 'Event not found' };
    return {
      success: true,
      message: 'Event updated successfully in database',
      data: updated,
    };
  }

  @Delete(':id')
  async delete(@Req() req: any, @Param('id') id: string) {
    const actor = req.user as AuthenticatedUser;
    const existing = await this.eventsService.findById(id);
    if (existing && actor.role !== 'admin' && existing.userId && existing.userId !== actor.id) {
      throw new ForbiddenException('Access denied.');
    }
    const deleted = await this.eventsService.delete(id);
    return {
      success: deleted,
      message: deleted ? 'Event deleted successfully from database' : 'Event not found',
    };
  }

  @Put(':id/tasks/:taskId/toggle')
  async toggleTask(@Req() req: any, @Param('id') id: string, @Param('taskId') taskId: string) {
    const actor = req.user as AuthenticatedUser;
    const existing = await this.eventsService.findById(id);
    if (existing && actor.role !== 'admin' && existing.userId && existing.userId !== actor.id) {
      throw new ForbiddenException('Access denied.');
    }
    const updated = await this.eventsService.toggleTask(id, taskId);
    if (!updated) return { success: false, message: 'Event or task not found' };
    return { success: true, data: updated };
  }

  @Post(':id/tasks')
  async addTask(@Req() req: any, @Param('id') id: string, @Body() body: { title: string; category: string; dueDate: string; cost?: number }) {
    const actor = req.user as AuthenticatedUser;
    const existing = await this.eventsService.findById(id);
    if (existing && actor.role !== 'admin' && existing.userId && existing.userId !== actor.id) {
      throw new ForbiddenException('Access denied.');
    }
    const updated = await this.eventsService.addTask(id, body.title, body.category, body.dueDate, body.cost);
    if (!updated) return { success: false, message: 'Event not found' };
    return { success: true, data: updated };
  }

  @Delete(':id/tasks/:taskId')
  async deleteTask(@Req() req: any, @Param('id') id: string, @Param('taskId') taskId: string) {
    const actor = req.user as AuthenticatedUser;
    const existing = await this.eventsService.findById(id);
    if (existing && actor.role !== 'admin' && existing.userId && existing.userId !== actor.id) {
      throw new ForbiddenException('Access denied.');
    }
    const updated = await this.eventsService.deleteTask(id, taskId);
    return {
      success: true,
      message: 'Event task deleted successfully',
      data: updated,
    };
  }
}
