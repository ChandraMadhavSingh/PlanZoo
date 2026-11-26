import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { ChatThread, ChatMessage } from '../types';

@Injectable()
export class ChatService {
  constructor(private readonly db: DatabaseService) {}

  private mapThread(r: any): ChatThread {
    const customerAvatar =
      r.live_customer_avatar !== undefined && r.live_customer_avatar !== null
        ? r.live_customer_avatar
        : (r.customer_avatar || '');

    return {
      id: r.id,
      vendorId: r.vendor_id,
      vendorName: r.vendor_name,
      vendorLogo: r.vendor_logo,
      vendorCategory: r.vendor_category,
      customerId: r.customer_id || '',
      customerName: r.customer_name || 'Customer',
      customerPhone: r.customer_phone || '',
      customerEmail: r.customer_email || '',
      customerAvatar,
      verified: Boolean(r.verified),
      lastMessage: r.last_message,
      lastMessageTime: r.last_message_time,
      unreadCount: r.unread_count || 0,
      vendorUnreadCount: r.vendor_unread_count || 0,
      customerUnreadCount: r.customer_unread_count || 0,
      online: Boolean(r.online),
    };
  }

  private mapMessage(r: any): ChatMessage {
    const parseJson = (val: any, fallback: any) => {
      if (!val) return fallback;
      if (typeof val === 'string') {
        try {
          return JSON.parse(val);
        } catch {
          return fallback;
        }
      }
      return val;
    };

    return {
      id: r.id,
      threadId: r.thread_id,
      sender: r.sender,
      senderName: r.sender_name,
      text: r.text,
      timestamp: r.timestamp,
      attachments: parseJson(r.attachments, undefined),
      packageCard: parseJson(r.package_card, undefined),
      paymentCard: parseJson(r.payment_card, undefined),
    };
  }

  async getThreadRow(threadId: string): Promise<any | null> {
    const rows = await this.db.query('SELECT * FROM `chat_threads` WHERE `id` = ? LIMIT 1', [threadId]);
    return rows && rows.length > 0 ? rows[0] : null;
  }

  async getThreads(filter?: { vendorId?: string; customerId?: string; customerEmail?: string }): Promise<ChatThread[]> {
    let sql = `
      SELECT t.*, u.avatar AS live_customer_avatar
      FROM \`chat_threads\` t
      LEFT JOIN \`users\` u ON (t.customer_id = u.id OR (t.customer_id IS NULL AND (t.customer_email = u.email OR t.customer_name = u.name)))
    `;
    const params: any[] = [];
    const clauses: string[] = [];

    if (filter?.vendorId) {
      const ids = filter.vendorId.split(',').map((id) => id.trim()).filter(Boolean);
      if (ids.length > 0) {
        clauses.push(`t.\`vendor_id\` IN (${ids.map(() => '?').join(',')})`);
        params.push(...ids);
      }
    }

    if (filter?.customerId && filter?.customerEmail) {
      clauses.push('(t.`customer_id` = ? OR t.`customer_email` = ? OR LOWER(t.`customer_email`) = LOWER(?))');
      params.push(filter.customerId, filter.customerId, filter.customerEmail);
    } else if (filter?.customerId) {
      clauses.push('(t.`customer_id` = ? OR t.`customer_email` = ?)');
      params.push(filter.customerId, filter.customerId);
    } else if (filter?.customerEmail) {
      clauses.push('LOWER(t.`customer_email`) = LOWER(?)');
      params.push(filter.customerEmail);
    }

    if (clauses.length > 0) {
      sql += ' WHERE ' + clauses.join(' AND ');
    }

    sql += ' ORDER BY t.`created_at` DESC';

    const rows = await this.db.query(sql, params);
    return rows.map((r) => this.mapThread(r));
  }

  async getVendorThreads(vendorIds: string[]): Promise<ChatThread[]> {
    if (!vendorIds || vendorIds.length === 0) return [];
    const placeholders = vendorIds.map(() => '?').join(',');
    const rows = await this.db.query(
      `SELECT t.*, u.avatar AS live_customer_avatar
       FROM \`chat_threads\` t
       LEFT JOIN \`users\` u ON (t.customer_id = u.id OR (t.customer_id IS NULL AND (t.customer_email = u.email OR t.customer_name = u.name)))
       WHERE t.\`vendor_id\` IN (${placeholders})
       ORDER BY t.\`created_at\` DESC`,
      vendorIds
    );
    return rows.map((r) => this.mapThread(r));
  }

