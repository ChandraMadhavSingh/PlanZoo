import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import {
  INITIAL_SITE_SECTIONS,
  INITIAL_EVENT_TYPES,
  INITIAL_POPULAR_LOCATIONS,
  INITIAL_CATEGORY_TABS,
  SiteSectionItem,
  EventTypeItem,
  PopularLocationItem,
  CategoryTabItem,
} from './content.data';

@Injectable()
export class ContentService {
  constructor(private readonly db: DatabaseService) {}

  async getAllSections(): Promise<Record<string, SiteSectionItem>> {
    try {
      const rows = await this.db.query<any>(
        'SELECT * FROM `site_sections` WHERE `is_active` = 1 ORDER BY `created_at` ASC'
      );
      if (!rows || rows.length === 0) {
        // Fallback to static data formatted as a key-value dictionary
        const fallback: Record<string, SiteSectionItem> = {};
        for (const item of INITIAL_SITE_SECTIONS) {
          fallback[item.section_key] = item;
        }
        return fallback;
      }

      const map: Record<string, any> = {};
      for (const row of rows) {
        let meta = row.metadata;
        if (typeof meta === 'string') {
          try {
            meta = JSON.parse(meta);
          } catch {
            meta = {};
          }
        }
        map[row.section_key] = {
          id: row.id,
          section_key: row.section_key,
          title: row.title,
          subtitle: row.subtitle,
          badge: row.badge,
          image_url: row.image_url,
          metadata: meta || {},
          is_active: Boolean(row.is_active),
        };
      }
      return map;
    } catch (err) {
      console.error('Error fetching site sections:', err);
      const fallback: Record<string, SiteSectionItem> = {};
      for (const item of INITIAL_SITE_SECTIONS) {
        fallback[item.section_key] = item;
      }
      return fallback;
    }
  }

  async getSectionByKey(key: string): Promise<SiteSectionItem | null> {
    try {
      const rows = await this.db.query<any>(
        'SELECT * FROM `site_sections` WHERE `section_key` = ? LIMIT 1',
        [key]
      );
      if (rows && rows.length > 0) {
        const row = rows[0];
        let meta = row.metadata;
        if (typeof meta === 'string') {
          try {
            meta = JSON.parse(meta);
          } catch {
            meta = {};
          }
        }
        return {
          id: row.id,
          section_key: row.section_key,
          title: row.title,
          subtitle: row.subtitle,
          badge: row.badge,
          image_url: row.image_url,
          metadata: meta || {},
          is_active: Boolean(row.is_active),
        };
      }
      const found = INITIAL_SITE_SECTIONS.find((s) => s.section_key === key);
      return found || null;
    } catch {
      return INITIAL_SITE_SECTIONS.find((s) => s.section_key === key) || null;
    }
  }

  async updateSection(key: string, updates: Partial<SiteSectionItem>): Promise<boolean> {
    const fields: string[] = [];
    const values: any[] = [];

    if (updates.title !== undefined) {
      fields.push('`title` = ?');
      values.push(updates.title);
    }
    if (updates.subtitle !== undefined) {
      fields.push('`subtitle` = ?');
      values.push(updates.subtitle);
    }
    if (updates.badge !== undefined) {
      fields.push('`badge` = ?');
      values.push(updates.badge);
    }
    if (updates.image_url !== undefined) {
      fields.push('`image_url` = ?');
      values.push(updates.image_url);
    }
    if (updates.metadata !== undefined) {
      fields.push('`metadata` = ?');
      values.push(JSON.stringify(updates.metadata));
    }
    if (updates.is_active !== undefined) {
      fields.push('`is_active` = ?');
      values.push(updates.is_active ? 1 : 0);
    }

    if (fields.length === 0) return true;

    values.push(key);
    await this.db.query(
      `UPDATE \`site_sections\` SET ${fields.join(', ')} WHERE \`section_key\` = ?`,
      values
    );
    return true;
  }

