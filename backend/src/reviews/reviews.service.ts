import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { Review } from '../types';
import { generateId } from '../common/id.util';

@Injectable()
export class ReviewsService {
  constructor(private readonly db: DatabaseService) {}

  private safeJsonParse<T>(value: unknown, fallback: T): T {
    if (typeof value !== 'string') return (value as T) ?? fallback;
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }

  private mapRow(r: any): Review {
    return {
      id: r.id,
      vendorId: r.vendor_id,
      userId: r.user_id || undefined,
      customerName: r.customer_name,
      customerAvatar: r.customer_avatar,
      rating: parseFloat(r.rating),
      ratings: this.safeJsonParse(r.ratings, undefined),
      comment: r.comment,
      eventType: r.event_type,
      eventDate: r.event_date,
      photos: this.safeJsonParse<string[]>(r.photos, []) || [],
      createdAt: r.created_at,
      verifiedBooking: Boolean(r.verified_booking),
    };
  }

  async vendorExists(vendorId: string): Promise<boolean> {
    const rows = await this.db.query('SELECT `id` FROM `vendors` WHERE `id` = ? LIMIT 1', [vendorId]);
    return rows.length > 0;
  }

  async userHasReviewed(vendorId: string, userId: string): Promise<boolean> {
    const rows = await this.db.query('SELECT `id` FROM `reviews` WHERE `vendor_id` = ? AND `user_id` = ? LIMIT 1', [vendorId, userId]);
    return rows.length > 0;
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
    const id = generateId('rev');
    const vendorId = data.vendorId || '';
    
    // Use account holder name passed from customer portal
    let customerName = data.customerName?.trim();
    let customerAvatar = data.customerAvatar?.trim();

    if (!customerName) {
      customerName = 'Customer';
    }
    if (!customerAvatar) {
      customerAvatar = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80';
    }

    const rawRating = Number(data.rating);
    const rating = Number.isFinite(rawRating) ? Math.min(5, Math.max(1, rawRating)) : 5;
    const ratings = data.ratings || { quality: rating, communication: rating, value: rating, punctuality: rating, professionalism: rating };
    const comment = typeof data.comment === 'string' ? data.comment : '';
    const eventType = data.eventType || 'Celebration';
    const eventDate = data.eventDate || new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
    const photos = Array.isArray(data.photos) ? data.photos : [];
    const verifiedBooking = data.verifiedBooking ? 1 : 0;

    await this.db.withTransaction(async (conn) => {
      await conn.query(
        `INSERT INTO \`reviews\`
        (\`id\`, \`vendor_id\`, \`user_id\`, \`customer_name\`, \`customer_avatar\`, \`rating\`, \`ratings\`, \`comment\`, \`event_type\`, \`event_date\`, \`photos\`, \`verified_booking\`)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          vendorId,
          data.userId || null,
          customerName,
          customerAvatar,
          rating,
          JSON.stringify(ratings),
          comment,
          eventType,
          eventDate,
          JSON.stringify(photos),
          verifiedBooking,
        ]
      );

      await this.recalculateVendorRating(conn, vendorId, rating);
    });

    const created = await this.db.query('SELECT * FROM `reviews` WHERE `id` = ? LIMIT 1', [id]);
    return this.mapRow(created[0]);
  }

  private async recalculateVendorRating(conn: any, vendorId: string, emptyFallback = 0): Promise<void> {
    const [avgRows]: any = await conn.query(
      'SELECT AVG(rating) as avgRating, COUNT(*) as revCount FROM `reviews` WHERE `vendor_id` = ?',
      [vendorId]
    );
    const revCount = Array.isArray(avgRows) && avgRows.length > 0 ? Number(avgRows[0].revCount || 0) : 0;
    const avgRating = revCount > 0 ? Number(Number(avgRows[0].avgRating || emptyFallback).toFixed(1)) : 0;
    await conn.query(
      'UPDATE `vendors` SET `rating` = ?, `review_count` = ? WHERE `id` = ?',
      [avgRating, revCount, vendorId]
    );
  }

  async findById(id: string): Promise<Review | undefined> {
    const rows = await this.db.query('SELECT * FROM `reviews` WHERE `id` = ? LIMIT 1', [id]);
    if (rows.length === 0) return undefined;
    return this.mapRow(rows[0]);
  }

  async update(id: string, data: Partial<Review>): Promise<Review | undefined> {
    const existing = await this.findById(id);
    if (!existing) return undefined;

    const rawRating = data.rating !== undefined ? Number(data.rating) : existing.rating;
    const rating = Number.isFinite(rawRating) ? Math.min(5, Math.max(1, rawRating)) : existing.rating;
    const comment = data.comment !== undefined ? data.comment : existing.comment;
    const customerName = data.customerName !== undefined ? data.customerName : existing.customerName;
    const eventType = data.eventType !== undefined ? data.eventType : existing.eventType;
    const verifiedBooking = data.verifiedBooking !== undefined ? (data.verifiedBooking ? 1 : 0) : (existing.verifiedBooking ? 1 : 0);

    await this.db.withTransaction(async (conn) => {
      await conn.query(
        `UPDATE \`reviews\` SET
          \`rating\` = ?,
          \`comment\` = ?,
          \`customer_name\` = ?,
          \`event_type\` = ?,
          \`verified_booking\` = ?
        WHERE \`id\` = ?`,
        [rating, comment, customerName, eventType, verifiedBooking, id]
      );

      await this.recalculateVendorRating(conn, existing.vendorId, rating);
    });

    return await this.findById(id);
  }

  async delete(id: string): Promise<boolean> {
    const existing = await this.findById(id);
    if (!existing) return false;

    await this.db.withTransaction(async (conn) => {
      await conn.query('DELETE FROM `reviews` WHERE `id` = ?', [id]);
      await this.recalculateVendorRating(conn, existing.vendorId, 0);
    });

    return true;
  }
}
