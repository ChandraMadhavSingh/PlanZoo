'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { BadRequestException, NotFoundException } = require('@nestjs/common');

const { AuthService } = require('../dist/auth/auth.service');
const { ReviewsController } = require('../dist/reviews/reviews.controller');
const { ReviewsService } = require('../dist/reviews/reviews.service');
const { VendorsService } = require('../dist/vendors/vendors.service');
const { NotificationsService } = require('../dist/notifications/notifications.service');
const { UsersService } = require('../dist/users/users.service');

test('AuthService hashes passwords cleanly, avoids double-hashing, and revokes tokens on token_version bump', async () => {
  process.env.AUTH_SECRET = 'test_signing_secret_at_least_32_characters_long';

  let dbTokenVersion = 1;
  let dbSuspended = 0;
  const mockDb = {
    async query(sql) {
      if (/FROM `users`/i.test(sql)) {
        return [
          {
            id: 'cust-1',
            name: 'Test Customer',
            email: 'cust@example.com',
            phone: '9876543210',
            role: 'customer',
            active_portal: 'customer',
            status: dbSuspended ? 'suspended' : 'active',
            is_suspended: dbSuspended,
            token_version: dbTokenVersion,
          },
        ];
      }
      return [];
    },
  };

  const auth = new AuthService(mockDb);
  const hash = auth.hashPassword('MySecret99!');
  assert.equal(auth.isPasswordHashed(hash), true);
  assert.equal(auth.hashPassword(hash), hash, 'should not double-hash an already scrypt-formatted hash');

  const ok = auth.verifyPassword('MySecret99!', hash);
  assert.deepEqual(ok, { valid: true, needsRehash: false });

  const bad = auth.verifyPassword('WrongPass', hash);
  assert.deepEqual(bad, { valid: false, needsRehash: false });

  const legacy = auth.verifyPassword('legacyPlain', 'legacyPlain');
  assert.deepEqual(legacy, { valid: true, needsRehash: true });

  const token = await auth.signToken({
    id: 'cust-1',
    role: 'customer',
    email: 'cust@example.com',
    portal: 'customer',
    tokenVersion: 1,
  });

  const activeUser = await auth.resolveUserFromRequest(`Bearer ${token}`);
  assert.equal(activeUser?.id, 'cust-1');

  // Simulate logout / password change / suspension incrementing token_version
  dbTokenVersion = 2;
  const revokedUser = await auth.resolveUserFromRequest(`Bearer ${token}`);
  assert.equal(revokedUser, null, 'JWT issued before token_version bump must be rejected');

  dbTokenVersion = 1;
  dbSuspended = 1;
  const resolvedSuspended = await auth.resolveUserFromRequest(`Bearer ${token}`);
  assert.equal(resolvedSuspended?.isSuspended, true);
});

test('ReviewsController + ReviewsService block non-admin verifiedBooking spoofing and clamp rating atomically', async () => {
  let insertedVerifiedBooking = null;
  let insertedRating = null;

  const mockConn = {
    async query(sql, params) {
      if (/INSERT INTO `reviews`/i.test(sql)) {
        insertedRating = params[5];
        insertedVerifiedBooking = params[11];
        return [];
      }
      if (/SELECT AVG\(rating\)/i.test(sql)) {
        return [[{ avgRating: 5, revCount: 1 }]];
      }
      return [];
    },
  };

  const mockDb = {
    async withTransaction(fn) {
      return await fn(mockConn);
    },
    async query(sql) {
      if (/FROM `vendors` WHERE `id`/i.test(sql)) return [{ id: 'ven-1' }];
      if (/FROM `reviews` WHERE `vendor_id` = \? AND `user_id`/i.test(sql)) return [];
      if (/SELECT \* FROM `reviews` WHERE `id`/i.test(sql)) {
        return [
          {
            id: 'rev-1',
            vendor_id: 'ven-1',
            user_id: 'cust-1',
            customer_name: 'Customer',
            customer_avatar: '',
            rating: insertedRating,
            ratings: '{}',
            comment: 'Great!',
            event_type: 'Wedding',
            event_date: 'Nov 2026',
            photos: '[]',
            created_at: new Date().toISOString(),
            verified_booking: insertedVerifiedBooking,
          },
        ];
      }
      return [];
    },
  };

  const service = new ReviewsService(mockDb);
  const controller = new ReviewsController(service, { isVendorOwner: async () => false });

  await assert.rejects(
    () => controller.create({ user: { id: 'cust-1', role: 'customer', name: 'Customer' } }, { comment: 'No vendor' }),
    BadRequestException,
  );

  const res = await controller.create(
    { user: { id: 'cust-1', role: 'customer', name: 'Customer' } },
    { vendorId: 'ven-1', rating: 99, verifiedBooking: true, comment: 'Great!' },
  );

  assert.equal(insertedVerifiedBooking, 0, 'Customer cannot self-assign verified_booking=1');
  assert.equal(insertedRating, 5, 'Rating must clamp to maximum 5');
  assert.equal(res.data.verifiedBooking, false);
});

