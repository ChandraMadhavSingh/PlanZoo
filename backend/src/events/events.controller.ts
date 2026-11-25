import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { EventsService } from './events.service';

@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  async getAll(@Query('userId') userId?: string) {
    const data = await this.eventsService.findAll(userId);
    return {
      success: true,
      data,
    };
  }

  @Get(':id')
  async getOne(@Param('id') id: string) {
    const event = await this.eventsService.findById(id);
    if (!event) return { success: false, message: 'Event not found' };
    return { success: true, data: event };
  }

  @Post()
  async create(@Body() body: any) {
    const event = await this.eventsService.create(body);
    return {
      success: true,
      message: 'Event created successfully in database',
      data: event,
    };
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any) {
    const updated = await this.eventsService.update(id, body);
    if (!updated) return { success: false, message: 'Event not found' };
    return {
      success: true,
      message: 'Event updated successfully in database',
      data: updated,
    };
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    const deleted = await this.eventsService.delete(id);
    return {
      success: deleted,
      message: deleted ? 'Event deleted successfully from database' : 'Event not found',
    };
  }

  @Put(':id/tasks/:taskId/toggle')
  async toggleTask(@Param('id') id: string, @Param('taskId') taskId: string) {
    const updated = await this.eventsService.toggleTask(id, taskId);
    if (!updated) return { success: false, message: 'Event or task not found' };
    return { success: true, data: updated };
  }

  @Post(':id/tasks')
  async addTask(@Param('id') id: string, @Body() body: { title: string; category: string; dueDate: string; cost?: number }) {
    const updated = await this.eventsService.addTask(id, body.title, body.category, body.dueDate, body.cost);
    if (!updated) return { success: false, message: 'Event not found' };
    return { success: true, data: updated };
  }

  @Delete(':id/tasks/:taskId')
  async deleteTask(@Param('id') id: string, @Param('taskId') taskId: string) {
    const updated = await this.eventsService.deleteTask(id, taskId);
    return {
      success: true,
      message: 'Event task deleted successfully',
      data: updated,
    };
  }
}
