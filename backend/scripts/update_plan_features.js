const mysql = require('mysql2/promise');
const { getDbConfig } = require('./db-config');

async function main() {
  const conn = await mysql.createConnection(getDbConfig());
  try {
    const [vendors] = await conn.query('SELECT id, name, subscription_plan, subscription_status FROM vendors');
    const [pkgs] = await conn.query('SELECT vendor_id, COUNT(id) as pkg_count FROM vendor_packages GROUP BY vendor_id');
    console.log('Vendors:', vendors);
    console.log('Packages per vendor:', pkgs);

    // Update subscription_plans table features
    const starterFeatures = JSON.stringify([
      'One service listing with 1 sub-service',
      'Business profile',
      'Up to 5 service photos',
      'Contact enquiry visibility',
      'Basic listing visibility'
    ]);

    const growthFeatures = JSON.stringify([
      'Up to 3 service listings with 3 sub-services',
      'Up to 15 photos',
      'Priority placement over Starter',
      'Enquiry and profile-view statistics',
      'Verified vendor badge (after verification)',
      'Customer reviews and ratings'
    ]);

    const premiumFeatures = JSON.stringify([
      'Up to 10 service listings with 10 sub-services',
      'Up to 30 photos',
      'Featured placement',
      'Higher search visibility',
      'Enquiry and performance analytics',
      'Premium vendor badge (subscription tier, not a verification badge)',
      'Promotional offers and profile highlights'
    ]);

    await conn.query('UPDATE subscription_plans SET features = ? WHERE id = "starter"', [starterFeatures]);
    await conn.query('UPDATE subscription_plans SET features = ? WHERE id = "growth"', [growthFeatures]);
    await conn.query('UPDATE subscription_plans SET features = ? WHERE id = "premium"', [premiumFeatures]);

    const [updatedPlans] = await conn.query('SELECT id, name, features FROM subscription_plans');
    console.log('Updated subscription_plans:', updatedPlans);
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