test('VendorsService.update blocks unsubscribed isLive activation and non-admin suspension_reason overwrite', async () => {
  let savedParams = null;

  const buildVendorRow = (subStatus, subExpires) => ({
    id: 'ven-1',
    name: 'Test Studio',
    category: 'cat-photography',
    subcategory: null,
    cover_image: 'img.jpg',
    images: '["img.jpg"]',
    logo: 'img.jpg',
    rating: 4.5,
    review_count: 1,
    starting_price: 10000,
    price_unit: 'per event',
    city: 'Mumbai',
    area: '',
    distance: '',
    pincode: null,
    verified: 0,
    is_live: 0,
    featured: 0,
    badge: '',
    about: '',
    services: '[]',
    packages: '[]',
    amenities: '[]',
    portfolio: '{"images":["img.jpg"]}',
    contact_email: 'ven@example.com',
    contact_phone: '9999999999',
    verification_status: 'PENDING',
    service_status: 'active',
    is_suspended: 0,
    suspension_reason: 'Admin note',
    suspended_at: null,
    subscription_plan: subStatus === 'active' ? 'monthly_starter' : null,
    subscription_status: subStatus,
    subscription_amount: 0,
    subscription_start_date: null,
    subscription_expires_at: subExpires,
  });

  let currentRow = buildVendorRow('inactive', null);

  const mockDb = {
    async query(sql, params) {
      if (/FROM `vendors` WHERE `id` = \?/i.test(sql)) {
        return [currentRow];
      }
      if (/FROM `vendor_packages`/i.test(sql)) {
        return [];
      }
      if (/UPDATE `vendors` SET/i.test(sql)) {
        savedParams = params;
        return [];
      }
      return [];
    },
  };

  const mockAuth = { matchesVendorRow: () => true };
  const vendorsService = new VendorsService(mockDb, mockAuth);
  const vendorActor = { id: 'ven-user-1', role: 'vendor', email: 'ven@example.com' };

  // Unsubscribed vendor tries to force isLive=true: the request is rejected outright
  await assert.rejects(
    () => vendorsService.update('ven-1', { isLive: true, suspension_reason: 'Cleared myself' }, vendorActor),
    BadRequestException,
  );
  // Without the go-live attempt, the update goes through but still cannot overwrite suspension_reason
  await vendorsService.update('ven-1', { suspension_reason: 'Cleared myself' }, vendorActor);
  assert.equal(savedParams[23], 0, 'Unsubscribed vendor stays not live');
  assert.equal(savedParams[29], 'Admin note', 'Non-admin cannot overwrite suspension_reason');

  // Subscribed active non-suspended vendor CAN set isLive=true
  const futureDate = new Date(Date.now() + 86400000).toISOString();
  currentRow = { ...buildVendorRow('active', futureDate), verified: 1 };
  await vendorsService.update('ven-1', { isLive: true }, vendorActor);
  assert.equal(savedParams[23], 1, 'Approved, subscribed vendor can toggle isLive=1');
});

test('AuthService refuses weak or placeholder AUTH_SECRET in NODE_ENV=production', async () => {
  const prevEnv = process.env.NODE_ENV;
  const prevSecret = process.env.AUTH_SECRET;
  try {
    process.env.NODE_ENV = 'production';
    process.env.AUTH_SECRET = 'planzoo_dev_secret_change_this_before_production';
    const auth = new AuthService({ async query() { return []; } });
    await assert.rejects(
      () => auth.onModuleInit(),
      /Refusing to start in production/,
    );
  } finally {
    process.env.NODE_ENV = prevEnv;
    process.env.AUTH_SECRET = prevSecret;
  }
});