  async getMessages(threadId: string): Promise<ChatMessage[]> {
    const rows = await this.db.query(
      'SELECT * FROM `chat_messages` WHERE `thread_id` = ? ORDER BY `created_at` ASC',
      [threadId]
    );
    return rows.map((r) => this.mapMessage(r));
  }

  async sendMessage(
    threadId: string,
    text: string,
    sender: 'customer' | 'vendor' | 'system' = 'customer',
    extras?: {
      senderName?: string;
      attachments?: any[];
      packageCard?: any;
      paymentCard?: any;
    }
  ): Promise<ChatMessage> {
    const id = `msg-${Date.now()}`;
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const timestamp = timeStr;

    // Determine sender name
    let sName = extras?.senderName;
    if (!sName) {
      if (sender === 'customer') {
        const tRows = await this.db.query('SELECT `customer_name` FROM `chat_threads` WHERE `id` = ? LIMIT 1', [threadId]);
        sName = tRows[0]?.customer_name || 'Customer';
      } else if (sender === 'vendor') {
        const tRows = await this.db.query('SELECT `vendor_name` FROM `chat_threads` WHERE `id` = ? LIMIT 1', [threadId]);
        sName = tRows[0]?.vendor_name || 'Vendor Representative';
      } else {
        sName = 'PlanZoo Concierge';
      }
    }

    await this.db.query(
      `INSERT INTO \`chat_messages\`
      (\`id\`, \`thread_id\`, \`sender\`, \`sender_name\`, \`text\`, \`timestamp\`, \`attachments\`, \`package_card\`, \`payment_card\`)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        threadId,
        sender,
        sName,
        text,
        timestamp,
        JSON.stringify(extras?.attachments || null),
        JSON.stringify(extras?.packageCard || null),
        JSON.stringify(extras?.paymentCard || null),
      ]
    );

    // Update thread lastMessage & unread count
    if (sender === 'customer') {
      const updateNameClause = sName && sName !== 'Customer' ? ', `customer_name` = ?' : '';
      const params = sName && sName !== 'Customer'
        ? [text || 'New message', timestamp, sName, threadId]
        : [text || 'New message', timestamp, threadId];

      await this.db.query(
        `UPDATE \`chat_threads\` SET \`last_message\` = ?, \`last_message_time\` = ?${updateNameClause}, \`vendor_unread_count\` = \`vendor_unread_count\` + 1 WHERE \`id\` = ?`,
        params
      );
    } else if (sender === 'vendor') {
      await this.db.query(
        'UPDATE `chat_threads` SET `last_message` = ?, `last_message_time` = ?, `customer_unread_count` = `customer_unread_count` + 1, `unread_count` = `unread_count` + 1 WHERE `id` = ?',
        [text || 'New message', timestamp, threadId]
      );
    } else {
      await this.db.query(
        'UPDATE `chat_threads` SET `last_message` = ?, `last_message_time` = ? WHERE `id` = ?',
        [text || 'New message', timestamp, threadId]
      );
    }

