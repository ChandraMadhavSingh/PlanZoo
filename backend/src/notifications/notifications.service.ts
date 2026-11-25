import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { NotificationItem } from '../types';

export interface NotificationQueryParams {
  userId?: string;
  identifiers?: string[];
  role?: string;
}

@Injectable()
export class NotificationsService {
  constructor(private readonly db: DatabaseService) {}

  private mapRow(r: any): NotificationItem {
    return {
      id: r.id,
      userId: r.user_id,
      targetRole: r.target_role || 'all',
      title: r.title,
      message: r.message,
      type: r.type,
      timestamp: r.timestamp || 'Just now',
      read: Boolean(r.is_read),
      link: r.link || '',
      createdAt: r.created_at ? new Date(r.created_at).toISOString() : undefined,
    };
  }

  async findAll(params: NotificationQueryParams | string = ''): Promise<NotificationItem[]> {
    let ids: string[] = [];
    let role = '';

    if (typeof params === 'string') {
      if (params) ids = [params];
    } else if (params) {
      if (params.identifiers && params.identifiers.length > 0) {
        ids = params.identifiers.filter(Boolean);
      } else if (params.userId) {
        ids = [params.userId];
      }
      role = params.role || '';
    }

    let sql = 'SELECT * FROM `notifications` WHERE ';
    const queryParams: any[] = [];

    if (ids.includes('admin') || role === 'admin') {
      sql += "(`user_id` = 'admin' OR `target_role` = 'admin' OR `user_id` = 'all-admins' OR `user_id` = 'all')";
    } else if (role === 'vendor' || (role !== 'customer' && ids.some((id) => id.startsWith('ven-')))) {
      if (ids.length > 0) {
        const placeholders = ids.map(() => '?').join(',');
        sql += `(\`user_id\` IN (${placeholders}) OR (\`target_role\` = 'vendor' AND \`user_id\` = 'all-vendors') OR \`user_id\` = 'all')`;
        queryParams.push(...ids);
      } else {
        sql += `((\`target_role\` = 'vendor' AND \`user_id\` = 'all-vendors') OR \`user_id\` = 'all')`;
      }
    } else {
      if (ids.length > 0) {
        const placeholders = ids.map(() => '?').join(',');
        sql += `((\`user_id\` IN (${placeholders}) OR \`user_id\` = 'all' OR (\`target_role\` = 'customer' AND \`user_id\` = 'all') OR \`target_role\` = 'all') AND (\`target_role\` IS NULL OR (\`target_role\` != 'admin' AND \`target_role\` != 'vendor')) AND \`user_id\` != 'admin' AND \`user_id\` != 'all-vendors')`;
        queryParams.push(...ids);
      } else {
        sql += `((\`user_id\` = 'all' OR \`target_role\` = 'all') AND (\`target_role\` IS NULL OR (\`target_role\` != 'admin' AND \`target_role\` != 'vendor')) AND \`user_id\` != 'admin' AND \`user_id\` != 'all-vendors')`;
      }
    }

    sql += ' ORDER BY `created_at` DESC LIMIT 100';

    const rows = await this.db.query(sql, queryParams);
    return rows.map((r) => this.mapRow(r));
  }

  async markAsRead(id: string): Promise<NotificationItem | undefined> {
    await this.db.query('UPDATE `notifications` SET `is_read` = 1 WHERE `id` = ?', [id]);
    const rows = await this.db.query('SELECT * FROM `notifications` WHERE `id` = ? LIMIT 1', [id]);
    if (rows.length === 0) return undefined;
    return this.mapRow(rows[0]);
  }

  async markAllAsRead(params: NotificationQueryParams | string = ''): Promise<void> {
    let ids: string[] = [];
    let role = '';

    if (typeof params === 'string') {
      if (params) ids = [params];
    } else if (params) {
      if (params.identifiers && params.identifiers.length > 0) {
        ids = params.identifiers.filter(Boolean);
      } else if (params.userId) {
        ids = [params.userId];
      }
      role = params.role || '';
    }

    if (ids.length === 0 && !role) return;

    let sql = 'UPDATE `notifications` SET `is_read` = 1 WHERE ';
    const queryParams: any[] = [];

    if (ids.includes('admin') || role === 'admin') {
      sql += "(`user_id` = 'admin' OR `target_role` = 'admin' OR `user_id` = 'all-admins')";
    } else if (role === 'vendor' || (role !== 'customer' && ids.some((id) => id.startsWith('ven-')))) {
      if (ids.length > 0) {
        const placeholders = ids.map(() => '?').join(',');
        sql += `(\`user_id\` IN (${placeholders}) OR (\`target_role\` = 'vendor' AND \`user_id\` = 'all-vendors'))`;
        queryParams.push(...ids);
      } else {
        sql += `(\`target_role\` = 'vendor' AND \`user_id\` = 'all-vendors')`;
      }
    } else {
      if (ids.length > 0) {
        const placeholders = ids.map(() => '?').join(',');
        sql += `(\`user_id\` IN (${placeholders}))`;
        queryParams.push(...ids);
      } else {
        return;
      }
    }

    await this.db.query(sql, queryParams);
  }

