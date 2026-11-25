import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { PaymentTransaction } from '../types';

@Injectable()
export class PaymentsService {
  constructor(private readonly db: DatabaseService) {}

  private mapRow(r: any): PaymentTransaction {
    return {
      id: r.id,
      transactionId: r.transaction_id,
      bookingId: r.booking_id,
      bookingCode: r.booking_code,
      vendorName: r.vendor_name,
      amount: r.amount,
      method: r.method,
      status: r.status,
      date: r.date,
      type: r.type,
      receiptNumber: r.receipt_number,
    };
  }

  async findAll(): Promise<PaymentTransaction[]> {
    try {
      const rows = await this.db.query('SELECT * FROM `payment_transactions` ORDER BY `date` DESC');
      return rows.map((r) => this.mapRow(r));
    } catch {
      return [];
    }
  }

  async findById(id: string): Promise<PaymentTransaction | undefined> {
    const rows = await this.db.query(
      'SELECT * FROM `payment_transactions` WHERE `id` = ? OR `transaction_id` = ? OR `receipt_number` = ? LIMIT 1',
      [id, id, id]
    );
    if (rows.length === 0) return undefined;
    return this.mapRow(rows[0]);
  }

  async processPayment(data: {
    bookingId?: string;
    bookingCode?: string;
    vendorName: string;
    amount: number;
    method: 'card' | 'upi' | 'netbanking' | 'wallet';
    type?: 'advance' | 'full' | 'final_settlement';
  }): Promise<PaymentTransaction> {
    const randomTxn = Math.floor(1000000 + Math.random() * 9000000);
    const id = `pay-${Date.now()}`;
    const transactionId = `TXN-${randomTxn}`;
    const receiptNumber = `RCP-${randomTxn.toString().slice(0, 4)}-01`;
    const type = data.type || 'advance';

    await this.db.query(
      'INSERT INTO `payment_transactions` (`id`, `transaction_id`, `booking_id`, `booking_code`, `vendor_name`, `amount`, `method`, `status`, `type`, `receipt_number`) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, transactionId, data.bookingId || null, data.bookingCode || null, data.vendorName, data.amount, data.method, 'completed', type, receiptNumber]
    );

    // Payment transaction created successfully
    return (await this.findById(id))!;
  }

  async getSummary(userId?: string) {
    const payments = await this.findAll();
    const completedTotal = payments
      .filter((p) => p.status === 'completed')
      .reduce((sum, p) => sum + p.amount, 0);

    let userRows: any[] = [];
    if (userId) {
      userRows = await this.db.query('SELECT `saved_coupons` FROM `users` WHERE `id` = ? OR `email` = ? LIMIT 1', [userId, userId]);
    }
    if (userRows.length === 0) {
      userRows = await this.db.query('SELECT `saved_coupons` FROM `users` WHERE `saved_coupons` IS NOT NULL LIMIT 1');
    }
    const user = userRows[0] || { saved_coupons: [] };

    let savedCoupons: any[] = [];
    try {
      savedCoupons = typeof user.saved_coupons === 'string' ? JSON.parse(user.saved_coupons) : user.saved_coupons || [];
    } catch {
      savedCoupons = [];
    }

    return {
      walletBalance: 0,
      loyaltyPoints: 0,
      completedTotal,
      transactionsCount: payments.length,
      savedCoupons,
    };
  }

  async validateCoupon(code: string, amount: number, userId?: string) {
    let userRows: any[] = [];
    if (userId) {
      userRows = await this.db.query('SELECT `saved_coupons` FROM `users` WHERE `id` = ? OR `email` = ? LIMIT 1', [userId, userId]);
    }
    if (userRows.length === 0) {
      userRows = await this.db.query('SELECT `saved_coupons` FROM `users` WHERE `saved_coupons` IS NOT NULL');
    }

    let coupons: any[] = [];
    for (const u of userRows) {
      try {
        const cList = typeof u.saved_coupons === 'string' ? JSON.parse(u.saved_coupons) : u.saved_coupons;
        if (Array.isArray(cList)) {
          coupons.push(...cList);
        }
      } catch {}
    }

    const coupon = coupons.find((c: any) => c.code && c.code.toUpperCase() === code.trim().toUpperCase());
    if (!coupon) {
      return { valid: false, message: 'Invalid or expired coupon code' };
    }
    if (amount < coupon.minBooking) {
      return {
        valid: false,
        message: `Minimum order of ₹${coupon.minBooking.toLocaleString()} required for this coupon`,
      };
    }

    let discountAmount = 0;
    if (coupon.discount) {
      discountAmount = coupon.discount;
    } else if (coupon.discountPercent) {
      discountAmount = Math.min((amount * coupon.discountPercent) / 100, coupon.maxDiscount || Infinity);
    }

    return {
      valid: true,
      code: coupon.code,
      title: coupon.title,
      discountAmount,
      finalAmount: Math.max(0, amount - discountAmount),
    };
  }

  async createPayment(data: any): Promise<PaymentTransaction> {
    const randomTxn = Math.floor(1000000 + Math.random() * 9000000);
    const id = data.id || `pay-${Date.now()}`;
    const transactionId = data.transactionId || `TXN-${randomTxn}`;
    const receiptNumber = data.receiptNumber || `RCP-${randomTxn.toString().slice(0, 4)}-01`;
    const type = data.type || 'advance';
    const status = data.status || 'completed';

    await this.db.query(
      'INSERT INTO `payment_transactions` (`id`, `transaction_id`, `booking_id`, `booking_code`, `vendor_name`, `amount`, `method`, `status`, `type`, `receipt_number`) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, transactionId, data.bookingId || '', data.bookingCode || '', data.vendorName || '', Number(data.amount) || 0, data.method || 'upi', status, type, receiptNumber]
    );

    return (await this.findById(id))!;
  }

  async updatePayment(id: string, data: any): Promise<PaymentTransaction | undefined> {
    await this.db.query(
      `UPDATE \`payment_transactions\` SET
        \`amount\` = COALESCE(?, \`amount\`),
        \`method\` = COALESCE(?, \`method\`),
        \`status\` = COALESCE(?, \`status\`),
        \`type\` = COALESCE(?, \`type\`),
        \`receipt_number\` = COALESCE(?, \`receipt_number\`),
        \`vendor_name\` = COALESCE(?, \`vendor_name\`),
        \`booking_code\` = COALESCE(?, \`booking_code\`)
      WHERE \`id\` = ? OR \`transaction_id\` = ?`,
      [
        data.amount !== undefined ? Number(data.amount) : null,
        data.method || null,
        data.status || null,
        data.type || null,
        data.receiptNumber || null,
        data.vendorName || null,
        data.bookingCode || null,
        id,
        id,
      ]
    );
    return await this.findById(id);
  }

  async deletePayment(id: string): Promise<boolean> {
    const res: any = await this.db.query('DELETE FROM `payment_transactions` WHERE `id` = ? OR `transaction_id` = ?', [id, id]);
    return res?.affectedRows > 0;
  }
}
