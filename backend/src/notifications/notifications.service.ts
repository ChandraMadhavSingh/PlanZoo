import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { NotificationItem } from '../types';
import { generateId } from '../common/id.util';

export interface NotificationQueryParams {
  userId?: string;
  identifiers?: string[];
  role?: string;
  readerKey?: string;
}

const BROADCAST_USER_IDS = new Set([
  'all',
  'all-customers',
  'all_customers',
  'all-vendors',
  'all_vendors',
  'all-admins',
  'all_admins',
]);
const BROADCAST_SQL_LIST = "('all', 'all-customers', 'all_customers', 'all-vendors', 'all_vendors', 'all-admins', 'all_admins')";

@Injectable()
export class NotificationsService {
  constructor(private readonly db: DatabaseService) {}

  private isBroadcast(userId?: string | null): boolean {
    return BROADCAST_USER_IDS.has(String(userId || '').trim().toLowerCase());
  }

  private mapRow(r: any): NotificationItem {
    const isRead = this.isBroadcast(r.user_id) && r.reader_has_read !== undefined
      ? Boolean(r.reader_has_read)
      : Boolean(r.is_read);
    return {
      id: r.id,
      userId: r.user_id,
      targetRole: r.target_role || 'all',
      title: r.title,
      message: r.message,
      type: r.type,
      timestamp: r.timestamp || 'Just now',
      read: isRead,
      link: r.link || '',
      createdAt: r.created_at ? new Date(r.created_at).toISOString() : undefined,
    };
  }

  private parseScope(params: NotificationQueryParams | string = ''): { ids: string[]; role: string } {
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
      role = (params.role || '').toLowerCase().trim();
    }