  async getCategoryTabs(): Promise<CategoryTabItem[]> {
    try {
      // Query categories table as the master source of truth, joined with category_tabs metadata
      const rows = await this.db.query<any>(`
        SELECT 
          c.id AS cat_id,
          c.name AS cat_name,
          c.slug,
          c.icon,
          c.display_order,
          c.is_active,
          COALESCE(ct.id, REPLACE(c.id, 'cat-', '')) AS id,
          COALESCE(ct.icon_type, ct.id, REPLACE(c.id, 'cat-', '')) AS icon_type,
          COALESCE(ct.banner_badge, '') AS banner_badge
        FROM \`categories\` c
        LEFT JOIN \`category_tabs\` ct 
          ON (ct.category_filter = c.id OR ct.category_id = c.slug OR ct.id = c.slug OR ct.id = REPLACE(c.id, 'cat-', ''))
        WHERE c.is_active = 1
        GROUP BY c.id
        ORDER BY c.display_order ASC, c.name ASC
      `);

      if (rows && rows.length > 0) {
        return rows.map((r: any) => ({
          id: r.id,
          name: r.cat_name,
          category_id: r.slug || r.id,
          category_filter: r.cat_id,
          href: `/explore?category=${r.cat_id}&catId=${r.id}`,
          icon_type: r.icon_type || r.id,
          banner_badge: r.banner_badge || '',
          display_order: Number(r.display_order || 0),
          is_active: Boolean(r.is_active),
        }));
      }

      const rawTabs = await this.db.query<any>(
        'SELECT * FROM `category_tabs` WHERE `is_active` = 1 ORDER BY `display_order` ASC'
      );
      if (rawTabs && rawTabs.length > 0) {
        return rawTabs;
      }
      return INITIAL_CATEGORY_TABS;
    } catch (err) {
      console.error('Error fetching category tabs:', err);
      return INITIAL_CATEGORY_TABS;
    }
  }

  async getEventTypes(): Promise<EventTypeItem[]> {
    try {
      const rows = await this.db.query<any>(
        'SELECT * FROM `event_types` WHERE `is_active` = 1 ORDER BY `display_order` ASC'
      );
      if (!rows || rows.length === 0) {
        return INITIAL_EVENT_TYPES;
      }
      return rows.map((r: any) => ({
        id: r.id,
        name: r.name,
        slug: r.slug,
        default_guest_count: Number(r.default_guest_count || 100),
        default_budget: Number(r.default_budget || 500000),
        icon: r.icon,
        display_order: Number(r.display_order || 0),
        is_active: Boolean(r.is_active),
      }));
    } catch (err) {
      console.error('Error fetching event types:', err);
      return INITIAL_EVENT_TYPES;
    }
  }

  async getPopularLocations(): Promise<PopularLocationItem[]> {
    try {
      const rows = await this.db.query<any>(
        'SELECT * FROM `popular_locations` WHERE `is_active` = 1 ORDER BY `display_order` ASC'
      );
      if (!rows || rows.length === 0) {
        return INITIAL_POPULAR_LOCATIONS;
      }
      return rows.map((r: any) => ({
        id: r.id,
        pincode: r.pincode,
        city: r.city,
        state: r.state,
        is_default: Boolean(r.is_default),
        display_order: Number(r.display_order || 0),
        is_active: Boolean(r.is_active),
      }));
    } catch (err) {
      console.error('Error fetching popular locations:', err);
      return INITIAL_POPULAR_LOCATIONS;
    }
  }

  async createCategoryTab(data: any): Promise<any> {
    const id = data.id || `tab-${Date.now()}`;
    await this.db.query(
      `INSERT INTO \`category_tabs\` (\`id\`, \`name\`, \`category_id\`, \`category_filter\`, \`href\`, \`icon_type\`, \`banner_badge\`, \`display_order\`, \`is_active\`)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        data.name || 'Tab',
        data.category_id || data.name?.toLowerCase() || '',
        data.category_filter || '',
        data.href || `/explore?category=${id}`,
        data.icon_type || 'tag',
        data.banner_badge || '',
        Number(data.display_order || 0),
        data.is_active !== undefined ? (data.is_active ? 1 : 0) : 1,
      ]
    );
    const [created] = await this.db.query('SELECT * FROM `category_tabs` WHERE `id` = ? LIMIT 1', [id]);
    return created;
  }

  async updateCategoryTab(id: string, data: any): Promise<any> {
    await this.db.query(
      `UPDATE \`category_tabs\` SET
        \`name\` = COALESCE(?, \`name\`),
        \`href\` = COALESCE(?, \`href\`),
        \`icon_type\` = COALESCE(?, \`icon_type\`),
        \`banner_badge\` = COALESCE(?, \`banner_badge\`),
        \`display_order\` = COALESCE(?, \`display_order\`),
        \`is_active\` = COALESCE(?, \`is_active\`)
      WHERE \`id\` = ?`,
      [
        data.name || null,
        data.href || null,
        data.icon_type || null,
        data.banner_badge !== undefined ? data.banner_badge : null,
        data.display_order !== undefined ? Number(data.display_order) : null,
        data.is_active !== undefined ? (data.is_active ? 1 : 0) : null,
        id,
      ]
    );
    const [updated] = await this.db.query('SELECT * FROM `category_tabs` WHERE `id` = ? LIMIT 1', [id]);
    return updated;
  }

