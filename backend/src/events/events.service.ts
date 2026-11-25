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

  async findAll(userId?: string): Promise<EventItem[]> {
    let events: any[] = [];
    if (userId && userId !== 'all') {
      events = await this.db.query('SELECT * FROM `events` WHERE `user_id` = ? ORDER BY `event_date` ASC', [userId]);
    } else {
      events = await this.db.query('SELECT * FROM `events` ORDER BY `event_date` ASC');
    }
    const results: EventItem[] = [];

    for (const ev of events) {
      const tasks = await this.db.query('SELECT * FROM `event_tasks` WHERE `event_id` = ? ORDER BY `created_at` ASC', [ev.id]);
      results.push({
        id: ev.id,
        userId: ev.user_id,
        title: ev.title,
        eventType: ev.event_type,
        date: safeFormatDate(ev.event_date),
        location: ev.location,
        guestCount: ev.guest_count,
        budget: ev.budget,
        spent: ev.spent,
        remaining: ev.remaining,
        pendingPayments: ev.pending_payments,
        vendorsBooked: ev.vendors_booked,
        tasksCompleted: ev.tasks_completed,
        totalTasks: ev.total_tasks,
        bookedVendorIds: (() => {
          try {
            return typeof ev.booked_vendor_ids === 'string' ? JSON.parse(ev.booked_vendor_ids) : ev.booked_vendor_ids || [];
          } catch {
            return [];
          }
        })(),
        tasks: tasks.map((t) => ({
          id: t.id,
          title: t.title,
          category: t.category,
          dueDate: t.due_date,
          completed: Boolean(t.completed),
          assignedVendor: t.assigned_vendor,
          cost: t.cost,
        })),
      });
    }

    return results;
  }

  async findById(id: string): Promise<EventItem | undefined> {
    const rows = await this.db.query('SELECT * FROM `events` WHERE `id` = ? LIMIT 1', [id]);
    if (rows.length === 0) return undefined;
    const ev = rows[0];
    const tasks = await this.db.query('SELECT * FROM `event_tasks` WHERE `event_id` = ? ORDER BY `created_at` ASC', [ev.id]);

    return {
      id: ev.id,
      userId: ev.user_id,
      title: ev.title,
      eventType: ev.event_type,
      date: safeFormatDate(ev.event_date),
      location: ev.location,
      guestCount: ev.guest_count,
      budget: ev.budget,
      spent: ev.spent,
      remaining: ev.remaining,
      pendingPayments: ev.pending_payments,
      vendorsBooked: ev.vendors_booked,
      tasksCompleted: ev.tasks_completed,
      totalTasks: ev.total_tasks,
      bookedVendorIds: (() => {
        try {
          return typeof ev.booked_vendor_ids === 'string' ? JSON.parse(ev.booked_vendor_ids) : ev.booked_vendor_ids || [];
        } catch {
          return [];
        }
      })(),
      tasks: tasks.map((t) => ({
        id: t.id,
        title: t.title,
        category: t.category,
        dueDate: t.due_date,
        completed: Boolean(t.completed),
        assignedVendor: t.assigned_vendor,
        cost: t.cost,
      })),
    };
  }

  async create(data: Partial<EventItem>): Promise<EventItem> {
    const id = `evt-${Date.now()}`;
    const userId = data.userId || '';
    const title = data.title || 'My New Celebration';
    const eventType = data.eventType || 'Wedding';
    const date = data.date || new Date().toISOString().split('T')[0];
    const location = data.location || 'Mumbai';
    const guestCount = data.guestCount || 100;
    const budget = data.budget || 500000;

    await this.db.query(
      `INSERT INTO \`events\` 
      (\`id\`, \`user_id\`, \`title\`, \`event_type\`, \`event_date\`, \`location\`, \`guest_count\`, \`budget\`, \`spent\`, \`remaining\`, \`pending_payments\`, \`vendors_booked\`, \`tasks_completed\`, \`total_tasks\`, \`booked_vendor_ids\`)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 0, 0, 0, 4, '[]')`,
      [id, userId, title, eventType, date, location, guestCount, budget, budget]
    );

    const defaultTasks = [
      { id: `tsk-1-${Date.now()}`, title: 'Select & Book Main Venue', category: 'Venues', dueDate: date },
      { id: `tsk-2-${Date.now()}`, title: 'Hire Photographer / Cinematographer', category: 'Photography', dueDate: date },
      { id: `tsk-3-${Date.now()}`, title: 'Taste and Finalize Menu', category: 'Food & Catering', dueDate: date },
      { id: `tsk-4-${Date.now()}`, title: 'Design & Send Digital Invites', category: 'Invitations', dueDate: date },
    ];

    for (const t of defaultTasks) {
      await this.db.query(
        'INSERT INTO `event_tasks` (`id`, `event_id`, `title`, `category`, `due_date`, `completed`, `cost`) VALUES (?, ?, ?, ?, ?, 0, 0)',
        [t.id, id, t.title, t.category, t.dueDate]
      );
    }

    return (await this.findById(id))!;
  }

  async toggleTask(eventId: string, taskId: string): Promise<EventItem | undefined> {
    const taskRows = await this.db.query('SELECT * FROM `event_tasks` WHERE `id` = ? AND `event_id` = ?', [taskId, eventId]);
    if (taskRows.length === 0) return undefined;

    const nextCompleted = !taskRows[0].completed;
    await this.db.query('UPDATE `event_tasks` SET `completed` = ? WHERE `id` = ?', [nextCompleted ? 1 : 0, taskId]);

    // Recalculate tasks completed count
    const [counts]: any = await this.db.query(
      'SELECT SUM(CASE WHEN `completed` = 1 THEN 1 ELSE 0 END) as completedCount, COUNT(*) as totalCount FROM `event_tasks` WHERE `event_id` = ?',
      [eventId]
    );

    await this.db.query('UPDATE \`events\` SET \`tasks_completed\` = ?, \`total_tasks\` = ? WHERE \`id\` = ?', [
      counts[0].completedCount || 0,
      counts[0].totalCount || 0,
      eventId,
    ]);

    return await this.findById(eventId);
  }

  async addTask(eventId: string, title: string, category: string, dueDate: string, cost = 0): Promise<EventItem | undefined> {
    const taskId = `tsk-${Date.now()}`;
    await this.db.query(
      'INSERT INTO `event_tasks` (`id`, `event_id`, `title`, `category`, `due_date`, `completed`, `cost`) VALUES (?, ?, ?, ?, ?, 0, ?)',
      [taskId, eventId, title, category, dueDate, cost]
    );

    const [counts]: any = await this.db.query('SELECT COUNT(*) as totalCount FROM `event_tasks` WHERE `event_id` = ?', [eventId]);
    await this.db.query('UPDATE `events` SET `total_tasks` = ? WHERE `id` = ?', [counts[0].totalCount, eventId]);

    return await this.findById(eventId);
  }

  async update(id: string, data: Partial<EventItem>): Promise<EventItem | undefined> {
    const existing = await this.findById(id);
    if (!existing) return undefined;

    const budget = data.budget !== undefined ? Number(data.budget) : existing.budget;
    const spent = data.spent !== undefined ? Number(data.spent) : existing.spent;
    const remaining = Math.max(0, budget - spent);

    await this.db.query(
      `UPDATE \`events\` SET
        \`title\` = COALESCE(?, \`title\`),
        \`event_type\` = COALESCE(?, \`event_type\`),
        \`event_date\` = COALESCE(?, \`event_date\`),
        \`location\` = COALESCE(?, \`location\`),
        \`guest_count\` = COALESCE(?, \`guest_count\`),
        \`budget\` = ?,
        \`spent\` = ?,
        \`remaining\` = ?
      WHERE \`id\` = ?`,
      [
        data.title || null,
        data.eventType || null,
        data.date || null,
        data.location || null,
        data.guestCount !== undefined ? Number(data.guestCount) : null,
        budget,
        spent,
        remaining,
        id,
      ]
    );

    return await this.findById(id);
  }

  async delete(id: string): Promise<boolean> {
    await this.db.query('DELETE FROM `event_tasks` WHERE `event_id` = ?', [id]);
    const res: any = await this.db.query('DELETE FROM `events` WHERE `id` = ?', [id]);
    return res?.affectedRows > 0;
  }

  async deleteTask(eventId: string, taskId: string): Promise<EventItem | undefined> {
    await this.db.query('DELETE FROM `event_tasks` WHERE `id` = ? AND `event_id` = ?', [taskId, eventId]);
    const [counts]: any = await this.db.query(
      'SELECT SUM(CASE WHEN `completed` = 1 THEN 1 ELSE 0 END) as completedCount, COUNT(*) as totalCount FROM `event_tasks` WHERE `event_id` = ?',
      [eventId]
    );
    await this.db.query('UPDATE `events` SET `tasks_completed` = ?, `total_tasks` = ? WHERE `id` = ?', [
      counts[0]?.completedCount || 0,
      counts[0]?.totalCount || 0,
      eventId,
    ]);
    return await this.findById(eventId);
  }
}