    return { ids, role };
  }

  private normalizeBroadcastUserId(userId: string): string {
    if (userId === 'all_vendors') return 'all-vendors';
    if (userId === 'all_customers') return 'all-customers';
    if (userId === 'all_admins') return 'all-admins';
    return userId;
  }

  private buildScopeWhereClause(params: NotificationQueryParams | string = ''): { clause: string; values: any[] } {
    const { ids, role } = this.parseScope(params);
    const values: any[] = [];

    if (ids.includes('admin') || role === 'admin') {
      return {
        clause: "(`user_id` = 'admin' OR `target_role` = 'admin' OR `user_id` = 'all-admins' OR `user_id` = 'all')",
        values,
      };
    }

    if (role === 'vendor' || (role !== 'customer' && ids.some((id) => id.startsWith('ven-')))) {
      const globalBroadcast =
        "((`user_id` = 'all' OR `target_role` = 'all') AND (`target_role` IS NULL OR `target_role` NOT IN ('admin', 'customer')) AND `user_id` NOT IN ('admin', 'all-admins', 'all-customers', 'all_customers'))";
      const vendorBroadcast =
        "((`target_role` = 'vendor' AND `user_id` IN ('all-vendors', 'all_vendors', 'all')) OR `user_id` IN ('all-vendors', 'all_vendors'))";

      if (ids.length > 0) {
        const placeholders = ids.map(() => '?').join(',');
        values.push(...ids);
        const directUser = `(\`user_id\` IN (${placeholders}) AND (\`target_role\` IS NULL OR \`target_role\` NOT IN ('admin', 'customer')))`;
        return { clause: `(${directUser} OR ${vendorBroadcast} OR ${globalBroadcast})`, values };
      }
      return { clause: `(${vendorBroadcast} OR ${globalBroadcast})`, values };
    }

    // Customer portal (logged-in or guest)
    const globalBroadcast =
      "((`user_id` = 'all' OR `target_role` = 'all') AND (`target_role` IS NULL OR `target_role` NOT IN ('admin', 'vendor')) AND `user_id` NOT IN ('admin', 'all-admins', 'all-vendors', 'all_vendors'))";
    const customerBroadcast =
      "((`target_role` = 'customer' AND `user_id` IN ('all-customers', 'all_customers', 'all')) OR `user_id` IN ('all-customers', 'all_customers'))";

    if (ids.length > 0) {
      const placeholders = ids.map(() => '?').join(',');
      values.push(...ids);
      const directUser = `(\`user_id\` IN (${placeholders}) AND (\`target_role\` IS NULL OR \`target_role\` NOT IN ('admin', 'vendor')))`;
      return { clause: `(${directUser} OR ${customerBroadcast} OR ${globalBroadcast})`, values };
    }
    return { clause: `(${customerBroadcast} OR ${globalBroadcast})`, values };
  }

  async findAll(params: NotificationQueryParams | string = ''): Promise<NotificationItem[]> {
    const { clause, values } = this.buildScopeWhereClause(params);
    const readerKey = typeof params === 'object' ? params?.readerKey?.trim() : '';
    if (readerKey) {
      const sql = `
        SELECT n.*, IF(nr.notification_id IS NOT NULL, 1, 0) AS reader_has_read
        FROM \`notifications\` n
        LEFT JOIN \`notification_reads\` nr
          ON nr.notification_id = n.id AND nr.reader_key = ?
        WHERE ${clause}
        ORDER BY n.\`created_at\` DESC
        LIMIT 100
      `;
      const rows = await this.db.query(sql, [readerKey, ...values]);
      return rows.map((r) => this.mapRow(r));
    }
    const sql = `SELECT * FROM \`notifications\` WHERE ${clause} ORDER BY \`created_at\` DESC LIMIT 100`;
    const rows = await this.db.query(sql, values);
    return rows.map((r) => this.mapRow(r));
  }

  async findById(id: string): Promise<NotificationItem | undefined> {
    const rows = await this.db.query('SELECT * FROM `notifications` WHERE `id` = ? LIMIT 1', [id]);
    if (!rows || rows.length === 0) return undefined;
    return this.mapRow(rows[0]);
  }

  async markAsRead(id: string, readerKey?: string): Promise<NotificationItem | undefined> {
    const existing = await this.findById(id);
    if (!existing) return undefined;

    if (this.isBroadcast(existing.userId) && readerKey) {
      await this.db.query(
        'INSERT IGNORE INTO `notification_reads` (`notification_id`, `reader_key`) VALUES (?, ?)',
        [id, readerKey]
      );
      return { ...existing, read: true };
    }

    await this.db.query('UPDATE `notifications` SET `is_read` = 1 WHERE `id` = ?', [id]);
    const rows = await this.db.query('SELECT * FROM `notifications` WHERE `id` = ? LIMIT 1', [id]);
    if (rows.length === 0) return undefined;
    return this.mapRow(rows[0]);
  }

  async markAllAsRead(params: NotificationQueryParams | string = ''): Promise<void> {
    const { ids, role } = this.parseScope(params);
    if (ids.length === 0 && !role) return;

    const readerKey = typeof params === 'object' ? params?.readerKey?.trim() : '';
    const { clause, values } = this.buildScopeWhereClause(params);

    if (readerKey) {
      await this.db.query(
        `INSERT IGNORE INTO \`notification_reads\` (\`notification_id\`, \`reader_key\`)
         SELECT \`id\`, ? FROM \`notifications\`
         WHERE \`user_id\` IN ${BROADCAST_SQL_LIST} AND (${clause})`,
        [readerKey, ...values]
      );
      await this.db.query(
        `UPDATE \`notifications\` SET \`is_read\` = 1
         WHERE \`user_id\` NOT IN ${BROADCAST_SQL_LIST} AND (${clause})`,
        values
      );
      return;
    }

    const sql = `UPDATE \`notifications\` SET \`is_read\` = 1 WHERE ${clause}`;
    await this.db.query(sql, values);
  }

  async getUnreadCount(params: NotificationQueryParams | string = ''): Promise<number> {
    const { clause, values } = this.buildScopeWhereClause(params);
    const readerKey = typeof params === 'object' ? params?.readerKey?.trim() : '';
    if (readerKey) {
      const sql = `
        SELECT COUNT(*) as count
        FROM \`notifications\` n
        LEFT JOIN \`notification_reads\` nr
          ON nr.notification_id = n.id AND nr.reader_key = ?
        WHERE (
          CASE
            WHEN n.\`user_id\` IN ${BROADCAST_SQL_LIST} THEN nr.\`notification_id\` IS NULL
            ELSE n.\`is_read\` = 0
          END
        ) AND (${clause})
      `;
      const rows: any = await this.db.query(sql, [readerKey, ...values]);
      return rows[0]?.count ? Number(rows[0].count) : 0;
    }
    const sql = `SELECT COUNT(*) as count FROM \`notifications\` WHERE \`is_read\` = 0 AND ${clause}`;
    const rows: any = await this.db.query(sql, values);
    return rows[0]?.count ? Number(rows[0].count) : 0;
  }

  async findAllAdmin(): Promise<NotificationItem[]> {
    const rows = await this.db.query(
      `SELECT * FROM \`notifications\`
       WHERE \`user_id\` = 'admin'
          OR \`target_role\` = 'admin'
          OR \`user_id\` IN ('all-admins', 'all', 'all-vendors', 'all_vendors', 'all-customers', 'all_customers')
          OR \`target_role\` = 'all'
       ORDER BY \`created_at\` DESC LIMIT 100`
    );
    return rows.map((r) => this.mapRow(r));
  }

  async createNotification(data: any): Promise<NotificationItem> {
    const id = data.id || generateId('notif');
    const timestamp = data.timestamp || 'Just now';
    const rawUserId = String(data.userId || data.user_id || 'all').trim();
    const userId = this.normalizeBroadcastUserId(rawUserId);

    let targetRole = (data.targetRole || data.target_role || '').toString().trim().toLowerCase();
    if (!targetRole) {
      if (userId === 'admin' || userId === 'all-admins') {
        targetRole = 'admin';
      } else if (userId === 'all-vendors' || userId.startsWith('ven-')) {
        targetRole = 'vendor';
      } else if (userId === 'all-customers' || userId.startsWith('cust-')) {
        targetRole = 'customer';
      } else if (userId.includes('@')) {
        targetRole = 'vendor';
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
