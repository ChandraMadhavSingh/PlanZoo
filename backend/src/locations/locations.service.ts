import { Injectable, BadRequestException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

export interface StateRecord {
  id: string;
  name: string;
  code: string;
  type: string;
  capital: string;
  display_order: number;
  is_active: boolean;
  citiesCount?: number;
}

export interface CityRecord {
  id: string;
  state_id: string;
  name: string;
  state_name: string;
  slug: string;
  tier: string;
  is_popular: boolean;
  display_order: number;
  is_active: boolean;
}

@Injectable()
export class LocationsService {
  constructor(private readonly db: DatabaseService) {}

  async getAllStates(): Promise<StateRecord[]> {
    const rows = await this.db.query(`
      SELECT s.*, COUNT(c.id) as citiesCount
      FROM \`states\` s
      LEFT JOIN \`cities\` c ON s.id = c.state_id AND c.is_active = 1
      WHERE s.is_active = 1
      GROUP BY s.id
      ORDER BY s.display_order ASC, s.name ASC
    `);
    return rows.map((r: any) => ({
      ...r,
      is_active: Boolean(r.is_active),
      citiesCount: Number(r.citiesCount) || 0,
    }));
  }

  async getStateById(id: string): Promise<StateRecord | null> {
    const rows = await this.db.query('SELECT * FROM `states` WHERE `id` = ? LIMIT 1', [id]);
    if (!rows || rows.length === 0) return null;
    return {
      ...rows[0],
      is_active: Boolean(rows[0].is_active),
    };
  }

  async getStateByCode(code: string): Promise<StateRecord | null> {
    const rows = await this.db.query('SELECT * FROM `states` WHERE `code` = ? LIMIT 1', [code.toUpperCase()]);
    if (!rows || rows.length === 0) return null;
    return {
      ...rows[0],
      is_active: Boolean(rows[0].is_active),
    };
  }

  async getAllCities(filters: {
    stateId?: string;
    stateCode?: string;
    query?: string;
    isPopular?: boolean;
    tier?: string;
    limit?: number;
  } = {}): Promise<CityRecord[]> {
    let sql = 'SELECT c.* FROM `cities` c';
    const params: any[] = [];
    const conditions: string[] = ['c.`is_active` = 1'];

    if (filters.stateId) {
      conditions.push('c.`state_id` = ?');
      params.push(filters.stateId);
    }

    if (filters.stateCode) {
      sql += ' JOIN `states` s ON c.`state_id` = s.`id`';
      conditions.push('s.`code` = ?');
      params.push(filters.stateCode.toUpperCase());
    }

    if (filters.query) {
      conditions.push('(c.`name` LIKE ? OR c.`state_name` LIKE ?)');
      const q = `%${filters.query}%`;
      params.push(q, q);
    }

    if (filters.isPopular !== undefined) {
      conditions.push('c.`is_popular` = ?');
      params.push(filters.isPopular ? 1 : 0);
    }

    if (filters.tier) {
      conditions.push('c.`tier` = ?');
      params.push(filters.tier);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY c.`display_order` ASC, c.`name` ASC';

    if (filters.limit) {
      sql += ' LIMIT ?';
      params.push(Number(filters.limit));
    }

    const rows = await this.db.query(sql, params);
    return rows.map((r: any) => ({
      ...r,
      is_popular: Boolean(r.is_popular),
      is_active: Boolean(r.is_active),
    }));
  }

  async getCitiesByState(stateId: string): Promise<CityRecord[]> {
    return this.getAllCities({ stateId });
  }

  async getPopularCities(): Promise<CityRecord[]> {
    return this.getAllCities({ isPopular: true });
  }

  async getCityNames(): Promise<string[]> {
    const rows = await this.db.query(
      'SELECT `name` FROM `cities` WHERE `is_active` = 1 GROUP BY `name` ORDER BY MIN(`display_order`) ASC, `name` ASC'
    );
    return rows.map((r: any) => r.name);
  }

  async ensureCity(cityName: string, stateName?: string, stateId?: string): Promise<CityRecord> {
    const trimmed = (cityName || '').trim();
    if (!trimmed) {
      throw new BadRequestException('City name is required');
    }

    // Check if city already exists (case-insensitive)
    const existing = await this.db.query(
      'SELECT * FROM `cities` WHERE LOWER(`name`) = LOWER(?) LIMIT 1',
      [trimmed]
    );

    if (existing && existing.length > 0) {
      return {
        ...existing[0],
        is_popular: Boolean(existing[0].is_popular),
        is_active: Boolean(existing[0].is_active),
      };
    }

    let resolvedStateId = stateId || 'state-other';
    let resolvedStateName = stateName || 'Other Regions';

    if (stateName) {
      const matchState = await this.db.query(
        'SELECT * FROM `states` WHERE LOWER(`name`) = LOWER(?) LIMIT 1',
        [stateName.trim()]
      );
      if (matchState && matchState.length > 0) {
        resolvedStateId = matchState[0].id;
        resolvedStateName = matchState[0].name;
      }
    }

    const slug = trimmed
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const id = `city-${slug}-${Date.now().toString(36)}`;

    await this.db.query(
      `INSERT INTO \`cities\` (\`id\`, \`state_id\`, \`name\`, \`state_name\`, \`slug\`, \`tier\`, \`is_popular\`, \`display_order\`, \`is_active\`)
       VALUES (?, ?, ?, ?, ?, 'Tier 3', 0, 999, 1)`,
      [id, resolvedStateId, trimmed, resolvedStateName, slug]
    );

    const [created] = await this.db.query('SELECT * FROM `cities` WHERE `id` = ? LIMIT 1', [id]);
    return {
      ...created,
      is_popular: Boolean(created.is_popular),
      is_active: Boolean(created.is_active),
    };
  }

  async updateCity(id: string, data: Partial<CityRecord>): Promise<CityRecord | null> {
    await this.db.query(
      `UPDATE \`cities\` SET
        \`name\` = COALESCE(?, \`name\`),
        \`state_name\` = COALESCE(?, \`state_name\`),
        \`tier\` = COALESCE(?, \`tier\`),
        \`is_popular\` = COALESCE(?, \`is_popular\`),
        \`is_active\` = COALESCE(?, \`is_active\`)
      WHERE \`id\` = ?`,
      [
        data.name || null,
        data.state_name || null,
        data.tier || null,
        data.is_popular !== undefined ? (data.is_popular ? 1 : 0) : null,
        data.is_active !== undefined ? (data.is_active ? 1 : 0) : null,
        id,
      ]
    );
    const [updated] = await this.db.query('SELECT * FROM `cities` WHERE `id` = ? LIMIT 1', [id]);
    if (!updated) return null;
    return {
      ...updated,
      is_popular: Boolean(updated.is_popular),
      is_active: Boolean(updated.is_active),
    };
  }

  async deleteCity(id: string): Promise<boolean> {
    const res: any = await this.db.query('DELETE FROM `cities` WHERE `id` = ?', [id]);
    return res?.affectedRows > 0;
  }
}
