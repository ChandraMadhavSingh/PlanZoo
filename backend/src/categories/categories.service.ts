import { Injectable, BadRequestException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { Category, Subcategory } from '../types';

@Injectable()
export class CategoriesService {
  constructor(private readonly db: DatabaseService) {}

  private mapSubcategoryRow(r: any): Subcategory {
    let popularTags: string[] = [];
    if (r.popular_tags) {
      if (typeof r.popular_tags === 'string') {
        try {
          popularTags = JSON.parse(r.popular_tags);
        } catch {
          popularTags = [];
        }
      } else if (Array.isArray(r.popular_tags)) {
        popularTags = r.popular_tags;
      }
    }

    return {
      id: r.id,
      categoryId: r.category_id,
      name: r.name,
      slug: r.slug,
      description: r.description || '',
      icon: r.icon || 'Sparkles',
      image: r.image || '',
      itemCount: Number(r.item_count) || 0,
      displayOrder: Number(r.display_order) || 0,
      popularTags,
      isActive: Boolean(r.is_active ?? true),
    };
  }

  async findAll(): Promise<Category[]> {
    const categoryRows = await this.db.query(
      'SELECT * FROM `categories` ORDER BY `display_order` ASC, `name` ASC'
    );
    const subcategoryRows = await this.db.query(
      'SELECT * FROM `subcategories` WHERE `is_active` = 1 ORDER BY `display_order` ASC, `name` ASC'
    );

    const subcategoryMap = new Map<string, Subcategory[]>();
    for (const subRow of subcategoryRows) {
      const sub = this.mapSubcategoryRow(subRow);
      const list = subcategoryMap.get(sub.categoryId) || [];
      list.push(sub);
      subcategoryMap.set(sub.categoryId, list);
    }

    return categoryRows.map((r) => {
      const dbSubs = subcategoryMap.get(r.id) || [];
      let subNames: string[] = [];

      if (dbSubs.length > 0) {
        subNames = dbSubs.map((s) => s.name);
      } else if (r.subcategories) {
        try {
          subNames = typeof r.subcategories === 'string' ? JSON.parse(r.subcategories) : r.subcategories;
        } catch {
          subNames = [];
        }
      }

      return {
        id: r.id,
        name: r.name,
        slug: r.slug,
        description: r.description || '',
        icon: r.icon || 'Folder',
        image: r.image || '',
        itemCount: Number(r.item_count) || 0,
        displayOrder: Number(r.display_order) || 0,
        isActive: Boolean(r.is_active ?? true),
        subcategories: Array.isArray(subNames) ? subNames : [],
        subcategoriesList: dbSubs,
      };
    });
  }

  async findBySlug(slug: string): Promise<Category | undefined> {
    const rows = await this.db.query(
      'SELECT * FROM `categories` WHERE `slug` = ? OR `id` = ? OR `name` = ? LIMIT 1',
      [slug, slug, slug]
    );
    if (rows.length === 0) return undefined;
    const r = rows[0];

    const subcategoryRows = await this.db.query(
      'SELECT * FROM `subcategories` WHERE `category_id` = ? AND `is_active` = 1 ORDER BY `display_order` ASC, `name` ASC',
      [r.id]
    );

    const dbSubs = subcategoryRows.map((s) => this.mapSubcategoryRow(s));
    let subNames: string[] = [];

    if (dbSubs.length > 0) {
      subNames = dbSubs.map((s) => s.name);
    } else if (r.subcategories) {
      try {
        subNames = typeof r.subcategories === 'string' ? JSON.parse(r.subcategories) : r.subcategories;
      } catch {
        subNames = [];
      }
    }

    return {
      id: r.id,
      name: r.name,
      slug: r.slug,
      description: r.description || '',
      icon: r.icon || 'Folder',
      image: r.image || '',
      itemCount: Number(r.item_count) || 0,
      displayOrder: Number(r.display_order) || 0,
      isActive: Boolean(r.is_active ?? true),
      subcategories: Array.isArray(subNames) ? subNames : [],
      subcategoriesList: dbSubs,
    };
  }

  async findAllSubcategories(categoryId?: string): Promise<Subcategory[]> {
    let sql = 'SELECT * FROM `subcategories` WHERE `is_active` = 1';
    const params: any[] = [];

    if (categoryId) {
      sql += ' AND (`category_id` = ? OR `category_id` = (SELECT `id` FROM `categories` WHERE `slug` = ? LIMIT 1))';
      params.push(categoryId, categoryId);
    }

    sql += ' ORDER BY `display_order` ASC, `name` ASC';
    const rows = await this.db.query(sql, params);
    return rows.map((r) => this.mapSubcategoryRow(r));
  }

  async findSubcategoryBySlug(slugOrId: string): Promise<Subcategory | undefined> {
    const rows = await this.db.query(
      'SELECT * FROM `subcategories` WHERE `slug` = ? OR `id` = ? LIMIT 1',
      [slugOrId, slugOrId]
    );
    if (rows.length === 0) return undefined;
    return this.mapSubcategoryRow(rows[0]);
  }

  async createCategory(data: Partial<Category>): Promise<Category> {
    const id = data.id || `cat-${Date.now()}`;
    const name = data.name || 'New Category';
    const slug = data.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const description = data.description || '';
    const icon = data.icon || 'Folder';
    const image = data.image || '';
    const displayOrder = data.displayOrder || 0;
    const subcategories = Array.isArray(data.subcategories) ? data.subcategories : [];

    await this.db.query(
      `INSERT INTO \`categories\` (\`id\`, \`name\`, \`slug\`, \`description\`, \`icon\`, \`image\`, \`display_order\`, \`is_active\`, \`subcategories\`)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [id, name, slug, description, icon, image, displayOrder, JSON.stringify(subcategories)]
    );

    return (await this.findBySlug(slug))!;
  }

  async createSubcategory(data: Partial<Subcategory>): Promise<Subcategory> {
    const id = data.id || `sub-${Date.now()}`;
    const categoryId = data.categoryId;
    if (!categoryId) {
      throw new BadRequestException('categoryId is required for subcategory');
    }
    const name = data.name || 'New Subcategory';
    const slug = data.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const description = data.description || '';
    const icon = data.icon || 'Sparkles';
    const image = data.image || '';
    const displayOrder = data.displayOrder || 0;
    const popularTags = Array.isArray(data.popularTags) ? data.popularTags : [];

    await this.db.query(
      `INSERT INTO \`subcategories\` (\`id\`, \`category_id\`, \`name\`, \`slug\`, \`description\`, \`icon\`, \`image\`, \`display_order\`, \`popular_tags\`, \`is_active\`)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [id, categoryId, name, slug, description, icon, image, displayOrder, JSON.stringify(popularTags)]
    );

    return (await this.findSubcategoryBySlug(slug))!;
  }

  async updateCategory(id: string, data: Partial<Category>): Promise<Category | undefined> {
    const fields: string[] = [];
    const params: any[] = [];

    if (data.name !== undefined) {
      fields.push('`name` = ?');
      params.push(data.name);
    }
    if (data.slug !== undefined) {
      fields.push('`slug` = ?');
      params.push(data.slug);
    }
    if (data.description !== undefined) {
      fields.push('`description` = ?');
      params.push(data.description);
    }
    if (data.icon !== undefined) {
      fields.push('`icon` = ?');
      params.push(data.icon);
    }
    if (data.image !== undefined) {
      fields.push('`image` = ?');
      params.push(data.image);
    }
    if (data.displayOrder !== undefined) {
      fields.push('`display_order` = ?');
      params.push(data.displayOrder);
    }
    if (data.isActive !== undefined) {
      fields.push('`is_active` = ?');
      params.push(data.isActive ? 1 : 0);
    }
    if (data.subcategories !== undefined) {
      fields.push('`subcategories` = ?');
      params.push(JSON.stringify(data.subcategories));
    }

    if (fields.length > 0) {
      params.push(id);
      await this.db.query(`UPDATE \`categories\` SET ${fields.join(', ')} WHERE \`id\` = ?`, params);
    }

    return this.findBySlug(id);
  }

  async updateSubcategory(id: string, data: Partial<Subcategory>): Promise<Subcategory | undefined> {
    const fields: string[] = [];
    const params: any[] = [];

    if (data.categoryId !== undefined) {
      fields.push('`category_id` = ?');
      params.push(data.categoryId);
    }
    if (data.name !== undefined) {
      fields.push('`name` = ?');
      params.push(data.name);
    }
    if (data.slug !== undefined) {
      fields.push('`slug` = ?');
      params.push(data.slug);
    }
    if (data.description !== undefined) {
      fields.push('`description` = ?');
      params.push(data.description);
    }
    if (data.icon !== undefined) {
      fields.push('`icon` = ?');
      params.push(data.icon);
    }
    if (data.image !== undefined) {
      fields.push('`image` = ?');
      params.push(data.image);
    }
    if (data.displayOrder !== undefined) {
      fields.push('`display_order` = ?');
      params.push(data.displayOrder);
    }
    if (data.popularTags !== undefined) {
      fields.push('`popular_tags` = ?');
      params.push(JSON.stringify(data.popularTags));
    }
    if (data.isActive !== undefined) {
      fields.push('`is_active` = ?');
      params.push(data.isActive ? 1 : 0);
    }

    if (fields.length > 0) {
      params.push(id);
      await this.db.query(`UPDATE \`subcategories\` SET ${fields.join(', ')} WHERE \`id\` = ?`, params);
    }

    return this.findSubcategoryBySlug(id);
  }

  async deleteCategory(id: string): Promise<boolean> {
    await this.db.query('DELETE FROM `categories` WHERE `id` = ?', [id]);
    return true;
  }

  async deleteSubcategory(id: string): Promise<boolean> {
    await this.db.query('DELETE FROM `subcategories` WHERE `id` = ?', [id]);
    return true;
  }

  async seed(): Promise<{ categoriesCount: number; subcategoriesCount: number }> {
    return this.db.seedCategoriesAndSubcategories();
  }
}