  async deleteCategoryTab(id: string): Promise<boolean> {
    const res: any = await this.db.query('DELETE FROM `category_tabs` WHERE `id` = ?', [id]);
    return res?.affectedRows > 0;
  }

  async createEventType(data: any): Promise<any> {
    const id = data.id || `evt-type-${Date.now()}`;
    const slug = data.slug || data.name?.toLowerCase().replace(/[^a-z0-9]+/g, '-') || id;
    await this.db.query(
      `INSERT INTO \`event_types\` (\`id\`, \`name\`, \`slug\`, \`default_guest_count\`, \`default_budget\`, \`icon\`, \`display_order\`, \`is_active\`)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        data.name || 'New Event',
        slug,
        Number(data.default_guest_count || 100),
        Number(data.default_budget || 500000),
        data.icon || 'party-popper',
        Number(data.display_order || 0),
        data.is_active !== undefined ? (data.is_active ? 1 : 0) : 1,
      ]
    );
    const [created] = await this.db.query('SELECT * FROM `event_types` WHERE `id` = ? LIMIT 1', [id]);
    return created;
  }

  async updateEventType(id: string, data: any): Promise<any> {
    await this.db.query(
      `UPDATE \`event_types\` SET
        \`name\` = COALESCE(?, \`name\`),
        \`slug\` = COALESCE(?, \`slug\`),
        \`default_guest_count\` = COALESCE(?, \`default_guest_count\`),
        \`default_budget\` = COALESCE(?, \`default_budget\`),
        \`icon\` = COALESCE(?, \`icon\`),
        \`display_order\` = COALESCE(?, \`display_order\`),
        \`is_active\` = COALESCE(?, \`is_active\`)
      WHERE \`id\` = ?`,
      [
        data.name || null,
        data.slug || null,
        data.default_guest_count !== undefined ? Number(data.default_guest_count) : null,
        data.default_budget !== undefined ? Number(data.default_budget) : null,
        data.icon || null,
        data.display_order !== undefined ? Number(data.display_order) : null,
        data.is_active !== undefined ? (data.is_active ? 1 : 0) : null,
        id,
      ]
    );
    const [updated] = await this.db.query('SELECT * FROM `event_types` WHERE `id` = ? LIMIT 1', [id]);
    return updated;
  }

  async deleteEventType(id: string): Promise<boolean> {
    const res: any = await this.db.query('DELETE FROM `event_types` WHERE `id` = ?', [id]);
    return res?.affectedRows > 0;
  }

  async createPopularLocation(data: any): Promise<any> {
    const id = data.id || `loc-${Date.now()}`;
    await this.db.query(
      `INSERT INTO \`popular_locations\` (\`id\`, \`pincode\`, \`city\`, \`state\`, \`is_default\`, \`display_order\`, \`is_active\`)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        data.pincode,
        data.city,
        data.state || 'Maharashtra',
        data.is_default ? 1 : 0,
        Number(data.display_order || 0),
        data.is_active !== undefined ? (data.is_active ? 1 : 0) : 1,
      ]
    );
    const [created] = await this.db.query('SELECT * FROM `popular_locations` WHERE `id` = ? LIMIT 1', [id]);
    return created;
  }

  async updatePopularLocation(id: string, data: any): Promise<any> {
    await this.db.query(
      `UPDATE \`popular_locations\` SET
        \`pincode\` = COALESCE(?, \`pincode\`),
        \`city\` = COALESCE(?, \`city\`),
        \`state\` = COALESCE(?, \`state\`),
        \`is_default\` = COALESCE(?, \`is_default\`),
        \`display_order\` = COALESCE(?, \`display_order\`),
        \`is_active\` = COALESCE(?, \`is_active\`)
      WHERE \`id\` = ?`,
      [
        data.pincode || null,
        data.city || null,
        data.state || null,
        data.is_default !== undefined ? (data.is_default ? 1 : 0) : null,
        data.display_order !== undefined ? Number(data.display_order) : null,
        data.is_active !== undefined ? (data.is_active ? 1 : 0) : null,
        id,
      ]
    );
    const [updated] = await this.db.query('SELECT * FROM `popular_locations` WHERE `id` = ? LIMIT 1', [id]);
    return updated;
  }

  async deletePopularLocation(id: string): Promise<boolean> {
    const res: any = await this.db.query('DELETE FROM `popular_locations` WHERE `id` = ?', [id]);
    return res?.affectedRows > 0;
  }
}
