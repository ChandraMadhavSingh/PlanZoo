import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { Review } from '../types';

@Injectable()
export class ReviewsService {
  constructor(private readonly db: DatabaseService) {}

  private mapRow(r: any): Review {
    return {
      id: r.id,
      vendorId: r.vendor_id,
      customerName: r.customer_name,
      customerAvatar: r.customer_avatar,
      bookingId: r.booking_id,
      rating: parseFloat(r.rating),
      ratings: typeof r.ratings === 'string' ? JSON.parse(r.ratings) : r.ratings,
      comment: r.comment,
      eventType: r.event_type,
      eventDate: r.event_date,
      photos: typeof r.photos === 'string' ? JSON.parse(r.photos) : r.photos || [],
      createdAt: r.created_at,
      verifiedBooking: Boolean(r.verified_booking),
    };
  }

  async findByVendor(vendorId: string): Promise<Review[]> {
    const rows = await this.db.query('SELECT * FROM `reviews` WHERE `vendor_id` = ? ORDER BY `created_at` DESC', [vendorId]);
    return rows.map((r) => this.mapRow(r));
  }

  async findAll(): Promise<Review[]> {
    const rows = await this.db.query('SELECT * FROM `reviews` ORDER BY `created_at` DESC');
    return rows.map((r) => this.mapRow(r));
  }

  async create(data: Partial<Review>): Promise<Review> {
    const id = `rev-${Date.now()}`;
    const vendorId = data.vendorId || '';
    
    // Use account holder name passed from customer portal, or fallback to booking customer
    let customerName = data.customerName?.trim();
    let customerAvatar = data.customerAvatar?.trim();

    if (!customerName && data.bookingId) {
      const bRows: any = await this.db.query(
        'SELECT `customer_name` FROM `bookings` WHERE `id` = ? LIMIT 1',
        [data.bookingId]
      );
      if (bRows.length > 0 && bRows[0].customer_name) {
        customerName = bRows[0].customer_name;
      }
    }

    if (!customerName) {
      customerName = 'Customer';
    }
    if (!customerAvatar) {
      customerAvatar = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80';
    }

    const bookingId = data.bookingId || '';
    const rating = data.rating || 5;
    const ratings = data.ratings || { quality: 5, communication: 5, value: 5, punctuality: 5, professionalism: 5 };
    const comment = data.comment || '';
    const eventType = data.eventType || 'Celebration';
    const eventDate = data.eventDate || new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
    const photos = data.photos || [];

    await this.db.query(
      `INSERT INTO \`reviews\`
      (\`id\`, \`vendor_id\`, \`customer_name\`, \`customer_avatar\`, \`booking_id\`, \`rating\`, \`ratings\`, \`comment\`, \`event_type\`, \`event_date\`, \`photos\`, \`verified_booking\`)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        id,
        vendorId,
        customerName,
        customerAvatar,
        bookingId,
        rating,
        JSON.stringify(ratings),
        comment,
        eventType,
        eventDate,
        JSON.stringify(photos),
      ]
    );

    // Update vendor review count and average rating in MySQL
    const avgRows: any = await this.db.query(
      'SELECT AVG(rating) as avgRating, COUNT(*) as revCount FROM `reviews` WHERE `vendor_id` = ?',
      [vendorId]
    );

    if (avgRows.length > 0 && avgRows[0].revCount > 0) {
      const avgRating = Number(Number(avgRows[0].avgRating || rating).toFixed(1));
      await this.db.query(
        'UPDATE `vendors` SET `rating` = ?, `review_count` = ? WHERE `id` = ?',
        [avgRating, Number(avgRows[0].revCount), vendorId]
      );
    }

    const created = await this.db.query('SELECT * FROM `reviews` WHERE `id` = ? LIMIT 1', [id]);
    return this.mapRow(created[0]);
  }

  async findById(id: string): Promise<Review | undefined> {
    const rows = await this.db.query('SELECT * FROM `reviews` WHERE `id` = ? LIMIT 1', [id]);
    if (rows.length === 0) return undefined;
    return this.mapRow(rows[0]);
  }

  async update(id: string, data: Partial<Review>): Promise<Review | undefined> {
    const existing = await this.findById(id);
    if (!existing) return undefined;

    const rating = data.rating !== undefined ? Number(data.rating) : existing.rating;
    const comment = data.comment !== undefined ? data.comment : existing.comment;
    const customerName = data.customerName !== undefined ? data.customerName : existing.customerName;
    const eventType = data.eventType !== undefined ? data.eventType : existing.eventType;
    const verifiedBooking = data.verifiedBooking !== undefined ? (data.verifiedBooking ? 1 : 0) : (existing.verifiedBooking ? 1 : 0);

    await this.db.query(
      `UPDATE \`reviews\` SET
        \`rating\` = ?,
        \`comment\` = ?,
        \`customer_name\` = ?,
        \`event_type\` = ?,
        \`verified_booking\` = ?
      WHERE \`id\` = ?`,
      [rating, comment, customerName, eventType, verifiedBooking, id]
    );

    // Recalculate vendor rating
    const avgRows: any = await this.db.query(
      'SELECT AVG(rating) as avgRating, COUNT(*) as revCount FROM `reviews` WHERE `vendor_id` = ?',
      [existing.vendorId]
    );
    if (avgRows.length > 0 && avgRows[0].revCount > 0) {
      const avgRating = Number(Number(avgRows[0].avgRating || rating).toFixed(1));
      await this.db.query(
        'UPDATE `vendors` SET `rating` = ?, `review_count` = ? WHERE `id` = ?',
        [avgRating, Number(avgRows[0].revCount), existing.vendorId]
      );
    }

    return await this.findById(id);
  }

  async delete(id: string): Promise<boolean> {
    const existing = await this.findById(id);
    if (!existing) return false;

    await this.db.query('DELETE FROM `reviews` WHERE `id` = ?', [id]);

    // Recalculate vendor rating
    const avgRows: any = await this.db.query(
      'SELECT AVG(rating) as avgRating, COUNT(*) as revCount FROM `reviews` WHERE `vendor_id` = ?',
      [existing.vendorId]
    );
    const avgRating = avgRows.length > 0 && avgRows[0].revCount > 0 ? Number(Number(avgRows[0].avgRating).toFixed(1)) : 5.0;
    const revCount = avgRows.length > 0 ? Number(avgRows[0].revCount) : 0;
    await this.db.query(
      'UPDATE `vendors` SET `rating` = ?, `review_count` = ? WHERE `id` = ?',
      [avgRating, revCount, existing.vendorId]
    );

    return true;
  }
}
