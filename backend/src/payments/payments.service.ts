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
    return [];
  }

  async findById(_id: string): Promise<PaymentTransaction | undefined> {
    return undefined;
  }

  async processPayment(data: {
    vendorName: string;
    amount: number;
    method: 'card' | 'upi' | 'netbanking' | 'wallet';
    type?: 'subscription' | 'settlement';
  }): Promise<PaymentTransaction> {
    const randomTxn = Math.floor(1000000 + Math.random() * 9000000);
    const id = `pay-${Date.now()}`;
    const transactionId = `TXN-${randomTxn}`;
    const receiptNumber = `RCP-${randomTxn.toString().slice(0, 4)}-01`;
    const type = data.type || 'subscription';

    return {
      id,
      transactionId,
      vendorName: data.vendorName || '',
      amount: data.amount,
      method: data.method,
      status: 'completed',
      type,
      receiptNumber,
      date: new Date().toISOString(),
    };
  }

  async getSummary(userId?: string) {
    const completedTotal = 0;

    let savedCoupons: any[] = [];
    if (userId) {
      const userRows: any[] = await this.db.query(
        'SELECT `saved_coupons` FROM `users` WHERE `id` = ? OR `email` = ? LIMIT 1',
        [userId, userId]
      );
      if (userRows.length > 0 && userRows[0].saved_coupons) {
        try {
          const parsed = typeof userRows[0].saved_coupons === 'string'
            ? JSON.parse(userRows[0].saved_coupons)
            : userRows[0].saved_coupons;
          savedCoupons = Array.isArray(parsed) ? parsed : [];
        } catch {
          savedCoupons = [];
        }
      }
    }

    return {
      walletBalance: 0,
      loyaltyPoints: 0,
      completedTotal,
      transactionsCount: 0,
      savedCoupons,
    };
  }

  async validateCoupon(code: string, amount: number, userId?: string) {
    if (!userId) {
      return { valid: false, message: 'Please sign in to validate a coupon code' };
    }
    const userRows: any[] = await this.db.query(
      'SELECT `saved_coupons` FROM `users` WHERE `id` = ? OR `email` = ? LIMIT 1',
      [userId, userId]
    );

    const coupons: any[] = [];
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
        message: `Minimum booking of ₹${coupon.minBooking.toLocaleString()} required for this coupon`,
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
    const type = data.type || 'subscription';
    const status = data.status || 'completed';

    return {
      id,
      transactionId,
      vendorName: data.vendorName || '',
      amount: Number(data.amount) || 0,
      method: data.method || 'upi',
      status,
      type,
      receiptNumber,
      date: new Date().toISOString(),
    };
  }

  async updatePayment(id: string, data: any): Promise<PaymentTransaction | undefined> {
    return {
      id,
      transactionId: data.transactionId || id,
      vendorName: data.vendorName || '',
      amount: Number(data.amount) || 0,
      method: data.method || 'upi',
      status: data.status || 'completed',
      type: data.type || 'subscription',
      receiptNumber: data.receiptNumber || '',
      date: new Date().toISOString(),
    };
  }

  async deletePayment(_id: string): Promise<boolean> {
    return true;
  }
}
