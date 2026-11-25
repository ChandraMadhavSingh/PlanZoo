import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { Booking } from '../types';

@Injectable()
export class BookingsService {
  constructor(private readonly db: DatabaseService) {}

  private mapRow(r: any): Booking {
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
      bookingCode: r.booking_code,
      customerId: r.customer_id,
      customerName: r.customer_name,
      customerEmail: r.customer_email || '',
      customerPhone: r.customer_phone || '',
      vendorId: r.vendor_id,
      vendorName: r.vendor_name,
      vendorImage: r.vendor_image || '',
      vendorCategory: r.vendor_category || '',
      serviceTitle: r.service_title || 'Service Booking',
      packageSelected: parseJson(r.package_selected, null),
      eventDate: r.event_date || '',
      timeSlot: r.time_slot || 'Full Day',
      location: r.location || '',
      guestCount: Number(r.guest_count) || 100,
      specialRequirements: r.special_requirements || '',
      addOns: Array.isArray(parseJson(r.add_ons, [])) ? parseJson(r.add_ons, []) : [],
      basePrice: Number(r.base_price) || 0,
      addOnTotal: Number(r.add_on_total) || 0,
      tax: Number(r.tax) || 0,
      discount: Number(r.discount) || 0,
      totalAmount: Number(r.total_amount) || 0,
      advancePaid: Number(r.advance_paid) || 0,
      remainingDue: Number(r.remaining_due) || 0,
      paymentStatus: r.payment_status || 'pending',
      bookingStatus: r.booking_status || 'confirmed',
      createdAt: r.created_at,
      eventId: r.event_id || '',
      eventName: r.event_name || '',
      invoiceNumber: r.invoice_number || '',
    };
  }

  async findAll(customerId?: string, status?: string, vendorId?: string): Promise<Booking[]> {
    try {
      let sql = 'SELECT * FROM `bookings` WHERE 1=1';
      const params: any[] = [];

      if (customerId && customerId !== 'all') {
        sql += ' AND `customer_id` = ?';
        params.push(customerId);
      }
      if (vendorId && vendorId !== 'all') {
        sql += ' AND `vendor_id` = ?';
        params.push(vendorId);
      }
      if (status && status !== 'all') {
        sql += ' AND `booking_status` = ?';
        params.push(status);
      }
      sql += ' ORDER BY `created_at` DESC';

      const rows = await this.db.query(sql, params);
      return rows.map((r) => this.mapRow(r));
    } catch {
      return [];
    }
  }

  async findById(id: string): Promise<Booking | undefined> {
    const rows = await this.db.query('SELECT * FROM `bookings` WHERE `id` = ? OR `booking_code` = ? LIMIT 1', [id, id]);
    if (rows.length === 0) return undefined;
    return this.mapRow(rows[0]);
  }

  async create(data: Partial<Booking>): Promise<Booking> {
    const randomCode = Math.floor(1000 + Math.random() * 9000);
    const id = `bkg-${Date.now()}`;
    const bookingCode = `PLZ-2026-${randomCode}`;
    const invoiceNumber = `INV-PLZ-${randomCode}`;

    const advancePaid = data.advancePaid || 0;
    const totalAmount = data.totalAmount || 0;
    const remainingDue = Math.max(0, totalAmount - advancePaid);
    const paymentStatus = advancePaid > 0 ? 'advance_paid' : 'pending';
    const bookingStatus = advancePaid > 0 ? 'confirmed' : 'payment_pending';

    await this.db.query(
      `INSERT INTO \`bookings\`
      (\`id\`, \`booking_code\`, \`customer_id\`, \`customer_name\`, \`customer_email\`, \`customer_phone\`, \`vendor_id\`, \`vendor_name\`, \`vendor_image\`, \`vendor_category\`, \`service_title\`, \`package_selected\`, \`event_date\`, \`time_slot\`, \`location\`, \`guest_count\`, \`special_requirements\`, \`add_ons\`, \`base_price\`, \`add_on_total\`, \`tax\`, \`discount\`, \`total_amount\`, \`advance_paid\`, \`remaining_due\`, \`payment_status\`, \`booking_status\`, \`event_id\`, \`event_name\`, \`invoice_number\`)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        bookingCode,
        data.customerId || '',
        data.customerName || 'Customer',
        data.customerEmail || '',
        data.customerPhone || '',
        data.vendorId || '',
        data.vendorName || '',
        data.vendorImage || '',
        data.vendorCategory || '',
        data.serviceTitle || 'Standard Package',
        JSON.stringify(data.packageSelected || null),
        data.eventDate || '',
        data.timeSlot || 'Full Day',
        data.location || 'Mumbai',
        data.guestCount || 100,
        data.specialRequirements || '',
        JSON.stringify(data.addOns || []),
        data.basePrice || 0,
        data.addOnTotal || 0,
        data.tax || 0,
        data.discount || 0,
        totalAmount,
        advancePaid,
        remainingDue,
        paymentStatus,
        bookingStatus,
        data.eventId || null,
        data.eventName || null,
        invoiceNumber,
      ]
    );

    // Also record payment transaction in database if advance was paid
    if (advancePaid > 0) {
      const txnId = `TXN-${Math.floor(1000000 + Math.random() * 9000000)}`;
      await this.db.query(
        'INSERT INTO `payment_transactions` (`id`, `transaction_id`, `booking_id`, `booking_code`, `vendor_name`, `amount`, `method`, `status`, `type`, `receipt_number`) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [`pay-${Date.now()}`, txnId, id, bookingCode, data.vendorName || 'Vendor', advancePaid, 'upi', 'completed', 'advance', `RCP-${randomCode}-01`]
      );
    }

    return (await this.findById(id))!;
  }

  async updateStatus(id: string, status: Booking['bookingStatus']): Promise<Booking | undefined> {
    await this.db.query('UPDATE `bookings` SET `booking_status` = ? WHERE `id` = ?', [status, id]);
    return await this.findById(id);
  }

  async payAdvance(id: string, amount: number): Promise<Booking | undefined> {
    const booking = await this.findById(id);
    if (!booking) return undefined;

    const newAdvance = booking.advancePaid + amount;
    const newRemaining = Math.max(0, booking.totalAmount - newAdvance);
    const newPaymentStatus = newRemaining === 0 ? 'fully_paid' : 'advance_paid';

    await this.db.query(
      'UPDATE `bookings` SET `advance_paid` = ?, `remaining_due` = ?, `payment_status` = ?, `booking_status` = "confirmed" WHERE `id` = ?',
      [newAdvance, newRemaining, newPaymentStatus, id]
    );

    // Record transaction in MySQL
    const randomTxn = Math.floor(1000000 + Math.random() * 9000000);
    await this.db.query(
      'INSERT INTO `payment_transactions` (`id`, `transaction_id`, `booking_id`, `booking_code`, `vendor_name`, `amount`, `method`, `status`, `type`, `receipt_number`) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [`pay-${Date.now()}`, `TXN-${randomTxn}`, booking.id, booking.bookingCode, booking.vendorName, amount, 'upi', 'completed', 'advance', `RCP-${randomTxn.toString().slice(0, 4)}-01`]
    );

    return await this.findById(id);
  }

  async update(id: string, data: Partial<Booking>): Promise<Booking | undefined> {
    const existing = await this.findById(id);
    if (!existing) return undefined;

    const totalAmount = data.totalAmount !== undefined ? Number(data.totalAmount) : existing.totalAmount;
    const advancePaid = data.advancePaid !== undefined ? Number(data.advancePaid) : existing.advancePaid;
    const remainingDue = data.remainingDue !== undefined ? Number(data.remainingDue) : Math.max(0, totalAmount - advancePaid);

    await this.db.query(
      `UPDATE \`bookings\` SET
        \`customer_name\` = COALESCE(?, \`customer_name\`),
        \`customer_email\` = COALESCE(?, \`customer_email\`),
        \`customer_phone\` = COALESCE(?, \`customer_phone\`),
        \`vendor_name\` = COALESCE(?, \`vendor_name\`),
        \`service_title\` = COALESCE(?, \`service_title\`),
        \`event_date\` = COALESCE(?, \`event_date\`),
        \`time_slot\` = COALESCE(?, \`time_slot\`),
        \`location\` = COALESCE(?, \`location\`),
        \`guest_count\` = COALESCE(?, \`guest_count\`),
        \`special_requirements\` = COALESCE(?, \`special_requirements\`),
        \`total_amount\` = ?,
        \`advance_paid\` = ?,
        \`remaining_due\` = ?,
        \`payment_status\` = COALESCE(?, \`payment_status\`),
        \`booking_status\` = COALESCE(?, \`booking_status\`)
      WHERE \`id\` = ?`,
      [
        data.customerName || null,
        data.customerEmail || null,
        data.customerPhone || null,
        data.vendorName || null,
        data.serviceTitle || null,
        data.eventDate || null,
        data.timeSlot || null,
        data.location || null,
        data.guestCount !== undefined ? Number(data.guestCount) : null,
        data.specialRequirements !== undefined ? data.specialRequirements : null,
        totalAmount,
        advancePaid,
        remainingDue,
        data.paymentStatus || null,
        data.bookingStatus || null,
        id,
      ]
    );
    return await this.findById(id);
  }

  async delete(id: string): Promise<boolean> {
    await this.db.query('DELETE FROM `payment_transactions` WHERE `booking_id` = ?', [id]);
    const res: any = await this.db.query('DELETE FROM `bookings` WHERE `id` = ?', [id]);
    return res?.affectedRows > 0;
  }
}
