import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { VendorQueryItem } from '../types';

@Injectable()
export class VendorQueriesService {
  constructor(private readonly db: DatabaseService) {}

  private mapRow(r: any): VendorQueryItem {
    return {
      id: r.id,
      ticketCode: r.ticket_code,
      vendorUserId: r.vendor_user_id || undefined,
      vendorName: r.vendor_name || 'Vendor Partner',
      vendorEmail: r.vendor_email || undefined,
      vendorPhone: r.vendor_phone || undefined,
      serviceName: r.service_name || undefined,
      category: r.category || 'General Query',
      subject: r.subject || undefined,
      queryText: r.query_text,
      status: r.status || 'open',
      adminReply: r.admin_reply || undefined,
      repliedAt: r.replied_at ? new Date(r.replied_at).toISOString() : undefined,
      createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
      updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : undefined,
    };
  }

  async findAll(params?: {
    vendorUserId?: string;
    vendorEmail?: string;
    status?: string;
  }): Promise<VendorQueryItem[]> {
    const conditions: string[] = [];
    const queryParams: any[] = [];

    const userId = params?.vendorUserId?.trim();
    const email = params?.vendorEmail?.trim();

    if (userId && email) {
      conditions.push('(`vendor_user_id` = ? OR LOWER(`vendor_email`) = LOWER(?))');
      queryParams.push(userId, email);
    } else if (userId) {
      conditions.push('`vendor_user_id` = ?');
      queryParams.push(userId);
    } else if (email) {
      conditions.push('LOWER(`vendor_email`) = LOWER(?)');
      queryParams.push(email);
    }

    if (params?.status && params.status !== 'all') {
      conditions.push('`status` = ?');
      queryParams.push(params.status);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = await this.db.query(
      `SELECT * FROM \`vendor_queries\` ${whereClause} ORDER BY \`created_at\` DESC LIMIT 500`,
      queryParams
    );

    return rows.map((r) => this.mapRow(r));
  }

  async create(data: any): Promise<VendorQueryItem> {
    const queryText = String(data?.queryText ?? data?.query ?? data?.message ?? '').trim();
    if (!queryText) {
      throw new BadRequestException('Please write your query before submitting.');
    }

    const now = Date.now();
    const id = `vq-${now}-${Math.floor(Math.random() * 1000)}`;
    const ticketCode = `TKT-${String(now).slice(-6)}`;
    const vendorName = String(data?.vendorName || 'Vendor Partner').trim();
    const subjectRaw = String(data?.subject || '').trim();
    const subject = subjectRaw || (queryText.length > 72 ? `${queryText.slice(0, 72)}...` : queryText);

    await this.db.query(
      `INSERT INTO \`vendor_queries\`
       (\`id\`, \`ticket_code\`, \`vendor_user_id\`, \`vendor_name\`, \`vendor_email\`, \`vendor_phone\`, \`service_name\`, \`category\`, \`subject\`, \`query_text\`, \`status\`)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        ticketCode,
        data?.vendorUserId || null,
        vendorName,
        data?.vendorEmail || null,
        data?.vendorPhone || null,
        data?.serviceName || null,
        String(data?.category || 'General Query').trim(),
        subject,
        queryText,
        'open',
      ]
    );

    // Notify admin in notifications center (non-blocking)
    try {
      const notifId = `notif-vq-${now}`;
      await this.db.query(
        `INSERT INTO \`notifications\` (\`id\`, \`user_id\`, \`target_role\`, \`title\`, \`message\`, \`type\`, \`timestamp\`, \`is_read\`, \`link\`)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          notifId,
          'admin',
          'admin',
          `New Vendor Query (${ticketCode})`,
          `${vendorName} raised a query: "${queryText.slice(0, 140)}${queryText.length > 140 ? '...' : ''}"`,
          'alert',
          'Just now',
          0,
          '/admin?tab=vendor-querry',
        ]
      );
    } catch {
      // Ignore notification error
    }

    const rows = await this.db.query('SELECT * FROM `vendor_queries` WHERE `id` = ? LIMIT 1', [id]);
    return this.mapRow(rows[0]);
  }

  async update(id: string, data: { status?: string; adminReply?: string }): Promise<VendorQueryItem> {
    const existing = await this.db.query('SELECT * FROM `vendor_queries` WHERE `id` = ? LIMIT 1', [id]);
    if (!existing || existing.length === 0) {
      throw new NotFoundException('Vendor query not found');
    }

    const updates: string[] = [];
    const params: any[] = [];

    if (data.status !== undefined) {
      updates.push('`status` = ?');
      params.push(data.status);
    }

    if (data.adminReply !== undefined) {
      updates.push('`admin_reply` = ?');
      params.push(data.adminReply);
      updates.push('`replied_at` = NOW()');
    }

    if (updates.length > 0) {
      params.push(id);
      await this.db.query(`UPDATE \`vendor_queries\` SET ${updates.join(', ')} WHERE \`id\` = ?`, params);
    }

    // Notify vendor if admin added a reply (non-blocking)
    if (data.adminReply && data.adminReply.trim()) {
      try {
        const row = existing[0];
        const targetId = row.vendor_email || row.vendor_user_id;
        if (targetId) {
          await this.db.query(
            `INSERT INTO \`notifications\` (\`id\`, \`user_id\`, \`target_role\`, \`title\`, \`message\`, \`type\`, \`timestamp\`, \`is_read\`, \`link\`)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              `notif-vqr-${Date.now()}`,
              targetId,
              'vendor',
              `Admin Replied to ${row.ticket_code}`,
              data.adminReply.trim().slice(0, 200),
              'info',
              'Just now',
              0,
              '/vendor-dashboard?tab=raise-ticket',
            ]
          );
        }
      } catch {
        // Ignore notification error
      }
    }

    const rows = await this.db.query('SELECT * FROM `vendor_queries` WHERE `id` = ? LIMIT 1', [id]);
    return this.mapRow(rows[0]);
  }

  async findById(id: string): Promise<VendorQueryItem | undefined> {
    const rows = await this.db.query('SELECT * FROM `vendor_queries` WHERE `id` = ? LIMIT 1', [id]);
    if (!rows || rows.length === 0) return undefined;
    return this.mapRow(rows[0]);
  }

  async delete(id: string): Promise<boolean> {
    const res: any = await this.db.query('DELETE FROM `vendor_queries` WHERE `id` = ?', [id]);
    return res?.affectedRows > 0;
  }
}
