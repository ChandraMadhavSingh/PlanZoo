import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { EventItem } from '../types';

function safeFormatDate(d: any): string {
  if (!d) return '';
  if (typeof d === 'string') return d.includes('T') ? d.split('T')[0] : d;
  try {
    const dt = new Date(d);
    return isNaN(dt.getTime()) ? '' : dt.toISOString().split('T')[0];
  } catch {
    return '';
  }
}

@Injectable()
export class EventsService {
  constructor(private readonly db: DatabaseService) {}

  async findAll(_userId?: string): Promise<EventItem[]> {
    return [];
  }

  async findById(_id: string): Promise<EventItem | undefined> {
    return undefined;
  }

  async create(data: Partial<EventItem>): Promise<EventItem> {
    return {
      id: `evt-${Date.now()}`,
      userId: data.userId || '',
      title: data.title || 'Celebration',
      eventType: data.eventType || 'Wedding',
      date: data.date || '',
      location: data.location || '',
      guestCount: data.guestCount || 100,
      budget: data.budget || 500000,
      spent: 0,
      remaining: data.budget || 500000,
      pendingPayments: 0,
      vendorsBooked: 0,
      tasksCompleted: 0,
      totalTasks: 0,
      bookedVendorIds: [],
      tasks: [],
    };
  }

  async toggleTask(_eventId: string, _taskId: string): Promise<EventItem | undefined> {
    return undefined;
  }

  async addTask(_eventId: string, _title: string, _category: string, _dueDate: string, _cost = 0): Promise<EventItem | undefined> {
    return undefined;
  }

  async update(_id: string, _data: Partial<EventItem>): Promise<EventItem | undefined> {
    return undefined;
  }

  async delete(_id: string): Promise<boolean> {
    return true;
  }

  async deleteTask(_eventId: string, _taskId: string): Promise<EventItem | undefined> {
    return undefined;
  }
}