  async getUnreadCount(params: NotificationQueryParams | string = ''): Promise<number> {
    let ids: string[] = [];
    let role = '';

    if (typeof params === 'string') {
      if (params) ids = [params];
    } else if (params) {
      if (params.identifiers && params.identifiers.length > 0) {
        ids = params.identifiers.filter(Boolean);
      } else if (params.userId) {
        ids = [params.userId];
      }
      role = params.role || '';
    }

    let sql = 'SELECT COUNT(*) as count FROM `notifications` WHERE `is_read` = 0 AND ';
    const queryParams: any[] = [];

    if (ids.includes('admin') || role === 'admin') {
      sql += "(`user_id` = 'admin' OR `target_role` = 'admin' OR `user_id` = 'all-admins' OR `user_id` = 'all')";
    } else if (role === 'vendor' || (role !== 'customer' && ids.some((id) => id.startsWith('ven-')))) {
      if (ids.length > 0) {
        const placeholders = ids.map(() => '?').join(',');
        sql += `(\`user_id\` IN (${placeholders}) OR (\`target_role\` = 'vendor' AND \`user_id\` = 'all-vendors') OR \`user_id\` = 'all')`;
        queryParams.push(...ids);
      } else {
        sql += `((\`target_role\` = 'vendor' AND \`user_id\` = 'all-vendors') OR \`user_id\` = 'all')`;
      }
    } else {
      if (ids.length > 0) {
        const placeholders = ids.map(() => '?').join(',');
        sql += `((\`user_id\` IN (${placeholders}) OR \`user_id\` = 'all' OR (\`target_role\` = 'customer' AND \`user_id\` = 'all') OR \`target_role\` = 'all') AND (\`target_role\` IS NULL OR (\`target_role\` != 'admin' AND \`target_role\` != 'vendor')) AND \`user_id\` != 'admin' AND \`user_id\` != 'all-vendors')`;
        queryParams.push(...ids);
      } else {
        sql += `((\`user_id\` = 'all' OR \`target_role\` = 'all') AND (\`target_role\` IS NULL OR (\`target_role\` != 'admin' AND \`target_role\` != 'vendor')) AND \`user_id\` != 'admin' AND \`user_id\` != 'all-vendors')`;
      }
    }

    const rows: any = await this.db.query(sql, queryParams);
    return rows[0]?.count ? Number(rows[0].count) : 0;
  }

  async findAllAdmin(): Promise<NotificationItem[]> {
    const rows = await this.db.query(
      "SELECT * FROM `notifications` WHERE `user_id` = 'admin' OR `target_role` = 'admin' OR `user_id` = 'all' ORDER BY `created_at` DESC LIMIT 100"
    );
    return rows.map((r) => this.mapRow(r));
  }

  async createNotification(data: any): Promise<NotificationItem> {
    const id = data.id || `notif-${Date.now()}`;
    const timestamp = data.timestamp || 'Just now';
    const userId = data.userId || data.user_id || 'all';

    let targetRole = data.targetRole || data.target_role;
    if (!targetRole) {
      if (userId === 'admin' || userId === 'all-admins') {
        targetRole = 'admin';
      } else if (userId === 'all-vendors' || (typeof userId === 'string' && (userId.startsWith('ven-') || userId.includes('@')))) {
        targetRole = 'vendor';
      } else if (typeof userId === 'string' && userId.startsWith('cust-')) {
        targetRole = 'customer';
      } else {
        targetRole = 'all';
      }
    }

    await this.db.query(
      `INSERT INTO \`notifications\` (\`id\`, \`user_id\`, \`target_role\`, \`title\`, \`message\`, \`type\`, \`timestamp\`, \`is_read\`, \`link\`)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        userId,
        targetRole,
        data.title || 'Platform Notification',
        data.message || '',
        data.type || 'info',
        timestamp,
        0,
        data.link || '',
      ]
    );
    const rows = await this.db.query('SELECT * FROM `notifications` WHERE `id` = ? LIMIT 1', [id]);
    return this.mapRow(rows[0]);
  }

  async deleteNotification(id: string): Promise<boolean> {
    const res: any = await this.db.query('DELETE FROM `notifications` WHERE `id` = ?', [id]);
    return res?.affectedRows > 0;
  }
}