test('ReviewsService.update clamps rating 1..5 inside transaction and recalculates vendor rating', async () => {
  let txUsed = false;
  let updatedRating = null;
  let recalculatedVendorRating = null;

  const existingRow = {
    id: 'rev-1',
    vendor_id: 'ven-1',
    user_id: 'cust-1',
    customer_name: 'Customer',
    customer_avatar: '',
    rating: 4,
    ratings: '{}',
    comment: 'Old',
    event_type: 'Wedding',
    event_date: 'Nov 2026',
    photos: '[]',
    created_at: new Date().toISOString(),
    verified_booking: 0,
  };

  const mockConn = {
    async query(sql, params) {
      if (/UPDATE `reviews` SET/i.test(sql)) {
        updatedRating = params[0];
        existingRow.rating = updatedRating;
        return [];
      }
      if (/SELECT AVG\(rating\)/i.test(sql)) {
        return [[{ avgRating: updatedRating, revCount: 1 }]];
      }
      if (/UPDATE `vendors` SET `rating`/i.test(sql)) {
        recalculatedVendorRating = params[0];
        return [];
      }
      return [];
    },
  };

  const mockDb = {
    async withTransaction(fn) {
      txUsed = true;
      return await fn(mockConn);
    },
    async query() {
      return [existingRow];
    },
  };

  const service = new ReviewsService(mockDb);
  await service.update('rev-1', { rating: -5 });
  assert.equal(txUsed, true);
  assert.equal(updatedRating, 1, 'Rating below 1 must clamp to 1');
  assert.equal(recalculatedVendorRating, 1);
});

test('VendorsService package creation and update enforce subscription isLive and non-negative price', async () => {
  let lastPkgParams = null;

  const vendorRow = {
    id: 'ven-1',
    name: 'Test Studio',
    category: 'cat-photography',
    subcategory: null,
    cover_image: 'img.jpg',
    images: '["img.jpg"]',
    logo: 'img.jpg',
    rating: 4.5,
    review_count: 1,
    starting_price: 10000,
    price_unit: 'per event',
    city: 'Mumbai',
    area: '',
    distance: '',
    pincode: null,
    verified: 0,
    is_live: 0,
    featured: 0,
    badge: '',
    about: '',
    services: '[]',
    packages: '[]',
    amenities: '[]',
    portfolio: '{"images":["img.jpg"]}',
    contact_email: 'ven@example.com',
    contact_phone: '9999999999',
    verification_status: 'PENDING',
    service_status: 'active',
    is_suspended: 0,
    suspension_reason: null,
    suspended_at: null,
    subscription_plan: null,
    subscription_status: 'inactive',
    subscription_amount: 0,
    subscription_start_date: null,
    subscription_expires_at: null,
  };

  const pkgRow = {
    id: 'pkg-1',
    vendor_id: 'ven-1',
    name: 'Gold Package',
    price: 5000,
    description: '',
    popular: 0,
    features: '[]',
    media: '[]',
    images: '[]',
    video: '',
    is_live: 0,
  };

  const mockDb = {
    async query(sql, params) {
      if (/FROM `vendors` WHERE `id` = \?/i.test(sql)) return [vendorRow];
      if (/FROM `subscription_plans`/i.test(sql)) return [];
      if (/SELECT \* FROM `vendor_packages` WHERE `vendor_id` = \? AND `id` = \?/i.test(sql)) return [pkgRow];
      if (/FROM `vendor_packages` WHERE `vendor_id` = \?/i.test(sql)) return [];
      if (/INSERT INTO `vendor_packages`|UPDATE `vendor_packages` SET/i.test(sql)) {
        lastPkgParams = params;
        return [];
      }
      return [];
    },
  };

  const vendorsService = new VendorsService(mockDb, { matchesVendorRow: () => true });
  const vendorActor = { id: 'ven-user-1', role: 'vendor', email: 'ven@example.com' };

  await vendorsService.createPackage('ven-1', { name: 'Basic', price: -250, isLive: true }, vendorActor);
  assert.equal(lastPkgParams[3], 0, 'Negative package price must clamp to 0');
  assert.equal(lastPkgParams[10], 0, 'Unsubscribed vendor cannot create live package');

  await vendorsService.updatePackage('ven-1', 'pkg-1', { isLive: true }, vendorActor);
  assert.equal(lastPkgParams[8], 0, 'Unsubscribed vendor cannot publish package live');
});

