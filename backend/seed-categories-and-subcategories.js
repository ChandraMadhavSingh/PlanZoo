const mysql = require('mysql2/promise');

async function main() {
  const conn = await mysql.createConnection({
    host: '127.0.0.1',
    port: 3306,
    user: 'root',
    password: '',
    database: 'planzoo',
  });

  console.log('Connected to MySQL planzoo database.');

  // 1. Ensure categories columns exist
  try {
    const [cols] = await conn.query("SHOW COLUMNS FROM `categories` LIKE 'display_order'");
    if (cols.length === 0) {
      await conn.query("ALTER TABLE `categories` ADD COLUMN `display_order` INT DEFAULT 0 AFTER `item_count`");
      console.log('Added display_order to categories');
    }
    const [actCols] = await conn.query("SHOW COLUMNS FROM `categories` LIKE 'is_active'");
    if (actCols.length === 0) {
      await conn.query("ALTER TABLE `categories` ADD COLUMN `is_active` BOOLEAN DEFAULT TRUE AFTER `display_order`");
      console.log('Added is_active to categories');
    }
  } catch (err) {
    console.warn('Categories column check note:', err.message);
  }

  // 2. Create subcategories table if not exists
  await conn.query(`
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
  console.log('Table `subcategories` ensured.');

  // 3. Import categories data
  const { INITIAL_CATEGORIES_DATA } = require('./dist/categories/categories.data.js');

  let catCount = 0;
  let subCount = 0;

  for (const cat of INITIAL_CATEGORIES_DATA) {
    const subcatNames = cat.subcategories.map((s) => s.name);
    await conn.query(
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
      await conn.query(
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

  await conn.query("UPDATE `categories` SET `display_order` = 99 WHERE `id` = 'cat-other'");

  console.log(`Successfully saved ${catCount} categories and ${subCount} subcategories into database!`);

  // Verify counts
  const [cats] = await conn.query('SELECT COUNT(*) as c FROM `categories`');
  const [subs] = await conn.query('SELECT COUNT(*) as s FROM `subcategories`');
  console.log('Categories in table:', cats[0].c);
  console.log('Subcategories in table:', subs[0].s);

  const [sampleSubs] = await conn.query('SELECT s.name as sub_name, c.name as cat_name FROM `subcategories` s JOIN `categories` c ON s.category_id = c.id LIMIT 5');
  console.log('Sample joined rows:', sampleSubs);

  await conn.end();
}

main().catch((err) => {
  console.error('Migration error:', err);
  process.exit(1);
});
