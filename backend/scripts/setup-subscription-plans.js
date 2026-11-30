const mysql = require('mysql2/promise');
const { getDbConfig } = require('./db-config');

async function main() {
  const pool = mysql.createPool(getDbConfig());
  try {
    console.log('Connecting to planzoo database...');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS subscription_plans (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(128) NOT NULL,
        subtitle VARCHAR(255) NULL,
        monthly_price DECIMAL(10,2) NOT NULL,
        six_month_discount_percent INT NOT NULL DEFAULT 10,
        six_month_price DECIMAL(10,2) NOT NULL,
        yearly_discount_percent INT NOT NULL DEFAULT 20,
        yearly_price DECIMAL(10,2) NOT NULL,
        is_popular TINYINT(1) NOT NULL DEFAULT 0,
        features LONGTEXT NOT NULL,
        display_order INT NOT NULL DEFAULT 0,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    const [existing] = await pool.query('SELECT COUNT(*) as count FROM subscription_plans');
    if (existing[0].count === 0) {
      const plans = [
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

      for (const p of plans) {
        await pool.query(
          `INSERT INTO subscription_plans 
          (id, name, subtitle, monthly_price, six_month_discount_percent, six_month_price, yearly_discount_percent, yearly_price, is_popular, features, display_order, is_active) 
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          p
        );
      }
      console.log('Seeded 3 subscription plans successfully!');
    } else {
      console.log('subscription_plans already has records:', existing[0].count);
    }

    const [rows] = await pool.query('SELECT id, name, monthly_price, six_month_discount_percent, six_month_price, yearly_discount_percent, yearly_price, is_popular FROM subscription_plans');
    console.log('Current Subscription Plans in DB:');
    console.table(rows);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