    return {
      id,
      threadId,
      sender,
      senderName: sName,
      text,
      timestamp,
      attachments: extras?.attachments,
      packageCard: extras?.packageCard,
      paymentCard: extras?.paymentCard,
    };
  }

  async markAsRead(threadId: string, reader: 'vendor' | 'customer' = 'vendor'): Promise<void> {
    if (reader === 'vendor') {
      await this.db.query('UPDATE `chat_threads` SET `vendor_unread_count` = 0 WHERE `id` = ?', [threadId]);
    } else {
      await this.db.query('UPDATE `chat_threads` SET `customer_unread_count` = 0, `unread_count` = 0 WHERE `id` = ?', [threadId]);
    }
  }

  async getOrCreateThreadByVendor(
    vendorId: string,
    customerData?: {
      customerId?: string;
      customerName?: string;
      customerPhone?: string;
      customerEmail?: string;
      customerAvatar?: string;
    }
  ): Promise<ChatThread> {
    const custId = customerData?.customerId ? customerData.customerId.trim() : null;
    const custName = customerData?.customerName ? customerData.customerName.trim() : 'Customer';
    const custPhone = customerData?.customerPhone ? customerData.customerPhone.trim() : '';
    const custEmail = customerData?.customerEmail ? customerData.customerEmail.trim() : '';
    const custAvatar = customerData?.customerAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80';

    // 1. If customerId is provided, check for existing thread between this customer and vendor
    if (custId) {
      const existing = await this.db.query(
        'SELECT * FROM `chat_threads` WHERE `vendor_id` = ? AND (`customer_id` = ? OR `customer_name` = ?) LIMIT 1',
        [vendorId, custId, custName]
      );
      if (existing.length > 0) {
        // Update customer details if they changed
        const updateAvatarClause = custAvatar ? ', `customer_avatar` = ?' : '';
        const params = custAvatar
          ? [custId, custName, custPhone, custEmail, custAvatar, existing[0].id]
          : [custId, custName, custPhone, custEmail, existing[0].id];
        await this.db.query(
          `UPDATE \`chat_threads\` SET \`customer_id\` = ?, \`customer_name\` = ?, \`customer_phone\` = ?, \`customer_email\` = ?${updateAvatarClause} WHERE \`id\` = ?`,
          params
        );
        const refreshed = await this.db.query(
          `SELECT t.*, u.avatar AS live_customer_avatar
           FROM \`chat_threads\` t
           LEFT JOIN \`users\` u ON (t.customer_id = u.id OR (t.customer_id IS NULL AND (t.customer_email = u.email OR t.customer_name = u.name)))
           WHERE t.\`id\` = ? LIMIT 1`,
          [existing[0].id]
        );
        return this.mapThread(refreshed[0]);
      }
    }

    // 2. Check if a thread with this customer name already exists for this vendor
    const existingByName = await this.db.query(
      'SELECT * FROM `chat_threads` WHERE `vendor_id` = ? AND `customer_name` = ? LIMIT 1',
      [vendorId, custName]
    );
    if (existingByName.length > 0) {
      if (custId || custAvatar) {
        await this.db.query(
          'UPDATE `chat_threads` SET `customer_id` = COALESCE(?, `customer_id`), `customer_avatar` = COALESCE(?, `customer_avatar`) WHERE `id` = ?',
          [custId, custAvatar, existingByName[0].id]
        );
      }
      const refreshed = await this.db.query(
        `SELECT t.*, u.avatar AS live_customer_avatar
         FROM \`chat_threads\` t
         LEFT JOIN \`users\` u ON (t.customer_id = u.id OR (t.customer_id IS NULL AND (t.customer_email = u.email OR t.customer_name = u.name)))
         WHERE t.\`id\` = ? LIMIT 1`,
        [existingByName[0].id]
      );
      return this.mapThread(refreshed[0] || existingByName[0]);
    }

    // 3. Create brand new thread
    const vendorRows = await this.db.query('SELECT * FROM `vendors` WHERE `id` = ? LIMIT 1', [vendorId]);
    const vendor = vendorRows[0];

    const id = `th-${Date.now()}`;
    const vendorName = vendor ? vendor.name : 'Event Specialist';
    const vendorLogo = vendor ? (vendor.cover_image || vendor.logo || '') : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&q=80';
    const vendorCategory = vendor ? vendor.category : 'General';

    await this.db.query(
      `INSERT INTO \`chat_threads\` (
        \`id\`, \`vendor_id\`, \`vendor_name\`, \`vendor_logo\`, \`vendor_category\`,
        \`customer_id\`, \`customer_name\`, \`customer_phone\`, \`customer_email\`, \`customer_avatar\`,
        \`verified\`, \`last_message\`, \`last_message_time\`, \`unread_count\`, \`vendor_unread_count\`, \`customer_unread_count\`, \`online\`
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, "Conversation started", "Just now", 0, 1, 0, 1)`,
      [
        id,
        vendorId,
        vendorName,
        vendorLogo,
        vendorCategory,
        custId,
        custName,
        custPhone,
        custEmail,
        custAvatar,
      ]
    );

    // Initial greeting message
    await this.db.query(
      'INSERT INTO `chat_messages` (`id`, `thread_id`, `sender`, `sender_name`, `text`, `timestamp`) VALUES (?, ?, "system", "PlanZoo Concierge", ?, "Just now")',
      [
        `msg-${Date.now()}`,
        id,
        `Welcome ${custName}! You are connected directly with ${vendorName} on PlanZoo. Ask questions about packages, pricing, dates, and event customizations.`,
      ]
    );

    const created = await this.db.query(
      `SELECT t.*, u.avatar AS live_customer_avatar
       FROM \`chat_threads\` t
       LEFT JOIN \`users\` u ON (t.customer_id = u.id OR (t.customer_id IS NULL AND (t.customer_email = u.email OR t.customer_name = u.name)))
       WHERE t.\`id\` = ? LIMIT 1`,
      [id]
    );
    return this.mapThread(created[0]);
  }
}
