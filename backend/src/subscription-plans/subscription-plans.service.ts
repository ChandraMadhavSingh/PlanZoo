import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

export interface SubscriptionPlanRecord {
  id: string;
  name: string;
  subtitle: string;
  monthlyPrice: number;
  sixMonthDiscountPercent: number;
  sixMonthPrice: number;
  yearlyDiscountPercent: number;
  yearlyPrice: number;
  isPopular: boolean;
  features: string[];
  displayOrder: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

@Injectable()
export class SubscriptionPlansService {
  constructor(private readonly db: DatabaseService) {}

  private mapRow(r: any): SubscriptionPlanRecord {
    let parsedFeatures: string[] = [];
    if (r.features) {
      if (Array.isArray(r.features)) {
        parsedFeatures = r.features;
      } else if (typeof r.features === 'string') {
        try {
          parsedFeatures = JSON.parse(r.features);
        } catch {
          parsedFeatures = r.features.split('\n').map((s: string) => s.trim()).filter(Boolean);
        }
      }
    }

    return {
      id: r.id,
      name: r.name,
      subtitle: r.subtitle || '',
      monthlyPrice: Number(r.monthly_price) || 0,
      sixMonthDiscountPercent: Number(r.six_month_discount_percent) || 0,
      sixMonthPrice: Number(r.six_month_price) || 0,
      yearlyDiscountPercent: Number(r.yearly_discount_percent) || 0,
      yearlyPrice: Number(r.yearly_price) || 0,
      isPopular: Boolean(r.is_popular),
      features: parsedFeatures,
      displayOrder: Number(r.display_order) || 0,
      isActive: Boolean(r.is_active),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  async findAll(includeInactive = false): Promise<SubscriptionPlanRecord[]> {
    const query = includeInactive
      ? 'SELECT * FROM `subscription_plans` ORDER BY `display_order` ASC, `monthly_price` ASC'
      : 'SELECT * FROM `subscription_plans` WHERE `is_active` = 1 ORDER BY `display_order` ASC, `monthly_price` ASC';
    const rows = await this.db.query(query);
    return rows.map((r: any) => this.mapRow(r));
  }

  async findOne(id: string): Promise<SubscriptionPlanRecord> {
    const rows = await this.db.query('SELECT * FROM `subscription_plans` WHERE `id` = ?', [id]);
    if (!rows || rows.length === 0) {
      throw new NotFoundException(`Subscription plan '${id}' not found`);
    }
    return this.mapRow(rows[0]);
  }

  async update(id: string, dto: Partial<SubscriptionPlanRecord>): Promise<SubscriptionPlanRecord> {
    const current = await this.findOne(id);

    const name = dto.name !== undefined ? dto.name : current.name;
    const subtitle = dto.subtitle !== undefined ? dto.subtitle : current.subtitle;
    const monthlyPrice = dto.monthlyPrice !== undefined ? Number(dto.monthlyPrice) : current.monthlyPrice;
    const sixMonthDiscountPercent =
      dto.sixMonthDiscountPercent !== undefined ? Number(dto.sixMonthDiscountPercent) : current.sixMonthDiscountPercent;
    const sixMonthPrice = dto.sixMonthPrice !== undefined ? Number(dto.sixMonthPrice) : current.sixMonthPrice;
    const yearlyDiscountPercent =
      dto.yearlyDiscountPercent !== undefined ? Number(dto.yearlyDiscountPercent) : current.yearlyDiscountPercent;
    const yearlyPrice = dto.yearlyPrice !== undefined ? Number(dto.yearlyPrice) : current.yearlyPrice;
    const isPopular = dto.isPopular !== undefined ? (dto.isPopular ? 1 : 0) : current.isPopular ? 1 : 0;
    const features = dto.features !== undefined ? JSON.stringify(dto.features) : JSON.stringify(current.features);
    const displayOrder = dto.displayOrder !== undefined ? Number(dto.displayOrder) : current.displayOrder;
    const isActive = dto.isActive !== undefined ? (dto.isActive ? 1 : 0) : current.isActive ? 1 : 0;

    await this.db.query(
      `UPDATE \`subscription_plans\` SET
        \`name\` = ?,
        \`subtitle\` = ?,
        \`monthly_price\` = ?,
        \`six_month_discount_percent\` = ?,
        \`six_month_price\` = ?,
        \`yearly_discount_percent\` = ?,
        \`yearly_price\` = ?,
        \`is_popular\` = ?,
        \`features\` = ?,
        \`display_order\` = ?,
        \`is_active\` = ?
      WHERE \`id\` = ?`,
      [
        name,
        subtitle,
        monthlyPrice,
        sixMonthDiscountPercent,
        sixMonthPrice,
        yearlyDiscountPercent,
        yearlyPrice,
        isPopular,
        features,
        displayOrder,
        isActive,
        id,
      ]
    );

    return this.findOne(id);
  }

  async create(dto: {
    id?: string;
    name: string;
    subtitle?: string;
    monthlyPrice: number;
    sixMonthDiscountPercent?: number;
    sixMonthPrice: number;
    yearlyDiscountPercent?: number;
    yearlyPrice: number;
    isPopular?: boolean;
    features?: string[];
    displayOrder?: number;
    isActive?: boolean;
  }): Promise<SubscriptionPlanRecord> {
    const id = dto.id || `plan_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const name = dto.name;
    const subtitle = dto.subtitle || '';
    const monthlyPrice = Number(dto.monthlyPrice) || 0;
    const sixMonthDiscountPercent = dto.sixMonthDiscountPercent !== undefined ? Number(dto.sixMonthDiscountPercent) : 10;
    const sixMonthPrice = dto.sixMonthPrice !== undefined && Number(dto.sixMonthPrice) > 0
      ? Number(dto.sixMonthPrice)
      : Math.round(monthlyPrice * 6 * (1 - sixMonthDiscountPercent / 100));
    const yearlyDiscountPercent = dto.yearlyDiscountPercent !== undefined ? Number(dto.yearlyDiscountPercent) : 20;
    const yearlyPrice = dto.yearlyPrice !== undefined && Number(dto.yearlyPrice) > 0
      ? Number(dto.yearlyPrice)
      : Math.round(monthlyPrice * 12 * (1 - yearlyDiscountPercent / 100));
    const isPopular = dto.isPopular ? 1 : 0;
    const features = JSON.stringify(dto.features || []);
    const displayOrder = Number(dto.displayOrder) || 0;
    const isActive = dto.isActive !== false ? 1 : 0;

    await this.db.query(
      `INSERT INTO \`subscription_plans\`
      (\`id\`, \`name\`, \`subtitle\`, \`monthly_price\`, \`six_month_discount_percent\`, \`six_month_price\`, \`yearly_discount_percent\`, \`yearly_price\`, \`is_popular\`, \`features\`, \`display_order\`, \`is_active\`)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        name,
        subtitle,
        monthlyPrice,
        sixMonthDiscountPercent,
        sixMonthPrice,
        yearlyDiscountPercent,
        yearlyPrice,
        isPopular,
        features,
        displayOrder,
        isActive,
      ]
    );

    return this.findOne(id);
  }

  async delete(id: string): Promise<{ success: boolean; id: string }> {
    await this.findOne(id);
    await this.db.query('DELETE FROM `subscription_plans` WHERE `id` = ?', [id]);
    return { success: true, id };
  }
}

