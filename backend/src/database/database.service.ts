import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import * as mysql from 'mysql2/promise';
import { INITIAL_CATEGORIES_DATA } from '../categories/categories.data';
import {
  INITIAL_SITE_SECTIONS,
  INITIAL_EVENT_TYPES,
  INITIAL_POPULAR_LOCATIONS,
  INITIAL_CATEGORY_TABS,
} from '../content/content.data';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private pool: mysql.Pool;

  async onModuleInit() {
    await this.initPool();
    await this.runMigrations();
  }

  async onModuleDestroy() {
    if (this.pool) {
      await this.pool.end();
    }
  }

  private async initPool() {
    // 1. Ensure planzoo database exists
    const rootConn = await mysql.createConnection({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
    });

    await rootConn.query('CREATE DATABASE IF NOT EXISTS `planzoo` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;');
    try {
      await rootConn.query('SET GLOBAL max_allowed_packet = 67108864;');
    } catch (e) {
      console.warn('Could not set max_allowed_packet:', e);
    }
    await rootConn.end();

    // 2. Create connection pool to planzoo
    this.pool = mysql.createPool({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'planzoo',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });

    console.log('✅ Connected to MySQL database "planzoo"');
  }

  async query<T = any>(sql: string, params?: any[]): Promise<T[]> {
    const [rows] = await this.pool.query(sql, params);
    return rows as T[];
  }

  async execute(sql: string, params?: any[]): Promise<any> {
    const [result] = await this.pool.execute(sql, params);
    return result;
  }

  private async runMigrations() {
    // Categories table
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS \`categories\` (
        \`id\` VARCHAR(64) PRIMARY KEY,
        \`name\` VARCHAR(128) NOT NULL,
        \`slug\` VARCHAR(128) NOT NULL UNIQUE,
        \`description\` TEXT,
        \`icon\` VARCHAR(64),
        \`image\` TEXT,
        \`item_count\` INT DEFAULT 0,
        \`display_order\` INT DEFAULT 0,
        \`is_active\` BOOLEAN DEFAULT TRUE,
        \`subcategories\` JSON,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);


    // Ensure display_order and is_active columns exist on categories if created earlier
    try {
      const [orderCols]: any = await this.pool.query("SHOW COLUMNS FROM `categories` LIKE 'display_order'");
      if (!orderCols || orderCols.length === 0) {
        await this.pool.query("ALTER TABLE `categories` ADD COLUMN `display_order` INT DEFAULT 0 AFTER `item_count`");
      }
      const [activeCols]: any = await this.pool.query("SHOW COLUMNS FROM `categories` LIKE 'is_active'");
      if (!activeCols || activeCols.length === 0) {
        await this.pool.query("ALTER TABLE `categories` ADD COLUMN `is_active` BOOLEAN DEFAULT TRUE AFTER `display_order`");
      }
      const [updatedCols]: any = await this.pool.query("SHOW COLUMNS FROM `categories` LIKE 'updated_at'");
      if (!updatedCols || updatedCols.length === 0) {
        await this.pool.query("ALTER TABLE `categories` ADD COLUMN `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER `created_at`");
      }
    } catch {
      // Ignore if columns already exist
    }

    // Subcategories table
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS \`subcategories\` (
        \`id\` VARCHAR(64) PRIMARY KEY,
        \`category_id\` VARCHAR(64) NOT NULL,
        \`name\` VARCHAR(191) NOT NULL,
        \`slug\` VARCHAR(191) NOT NULL,
        \`description\` TEXT,
        \`icon\` VARCHAR(64),
        \`image\` TEXT,
        \`item_count\` INT DEFAULT 0,
        \`display_order\` INT DEFAULT 0,
        \`popular_tags\` JSON,
        \`is_active\` BOOLEAN DEFAULT TRUE,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_category_id (\`category_id\`),
        INDEX idx_slug (\`slug\`),
        FOREIGN KEY (\`category_id\`) REFERENCES \`categories\`(\`id\`) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);


    // States table
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS \`states\` (
        \`id\` VARCHAR(64) PRIMARY KEY,
        \`name\` VARCHAR(128) NOT NULL,
        \`code\` VARCHAR(10) NOT NULL UNIQUE,
        \`type\` VARCHAR(32) DEFAULT 'State',
        \`capital\` VARCHAR(128),
        \`display_order\` INT DEFAULT 0,
        \`is_active\` BOOLEAN DEFAULT TRUE,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_state_name (\`name\`),
        INDEX idx_state_code (\`code\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);


    // Cities table
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS \`cities\` (
        \`id\` VARCHAR(64) PRIMARY KEY,
        \`state_id\` VARCHAR(64) NOT NULL,
        \`name\` VARCHAR(128) NOT NULL,
        \`state_name\` VARCHAR(128) NOT NULL,
        \`slug\` VARCHAR(128) NOT NULL,
        \`tier\` VARCHAR(32) DEFAULT 'Tier 2',
        \`is_popular\` BOOLEAN DEFAULT FALSE,
        \`display_order\` INT DEFAULT 0,
        \`is_active\` BOOLEAN DEFAULT TRUE,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_state_id (\`state_id\`),
        INDEX idx_name (\`name\`),
        INDEX idx_slug (\`slug\`),
        INDEX idx_is_popular (\`is_popular\`),
        FOREIGN KEY (\`state_id\`) REFERENCES \`states\`(\`id\`) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);


    // Vendors table
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS \`vendors\` (
        \`id\` VARCHAR(64) PRIMARY KEY,
        \`name\` VARCHAR(191) NOT NULL,
        \`business_owner\` VARCHAR(191) DEFAULT NULL,
        \`category\` VARCHAR(128) NOT NULL,
        \`subcategory\` VARCHAR(128) NOT NULL,
        \`cover_image\` TEXT,
        \`images\` JSON,
        \`logo\` TEXT,
        \`rating\` DECIMAL(3,2) DEFAULT 5.0,
        \`review_count\` INT DEFAULT 0,
        \`starting_price\` INT NOT NULL,
        \`price_unit\` VARCHAR(64) DEFAULT 'per event',
        \`city\` VARCHAR(128),
        \`area\` VARCHAR(191),
        \`distance\` VARCHAR(64),
        \`verified\` BOOLEAN DEFAULT TRUE,
        \`featured\` BOOLEAN DEFAULT FALSE,
        \`badge\` VARCHAR(128),
        \`about\` TEXT,
        \`services\` JSON,
        \`packages\` JSON,
        \`amenities\` JSON,
        \`policies\` JSON,
        \`faqs\` JSON,
        \`portfolio\` JSON,
        \`availability\` JSON,
        \`contact_email\` VARCHAR(191),
        \`contact_phone\` VARCHAR(64),
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);


    // Ensure business_owner column exists on vendors table so admin can easily identify vendor owners with services
    try {
      const [ownerCols]: any = await this.pool.query("SHOW COLUMNS FROM `vendors` LIKE 'business_owner'");
      if (!ownerCols || ownerCols.length === 0) {
        await this.pool.query("ALTER TABLE `vendors` ADD COLUMN `business_owner` VARCHAR(191) DEFAULT NULL AFTER `name`");
        console.log('✅ Added business_owner column to vendors table');
      }

      // Ensure pincode column exists on vendors table for hyper-local delivery & search
      const [pinCols]: any = await this.pool.query("SHOW COLUMNS FROM `vendors` LIKE 'pincode'");
      if (!pinCols || pinCols.length === 0) {
        await this.pool.query("ALTER TABLE `vendors` ADD COLUMN `pincode` VARCHAR(10) DEFAULT NULL AFTER `area`");
        console.log('✅ Added pincode column to vendors table');
      }

      // Ensure subcategory can be NULL when not explicitly registered by vendor
      await this.pool.query("ALTER TABLE `vendors` MODIFY COLUMN `subcategory` VARCHAR(128) DEFAULT NULL");

      // Ensure columns supporting base64 images and large content use LONGTEXT
      await this.pool.query("ALTER TABLE `vendors` MODIFY COLUMN `cover_image` LONGTEXT");
      await this.pool.query("ALTER TABLE `vendors` MODIFY COLUMN `logo` LONGTEXT");
      await this.pool.query("ALTER TABLE `vendors` MODIFY COLUMN `about` LONGTEXT");

      // Ensure subscription columns exist on vendors table
      const [subPlanCols]: any = await this.pool.query("SHOW COLUMNS FROM `vendors` LIKE 'subscription_plan'");
      if (!subPlanCols || subPlanCols.length === 0) {
        await this.pool.query("ALTER TABLE `vendors` ADD COLUMN `subscription_plan` VARCHAR(64) DEFAULT NULL");
      }
      const [subStatusCols]: any = await this.pool.query("SHOW COLUMNS FROM `vendors` LIKE 'subscription_status'");
      if (!subStatusCols || subStatusCols.length === 0) {
        await this.pool.query("ALTER TABLE `vendors` ADD COLUMN `subscription_status` VARCHAR(32) DEFAULT 'inactive'");
      }
      const [subAmountCols]: any = await this.pool.query("SHOW COLUMNS FROM `vendors` LIKE 'subscription_amount'");
      if (!subAmountCols || subAmountCols.length === 0) {
        await this.pool.query("ALTER TABLE `vendors` ADD COLUMN `subscription_amount` DECIMAL(10,2) DEFAULT NULL");
      }
      const [subStartCols]: any = await this.pool.query("SHOW COLUMNS FROM `vendors` LIKE 'subscription_start_date'");
      if (!subStartCols || subStartCols.length === 0) {
        await this.pool.query("ALTER TABLE `vendors` ADD COLUMN `subscription_start_date` DATETIME DEFAULT NULL");
      }
      const [subExpiryCols]: any = await this.pool.query("SHOW COLUMNS FROM `vendors` LIKE 'subscription_expires_at'");
      if (!subExpiryCols || subExpiryCols.length === 0) {
        await this.pool.query("ALTER TABLE `vendors` ADD COLUMN `subscription_expires_at` DATETIME DEFAULT NULL");
      }
    } catch (e: any) {
      console.warn('Migration warning for business_owner:', e?.message || e);
    }

    // Vendor Packages / Subservices table (dedicated relational storage)
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS \`vendor_packages\` (
        \`id\` VARCHAR(64) PRIMARY KEY,
        \`vendor_id\` VARCHAR(64) NOT NULL,
        \`name\` VARCHAR(191) NOT NULL,
        \`price\` INT NOT NULL DEFAULT 0,
        \`description\` TEXT,
        \`popular\` BOOLEAN DEFAULT FALSE,
        \`features\` JSON,
        \`media\` JSON,
        \`images\` JSON,
        \`video\` TEXT,
        \`is_live\` BOOLEAN DEFAULT FALSE,
        \`display_order\` INT DEFAULT 0,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_pkg_vendor_id (\`vendor_id\`),
        INDEX idx_pkg_is_live (\`is_live\`),
        FOREIGN KEY (\`vendor_id\`) REFERENCES \`vendors\`(\`id\`) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Ensure vendor_packages supports large descriptions and media
    try {
      await this.pool.query("ALTER TABLE `vendor_packages` MODIFY COLUMN `description` LONGTEXT");
      await this.pool.query("ALTER TABLE `vendor_packages` MODIFY COLUMN `video` LONGTEXT");
    } catch (e: any) {
      console.warn('Migration warning for vendor_packages LONGTEXT:', e?.message || e);
    }

    // Auto-migrate legacy packages from vendors.packages JSON into vendor_packages table
    try {
      const [legacyVendors]: any = await this.pool.query(
        "SELECT `id`, `packages` FROM `vendors` WHERE `packages` IS NOT NULL AND `packages` != '' AND `packages` != '[]'"
      );
      if (Array.isArray(legacyVendors) && legacyVendors.length > 0) {
        for (const row of legacyVendors) {
          let pkgs: any[] = [];
          if (typeof row.packages === 'string') {
            try { pkgs = JSON.parse(row.packages); } catch {}
          } else if (Array.isArray(row.packages)) {
            pkgs = row.packages;
          }

          if (Array.isArray(pkgs)) {
            for (let i = 0; i < pkgs.length; i++) {
              const p = pkgs[i];
              if (!p || !p.id) continue;
              await this.pool.query(
                `INSERT INTO \`vendor_packages\` (
                  \`id\`, \`vendor_id\`, \`name\`, \`price\`, \`description\`, \`popular\`,
                  \`features\`, \`media\`, \`images\`, \`video\`, \`is_live\`, \`display_order\`
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE
                  \`name\` = VALUES(\`name\`),
                  \`price\` = VALUES(\`price\`),
                  \`description\` = VALUES(\`description\`),
                  \`popular\` = VALUES(\`popular\`),
                  \`features\` = VALUES(\`features\`),
                  \`media\` = VALUES(\`media\`),
                  \`images\` = VALUES(\`images\`),
                  \`video\` = VALUES(\`video\`),
                  \`is_live\` = VALUES(\`is_live\`),
                  \`display_order\` = VALUES(\`display_order\`)`,
                [
                  p.id,
                  row.id,
                  p.name || 'Package',
                  Number(p.price) || 0,
                  p.description || '',
                  p.popular ? 1 : 0,
                  JSON.stringify(Array.isArray(p.features) ? p.features : []),
                  JSON.stringify(Array.isArray(p.media) ? p.media : []),
                  JSON.stringify(Array.isArray(p.images) ? p.images : []),
                  p.video || '',
                  p.isLive ? 1 : 0,
                  i,
                ]
              );
            }
          }
        }
        await this.pool.query("UPDATE `vendors` SET `packages` = NULL WHERE `packages` IS NOT NULL");
        console.log('✅ Migrated legacy packages to vendor_packages table and cleared vendors JSON column');
      }
    } catch (e: any) {
      console.warn('Package migration notice:', e?.message || e);
    }

    // Events table
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS \`events\` (
        \`id\` VARCHAR(64) PRIMARY KEY,
        \`user_id\` VARCHAR(64) NOT NULL,
        \`title\` VARCHAR(191) NOT NULL,
        \`event_type\` VARCHAR(128) NOT NULL,
        \`event_date\` DATE,
        \`location\` VARCHAR(191),
        \`guest_count\` INT DEFAULT 100,
        \`budget\` INT DEFAULT 500000,
        \`spent\` INT DEFAULT 0,
        \`remaining\` INT DEFAULT 500000,
        \`pending_payments\` INT DEFAULT 0,
        \`vendors_booked\` INT DEFAULT 0,
        \`tasks_completed\` INT DEFAULT 0,
        \`total_tasks\` INT DEFAULT 0,
        \`booked_vendor_ids\` JSON,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);


    // Event Tasks table
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS \`event_tasks\` (
        \`id\` VARCHAR(64) PRIMARY KEY,
        \`event_id\` VARCHAR(64) NOT NULL,
        \`title\` VARCHAR(191) NOT NULL,
        \`category\` VARCHAR(128),
        \`due_date\` VARCHAR(64),
        \`completed\` BOOLEAN DEFAULT FALSE,
        \`assigned_vendor\` VARCHAR(191),
        \`cost\` INT DEFAULT 0,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_event_id (\`event_id\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);


    // Bookings table
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS \`bookings\` (
        \`id\` VARCHAR(64) PRIMARY KEY,
        \`booking_code\` VARCHAR(64) NOT NULL,
        \`customer_id\` VARCHAR(64) NOT NULL,
        \`customer_name\` VARCHAR(191) NOT NULL,
        \`customer_email\` VARCHAR(191),
        \`customer_phone\` VARCHAR(64),
        \`vendor_id\` VARCHAR(64) NOT NULL,
        \`vendor_name\` VARCHAR(191) NOT NULL,
        \`vendor_image\` TEXT,
        \`vendor_category\` VARCHAR(128),
        \`service_title\` VARCHAR(191),
        \`package_selected\` JSON,
        \`event_date\` VARCHAR(64),
        \`time_slot\` VARCHAR(64),
        \`location\` VARCHAR(191),
        \`guest_count\` INT DEFAULT 100,
        \`special_requirements\` TEXT,
        \`add_ons\` JSON,
        \`base_price\` DECIMAL(12,2) DEFAULT 0,
        \`add_on_total\` DECIMAL(12,2) DEFAULT 0,
        \`tax\` DECIMAL(12,2) DEFAULT 0,
        \`discount\` DECIMAL(12,2) DEFAULT 0,
        \`total_amount\` DECIMAL(12,2) DEFAULT 0,
        \`advance_paid\` DECIMAL(12,2) DEFAULT 0,
        \`remaining_due\` DECIMAL(12,2) DEFAULT 0,
        \`payment_status\` VARCHAR(64) DEFAULT 'pending',
        \`booking_status\` VARCHAR(64) DEFAULT 'confirmed',
        \`event_id\` VARCHAR(64),
        \`event_name\` VARCHAR(191),
        \`invoice_number\` VARCHAR(64),
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX \`idx_bookings_customer\` (\`customer_id\`),
        INDEX \`idx_bookings_vendor\` (\`vendor_id\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Payment Transactions table
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS \`payment_transactions\` (
        \`id\` VARCHAR(64) PRIMARY KEY,
        \`transaction_id\` VARCHAR(64) NOT NULL,
        \`booking_id\` VARCHAR(64),
        \`booking_code\` VARCHAR(64),
        \`vendor_name\` VARCHAR(191),
        \`amount\` DECIMAL(12,2) NOT NULL DEFAULT 0,
        \`method\` VARCHAR(64) DEFAULT 'upi',
        \`status\` VARCHAR(64) DEFAULT 'completed',
        \`type\` VARCHAR(64) DEFAULT 'advance',
        \`receipt_number\` VARCHAR(64),
        \`date\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX \`idx_txn_booking\` (\`booking_id\`),
        INDEX \`idx_txn_code\` (\`booking_code\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Ensure legacy quotes table is dropped
    await this.pool.query('DROP TABLE IF EXISTS `quotes`;');

    // Reviews table
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS \`reviews\` (
        \`id\` VARCHAR(64) PRIMARY KEY,
        \`vendor_id\` VARCHAR(64) NOT NULL,
        \`customer_name\` VARCHAR(191) NOT NULL,
        \`customer_avatar\` TEXT,
        \`booking_id\` VARCHAR(64),
        \`rating\` DECIMAL(3,2) NOT NULL,
        \`ratings\` JSON,
        \`comment\` TEXT,
        \`event_type\` VARCHAR(128),
        \`event_date\` VARCHAR(64),
        \`photos\` JSON,
        \`verified_booking\` BOOLEAN DEFAULT TRUE,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_vendor (\`vendor_id\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);


    // Chat Threads table
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS \`chat_threads\` (
        \`id\` VARCHAR(64) PRIMARY KEY,
        \`vendor_id\` VARCHAR(64) NOT NULL,
        \`vendor_name\` VARCHAR(191) NOT NULL,
        \`vendor_logo\` TEXT,
        \`vendor_category\` VARCHAR(128),
        \`customer_id\` VARCHAR(64) DEFAULT NULL,
        \`customer_name\` VARCHAR(191) DEFAULT 'Customer',
        \`customer_phone\` VARCHAR(64) DEFAULT NULL,
        \`customer_email\` VARCHAR(191) DEFAULT NULL,
        \`customer_avatar\` TEXT DEFAULT NULL,
        \`verified\` BOOLEAN DEFAULT TRUE,
        \`last_message\` TEXT,
        \`last_message_time\` VARCHAR(64),
        \`unread_count\` INT DEFAULT 0,
        \`vendor_unread_count\` INT DEFAULT 0,
        \`customer_unread_count\` INT DEFAULT 0,
        \`online\` BOOLEAN DEFAULT TRUE,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Ensure customer columns exist in chat_threads
    try {
      const [colCust]: any = await this.pool.query("SHOW COLUMNS FROM \`chat_threads\` LIKE 'customer_name'");
      if (!colCust || colCust.length === 0) {
        await this.pool.query("ALTER TABLE \`chat_threads\` ADD COLUMN \`customer_id\` VARCHAR(64) DEFAULT NULL, ADD COLUMN \`customer_name\` VARCHAR(191) DEFAULT 'Customer', ADD COLUMN \`customer_phone\` VARCHAR(64) DEFAULT NULL, ADD COLUMN \`customer_email\` VARCHAR(191) DEFAULT NULL, ADD COLUMN \`customer_avatar\` TEXT DEFAULT NULL, ADD COLUMN \`vendor_unread_count\` INT DEFAULT 0, ADD COLUMN \`customer_unread_count\` INT DEFAULT 0;");
      }
    } catch {}


    // Ensure wishlist table is dropped
    await this.pool.query('DROP TABLE IF EXISTS `wishlist`;');

    // Notifications table
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS \`notifications\` (
        \`id\` VARCHAR(64) PRIMARY KEY,
        \`user_id\` VARCHAR(64) NOT NULL,
        \`title\` VARCHAR(191) NOT NULL,
        \`message\` TEXT,
        \`type\` VARCHAR(64),
        \`timestamp\` VARCHAR(64),
        \`is_read\` BOOLEAN DEFAULT FALSE,
        \`link\` VARCHAR(191),
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);


    // Users table
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS \`users\` (
        \`id\` VARCHAR(64) PRIMARY KEY,
        \`name\` VARCHAR(191) NOT NULL,
        \`email\` VARCHAR(191) NOT NULL UNIQUE,
        \`password\` VARCHAR(255) DEFAULT NULL,
        \`role\` VARCHAR(64) NOT NULL DEFAULT 'customer',
        \`phone\` VARCHAR(64),
        \`avatar\` TEXT,
        \`address\` TEXT,
        \`city\` VARCHAR(128),
        \`saved_coupons\` JSON,
        \`preferences\` JSON,
        \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);


    // Ensure role column exists if table was previously created without it
    try {
      const [cols]: any = await this.pool.query("SHOW COLUMNS FROM `users` LIKE 'role'");
      if (!cols || cols.length === 0) {
        await this.pool.query("ALTER TABLE `users` ADD COLUMN `role` VARCHAR(64) NOT NULL DEFAULT 'customer' AFTER `email`");
      }
      const [passCols]: any = await this.pool.query("SHOW COLUMNS FROM `users` LIKE 'password'");
      if (!passCols || passCols.length === 0) {
        await this.pool.query("ALTER TABLE `users` ADD COLUMN `password` VARCHAR(255) DEFAULT NULL AFTER `email`");
      }
      const [apCols]: any = await this.pool.query("SHOW COLUMNS FROM `users` LIKE 'active_portal'");
      if (!apCols || apCols.length === 0) {
        await this.pool.query("ALTER TABLE `users` ADD COLUMN `active_portal` VARCHAR(32) DEFAULT NULL AFTER `role`");
      }
      const [aptCols]: any = await this.pool.query("SHOW COLUMNS FROM `users` LIKE 'active_portal_token'");
      if (!aptCols || aptCols.length === 0) {
        await this.pool.query("ALTER TABLE `users` ADD COLUMN `active_portal_token` VARCHAR(128) DEFAULT NULL AFTER `active_portal`");
      }
      const [statusCols]: any = await this.pool.query("SHOW COLUMNS FROM `users` LIKE 'status'");
      if (!statusCols || statusCols.length === 0) {
        await this.pool.query("ALTER TABLE `users` ADD COLUMN `status` VARCHAR(32) NOT NULL DEFAULT 'active', ADD COLUMN `is_suspended` TINYINT(1) NOT NULL DEFAULT 0, ADD COLUMN `suspended_at` TIMESTAMP NULL DEFAULT NULL, ADD COLUMN `suspension_reason` TEXT NULL DEFAULT NULL");
      }
      // Ensure wallet_balance and loyalty_points columns are dropped permanently
      const [wb]: any = await this.pool.query("SHOW COLUMNS FROM `users` LIKE 'wallet_balance'");
      if (wb && wb.length > 0) {
        await this.pool.query("ALTER TABLE `users` DROP COLUMN `wallet_balance`");
      }
      const [lp]: any = await this.pool.query("SHOW COLUMNS FROM `users` LIKE 'loyalty_points'");
      if (lp && lp.length > 0) {
        await this.pool.query("ALTER TABLE `users` DROP COLUMN `loyalty_points`");
      }
    } catch {
      // ignore if already present
    }

    // Site Sections (Hero, Section Headings, Banners)
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS \`site_sections\` (
        \`id\` VARCHAR(64) PRIMARY KEY,
        \`section_key\` VARCHAR(64) NOT NULL UNIQUE,
        \`title\` VARCHAR(255) NOT NULL,
        \`subtitle\` TEXT,
        \`badge\` VARCHAR(128),
        \`image_url\` TEXT,
        \`metadata\` JSON,
        \`is_active\` BOOLEAN DEFAULT TRUE,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);


    // Event Types Presets (Wedding, Birthday, Corporate, etc.)
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS \`event_types\` (
        \`id\` VARCHAR(64) PRIMARY KEY,
        \`name\` VARCHAR(128) NOT NULL,
        \`slug\` VARCHAR(128) NOT NULL UNIQUE,
        \`default_guest_count\` INT DEFAULT 100,
        \`default_budget\` INT DEFAULT 500000,
        \`icon\` VARCHAR(64),
        \`display_order\` INT DEFAULT 0,
        \`is_active\` BOOLEAN DEFAULT TRUE,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);


    // Popular Locations & Pincodes
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS \`popular_locations\` (
        \`id\` VARCHAR(64) PRIMARY KEY,
        \`pincode\` VARCHAR(10) NOT NULL UNIQUE,
        \`city\` VARCHAR(128) NOT NULL,
        \`state\` VARCHAR(128) NOT NULL,
        \`is_default\` BOOLEAN DEFAULT FALSE,
        \`display_order\` INT DEFAULT 0,
        \`is_active\` BOOLEAN DEFAULT TRUE,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);


    // Category Tabs ("Find Exactly What You Need" & Navigation Strips)
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS \`category_tabs\` (
        \`id\` VARCHAR(64) PRIMARY KEY,
        \`name\` VARCHAR(128) NOT NULL,
        \`category_id\` VARCHAR(64),
        \`category_filter\` VARCHAR(64),
        \`href\` VARCHAR(255) NOT NULL,
        \`icon_type\` VARCHAR(64),
        \`banner_badge\` VARCHAR(64),
        \`display_order\` INT DEFAULT 0,
        \`is_active\` BOOLEAN DEFAULT TRUE,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Vendor Visits & Page Analytics ("Visit Count" tracking for Day, Month, and Overall)
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS \`vendor_visits\` (
        \`id\` VARCHAR(64) PRIMARY KEY,
        \`vendor_id\` VARCHAR(64) NOT NULL,
        \`visitor_id\` VARCHAR(64),
        \`visitor_name\` VARCHAR(191),
        \`page_url\` VARCHAR(255),
        \`subservice_id\` VARCHAR(64),
        \`subservice_name\` VARCHAR(191),
        \`city\` VARCHAR(128) DEFAULT 'Bhilai',
        \`referrer\` VARCHAR(255) DEFAULT 'Direct / Search',
        \`device\` VARCHAR(64) DEFAULT 'Desktop',
        \`ip_address\` VARCHAR(64),
        \`visited_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX \`idx_vendor_visits_vendor_id\` (\`vendor_id\`),
        INDEX \`idx_vendor_visits_visited_at\` (\`visited_at\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Vendor Leads tracking (chat, whatsapp, call)
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS \`vendor_leads\` (
        \`id\` VARCHAR(64) PRIMARY KEY,
        \`vendor_id\` VARCHAR(64) NOT NULL,
        \`vendor_name\` VARCHAR(191),
        \`customer_id\` VARCHAR(64),
        \`customer_name\` VARCHAR(191),
        \`customer_phone\` VARCHAR(64),
        \`customer_email\` VARCHAR(191),
        \`type\` VARCHAR(64) NOT NULL,
        \`subservice_id\` VARCHAR(64),
        \`subservice_name\` VARCHAR(191),
        \`notes\` TEXT,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX \`idx_vendor_leads_vendor_id\` (\`vendor_id\`),
        INDEX \`idx_vendor_leads_type\` (\`type\`),
        INDEX \`idx_vendor_leads_created_at\` (\`created_at\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Vendor Subscriptions table
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS \`vendor_subscriptions\` (
        \`id\` VARCHAR(64) PRIMARY KEY,
        \`vendor_id\` VARCHAR(64) NOT NULL,
        \`plan_duration\` VARCHAR(32) NOT NULL,
        \`amount\` DECIMAL(10,2) NOT NULL,
        \`payment_method\` VARCHAR(64) DEFAULT 'UPI',
        \`transaction_id\` VARCHAR(64) NOT NULL,
        \`status\` VARCHAR(32) DEFAULT 'completed',
        \`start_date\` DATETIME NOT NULL,
        \`expires_at\` DATETIME NOT NULL,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX \`idx_vendor_sub\` (\`vendor_id\`),
        INDEX \`idx_vendor_sub_created\` (\`created_at\`),
        FOREIGN KEY (\`vendor_id\`) REFERENCES \`vendors\`(\`id\`) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Subscription Plans table
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS \`subscription_plans\` (
        \`id\` VARCHAR(64) PRIMARY KEY,
        \`name\` VARCHAR(128) NOT NULL,
        \`subtitle\` VARCHAR(255) NULL,
        \`monthly_price\` DECIMAL(10,2) NOT NULL,
        \`six_month_discount_percent\` INT NOT NULL DEFAULT 10,
        \`six_month_price\` DECIMAL(10,2) NOT NULL,
        \`yearly_discount_percent\` INT NOT NULL DEFAULT 20,
        \`yearly_price\` DECIMAL(10,2) NOT NULL,
        \`is_popular\` TINYINT(1) NOT NULL DEFAULT 0,
        \`features\` LONGTEXT NOT NULL,
        \`display_order\` INT NOT NULL DEFAULT 0,
        \`is_active\` TINYINT(1) NOT NULL DEFAULT 1,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Vendor Queries / Support Tickets table
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS \`vendor_queries\` (
        \`id\` VARCHAR(64) PRIMARY KEY,
        \`ticket_code\` VARCHAR(32) NOT NULL,
        \`vendor_user_id\` VARCHAR(64) DEFAULT NULL,
        \`vendor_name\` VARCHAR(191) DEFAULT NULL,
        \`vendor_email\` VARCHAR(191) DEFAULT NULL,
        \`vendor_phone\` VARCHAR(64) DEFAULT NULL,
        \`service_name\` VARCHAR(191) DEFAULT NULL,
        \`category\` VARCHAR(128) DEFAULT 'General Query',
        \`subject\` VARCHAR(255) DEFAULT NULL,
        \`query_text\` TEXT NOT NULL,
        \`status\` VARCHAR(32) NOT NULL DEFAULT 'open',
        \`admin_reply\` TEXT DEFAULT NULL,
        \`replied_at\` DATETIME DEFAULT NULL,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX \`idx_vq_vendor_user\` (\`vendor_user_id\`),
        INDEX \`idx_vq_vendor_email\` (\`vendor_email\`),
        INDEX \`idx_vq_status\` (\`status\`),
        INDEX \`idx_vq_created\` (\`created_at\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Seed subscription plans if empty
    try {
      await this.seedSubscriptionPlans();
    } catch (e: any) {
      console.error('Error seeding subscription plans:', e?.message || e);
    }

    // Seed and sync categories and subcategories
    try {
      await this.seedCategoriesAndSubcategories();
    } catch (e: any) {
      console.error('Error seeding categories/subcategories:', e?.message || e);
    }

    // Seed and sync site content (Sections, Event Types, Locations, Category Tabs)
    try {
      await this.seedSiteContent();
    } catch (e: any) {
      console.error('Error seeding site content:', e?.message || e);
    }
  }

  async seedCategoriesAndSubcategories(): Promise<{ categoriesCount: number; subcategoriesCount: number }> {
    // Check if categories are already in database - NEVER overwrite user modifications!
    try {
      const [existingCats]: any = await this.pool.query('SELECT COUNT(*) as count FROM `categories`');
      if (existingCats && existingCats[0]?.count > 0) {
        console.log(`✅ Categories already present in database (${existingCats[0].count} records found) — preserving user edits`);
        return { categoriesCount: existingCats[0].count, subcategoriesCount: 0 };
      }
    } catch {
      // Table might not exist yet; proceed with initial seed
    }

    let catCount = 0;
    let subCount = 0;

    for (const cat of INITIAL_CATEGORIES_DATA) {
      const subcatNames = cat.subcategories.map((s) => s.name);
      await this.pool.query(
        `INSERT INTO \`categories\` (\`id\`, \`name\`, \`slug\`, \`description\`, \`icon\`, \`image\`, \`display_order\`, \`is_active\`, \`subcategories\`)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
         ON DUPLICATE KEY UPDATE
           \`name\` = VALUES(\`name\`),
           \`description\` = VALUES(\`description\`),
           \`icon\` = VALUES(\`icon\`),
           \`image\` = VALUES(\`image\`),
           \`display_order\` = VALUES(\`display_order\`),
           \`subcategories\` = VALUES(\`subcategories\`),
           \`is_active\` = 1`,
        [
          cat.id,
          cat.name,
          cat.slug,
          cat.description,
          cat.icon,
          cat.image,
          cat.displayOrder,
          JSON.stringify(subcatNames),
        ]
      );
      catCount++;

      for (const sub of cat.subcategories) {
        await this.pool.query(
          `INSERT INTO \`subcategories\` (\`id\`, \`category_id\`, \`name\`, \`slug\`, \`description\`, \`icon\`, \`image\`, \`display_order\`, \`popular_tags\`, \`is_active\`)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
           ON DUPLICATE KEY UPDATE
             \`category_id\` = VALUES(\`category_id\`),
             \`name\` = VALUES(\`name\`),
             \`description\` = VALUES(\`description\`),
             \`icon\` = VALUES(\`icon\`),
             \`image\` = VALUES(\`image\`),
             \`display_order\` = VALUES(\`display_order\`),
             \`popular_tags\` = VALUES(\`popular_tags\`),
             \`is_active\` = 1`,
          [
            sub.id,
            cat.id,
            sub.name,
            sub.slug,
            sub.description,
            sub.icon,
            sub.image || cat.image,
            sub.displayOrder,
            JSON.stringify(sub.popularTags || []),
          ]
        );
        subCount++;
      }
    }

    try {
      await this.pool.query("UPDATE `categories` SET `display_order` = 99 WHERE `id` = 'cat-other'");
    } catch {
      // Ignore if cat-other does not exist
    }

    console.log(`✅ Saved & seeded ${catCount} categories and ${subCount} subcategories into database`);
    return { categoriesCount: catCount, subcategoriesCount: subCount };
  }

  async seedSiteContent(): Promise<void> {
    // 1. Seed site sections
    for (const sec of INITIAL_SITE_SECTIONS) {
      await this.pool.query(
        `INSERT INTO \`site_sections\` (\`id\`, \`section_key\`, \`title\`, \`subtitle\`, \`badge\`, \`image_url\`, \`metadata\`, \`is_active\`)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           \`title\` = VALUES(\`title\`),
           \`subtitle\` = VALUES(\`subtitle\`),
           \`badge\` = VALUES(\`badge\`),
           \`image_url\` = VALUES(\`image_url\`),
           \`metadata\` = VALUES(\`metadata\`),
           \`is_active\` = VALUES(\`is_active\`)`,
        [
          sec.id,
          sec.section_key,
          sec.title,
          sec.subtitle,
          sec.badge || null,
          sec.image_url || null,
          sec.metadata ? JSON.stringify(sec.metadata) : null,
          sec.is_active ? 1 : 0,
        ]
      );
    }

    // 2. Seed event types
    for (const evt of INITIAL_EVENT_TYPES) {
      await this.pool.query(
        `INSERT INTO \`event_types\` (\`id\`, \`name\`, \`slug\`, \`default_guest_count\`, \`default_budget\`, \`icon\`, \`display_order\`, \`is_active\`)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE
           \`name\` = VALUES(\`name\`),
           \`default_guest_count\` = VALUES(\`default_guest_count\`),
           \`default_budget\` = VALUES(\`default_budget\`),
           \`icon\` = VALUES(\`icon\`),
           \`display_order\` = VALUES(\`display_order\`),
           \`is_active\` = 1`,
        [
          evt.id,
          evt.name,
          evt.slug,
          evt.default_guest_count,
          evt.default_budget,
          evt.icon,
          evt.display_order,
        ]
      );
    }

    // 3. Seed popular locations
    for (const loc of INITIAL_POPULAR_LOCATIONS) {
      await this.pool.query(
        `INSERT INTO \`popular_locations\` (\`id\`, \`pincode\`, \`city\`, \`state\`, \`is_default\`, \`display_order\`, \`is_active\`)
         VALUES (?, ?, ?, ?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE
           \`city\` = VALUES(\`city\`),
           \`state\` = VALUES(\`state\`),
           \`is_default\` = VALUES(\`is_default\`),
           \`display_order\` = VALUES(\`display_order\`),
           \`is_active\` = 1`,
        [
          loc.id,
          loc.pincode,
          loc.city,
          loc.state,
          loc.is_default ? 1 : 0,
          loc.display_order,
        ]
      );
    }

    // 4. Seed or sync category tabs with categories table
    try {
      const [existingTabs]: any = await this.pool.query('SELECT COUNT(*) as count FROM `category_tabs`');
      if (existingTabs && existingTabs[0]?.count > 0) {
        await this.pool.query(`
          UPDATE \`category_tabs\` ct
          JOIN \`categories\` c 
            ON (ct.category_filter = c.id OR ct.category_id = c.slug OR ct.id = c.slug OR ct.id = REPLACE(c.id, 'cat-', ''))
          SET ct.name = c.name, ct.display_order = c.display_order
        `);
        console.log('✅ Synchronized category_tabs names with categories table');
      } else {
        for (const tab of INITIAL_CATEGORY_TABS) {
          await this.pool.query(
            `INSERT INTO \`category_tabs\` (\`id\`, \`name\`, \`category_id\`, \`category_filter\`, \`href\`, \`icon_type\`, \`banner_badge\`, \`display_order\`, \`is_active\`)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
             ON DUPLICATE KEY UPDATE
               \`name\` = VALUES(\`name\`),
               \`category_id\` = VALUES(\`category_id\`),
               \`category_filter\` = VALUES(\`category_filter\`),
               \`href\` = VALUES(\`href\`),
               \`icon_type\` = VALUES(\`icon_type\`),
               \`banner_badge\` = VALUES(\`banner_badge\`),
               \`display_order\` = VALUES(\`display_order\`),
               \`is_active\` = 1`,
            [
              tab.id,
              tab.name,
              tab.category_id || null,
              tab.category_filter || null,
              tab.href,
              tab.icon_type || null,
              tab.banner_badge || null,
              tab.display_order,
            ]
          );
        }
      }
    } catch (e: any) {
      console.warn('Notice syncing category tabs:', e?.message || e);
    }

    console.log('✅ Seeded site content: site_sections, event_types, popular_locations, category_tabs into database');
  }

  async seedSubscriptionPlans(): Promise<void> {
    try {
      const [existing]: any = await this.pool.query('SELECT COUNT(*) as count FROM `subscription_plans`');
      if (existing && existing[0]?.count > 0) {
        return;
      }

      const defaultPlans = [
        [
          'starter',
          'Starter',
          'For individual and small vendors.',
          699.00,
          10,
          3774.00,
          20,
          6710.00,
          0,
          JSON.stringify([
            'One service listing with 1 sub-service',
            'Business profile',
            'Up to 5 service photos',
            'Contact enquiry visibility',
            'Basic listing visibility',
          ]),
          1,
          1,
        ],
        [
          'growth',
          'Growth',
          'For growing businesses.',
          999.00,
          10,
          5399.00,
          20,
          9599.00,
          1,
          JSON.stringify([
            'Up to 3 service listings with 3 sub-services',
            'Up to 15 photos',
            'Priority placement over Starter',
            'Enquiry and profile-view statistics',
            'Verified vendor badge (after verification)',
            'Customer reviews and ratings',
          ]),
          2,
          1,
        ],
        [
          'premium',
          'Premium',
          'For established businesses.',
          1499.00,
          10,
          8094.00,
          20,
          14390.00,
          0,
          JSON.stringify([
            'Up to 10 service listings with 10 sub-services',
            'Up to 30 photos',
            'Featured placement',
            'Higher search visibility',
            'Enquiry and performance analytics',
            'Premium vendor badge (subscription tier, not a verification badge)',
            'Promotional offers and profile highlights',
          ]),
          3,
          1,
        ],
      ];

      for (const p of defaultPlans) {
        await this.pool.query(
          `INSERT INTO \`subscription_plans\`
          (\`id\`, \`name\`, \`subtitle\`, \`monthly_price\`, \`six_month_discount_percent\`, \`six_month_price\`, \`yearly_discount_percent\`, \`yearly_price\`, \`is_popular\`, \`features\`, \`display_order\`, \`is_active\`)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          p
        );
      }
      console.log('✅ Seeded default subscription plans into database');
    } catch (err: any) {
      console.error('Error in seedSubscriptionPlans:', err?.message || err);
    }
  }
}