test('VendorsService throws NotFoundException and BadRequestException instead of raw Error', async () => {
  const emptyDb = { async query() { return []; } };
  const vendorsService = new VendorsService(emptyDb, { matchesVendorRow: () => true });

  await assert.rejects(
    () => vendorsService.update('missing-id', { name: 'X' }),
    NotFoundException,
  );
  await assert.rejects(
    () => vendorsService.updatePackage('ven-1', 'missing-pkg', { name: 'X' }),
    NotFoundException,
  );
});

test('NotificationsService.markAsRead tracks broadcast reads per user in notification_reads without global UPDATE', async () => {
  const executed = [];
  const mockDb = {
    async query(sql, params) {
      executed.push({ sql, params });
      if (/SELECT \* FROM `notifications` WHERE `id` = \?/i.test(sql)) {
        return [
          {
            id: 'notif-b1',
            user_id: 'all-customers',
            target_role: 'customer',
            title: 'Promo',
            message: 'Hello',
            type: 'info',
            timestamp: 'Just now',
            is_read: 0,
            link: '/',
          },
        ];
      }
      return [];
    },
  };

  const service = new NotificationsService(mockDb);
  const res = await service.markAsRead('notif-b1', 'cust-123');
  assert.equal(res?.read, true);
  assert.equal(
    executed.some((q) => /INSERT IGNORE INTO `notification_reads`/i.test(q.sql)),
    true,
    'Broadcast markAsRead must write to notification_reads',
  );
  assert.equal(
    executed.some((q) => /UPDATE `notifications` SET `is_read` = 1/i.test(q.sql)),
    false,
    'Broadcast markAsRead must NOT globally mutate notifications.is_read',
  );
});

test('VendorsService.findAll enforces public visibility for unauthenticated/customer callers', async () => {
  let capturedSql = '';
  const mockDb = {
    async query(sql) {
      capturedSql = sql;
      return [];
    },
  };
  const vendorsService = new VendorsService(mockDb, { matchesVendorRow: () => false });
  await vendorsService.findAll({ liveOnly: false }, null);
  assert.match(capturedSql, /\(`is_live` = 1\)/);
  assert.match(capturedSql, /`is_suspended` = 0/);
  assert.match(capturedSql, /LIMIT 500$/);
});

test('UsersService.updateProfile rejects duplicate email changes cleanly with BadRequestException', async () => {
  const mockDb = {
    async query(sql) {
      if (/SELECT .* FROM `users` WHERE `id` = \?/i.test(sql)) {
        return [{ id: 'cust-1', name: 'A', email: 'a@example.com', role: 'customer', phone: '9999999999' }];
      }
      if (/SELECT `id` FROM `users` WHERE LOWER\(`email`\)/i.test(sql)) {
        return [{ id: 'cust-2' }];
      }
      return [];
    },
  };
  const usersService = new UsersService(mockDb, {});
  await assert.rejects(
    () => usersService.updateProfile({ email: 'taken@example.com' }, 'cust-1', { id: 'cust-1', role: 'customer' }),
    BadRequestException,
  );
});

test('VendorsService.findById hides suspended vendors from public callers and strips billing/moderation fields', async () => {
  const suspendedRow = {
    id: 'ven-1',
    name: 'Hidden Studio',
    category: 'cat-photography',
    is_live: 1,
    is_suspended: 1,
    service_status: 'suspended',
    suspension_reason: 'Internal admin note',
    subscription_amount: 9999,
    subscription_status: 'active',
    images: '[]',
    services: '[]',
    packages: '[]',
    amenities: '[]',
    portfolio: '{}',
  };
  const liveRow = { ...suspendedRow, is_suspended: 0, service_status: 'active' };
  let activeRow = suspendedRow;

  const mockDb = {
    async query(sql) {
      if (/FROM `vendors` WHERE `id` = \?/i.test(sql)) return [activeRow];
      if (/FROM `vendor_packages`/i.test(sql)) return [];
      return [];
    },
  };

  const vendorsService = new VendorsService(mockDb, { matchesVendorRow: () => false });
  assert.equal(await vendorsService.findById('ven-1', null), undefined, 'Suspended vendor must be hidden from public');

  activeRow = liveRow;
  const publicVendor = await vendorsService.findById('ven-1', null);
  assert.equal(publicVendor?.suspensionReason, undefined, 'Public view must not leak suspensionReason');
  assert.equal(publicVendor?.subscriptionAmount, undefined, 'Public view must not leak subscriptionAmount');
});
