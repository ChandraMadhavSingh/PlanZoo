import { Injectable, Logger, BadRequestException, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DatabaseService } from '../database/database.service';
import { AuthService } from '../auth/auth.service';
import { AuthenticatedUser } from '../auth/auth.decorators';
import { Vendor, VendorPackage, VendorSubscription } from '../types';
import { generateId } from '../common/id.util';

const PUBLIC_VISIBLE_VENDOR_CLAUSE =
  '(`is_live` = 1) AND (`is_suspended` = 0 OR `is_suspended` IS NULL) AND (`service_status` != "suspended" OR `service_status` IS NULL) AND (`subscription_expires_at` IS NULL OR `subscription_expires_at` >= NOW())';

export interface VendorFilterOptions {
  query?: string;
  category?: string;
  subcategory?: string;
  city?: string;
  pincode?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  verifiedOnly?: boolean;
  liveOnly?: boolean;
  date?: string;
  sort?: string;
}

// A listing is shown to customers only when it is live, not suspended,
// approved by an admin and covered by an active, unexpired plan.
const PUBLIC_VENDOR_SQL =
  '((`is_live` = 1 OR `is_live` IS NULL) AND (`is_suspended` = 0 OR `is_suspended` IS NULL) AND (`service_status` != "suspended" OR `service_status` IS NULL) AND `verified` = 1 AND `subscription_status` = "active" AND `subscription_expires_at` >= NOW())';

@Injectable()
export class VendorsService {
  private readonly logger = new Logger(VendorsService.name);

  constructor(
    private readonly db: DatabaseService,
    private readonly authService: AuthService,
  ) {}

  private mapPackageRow(r: any): VendorPackage {
    const parseJson = (val: any, fallback: any) => {
      if (!val) return fallback;
      if (typeof val === 'string') {
        try { return JSON.parse(val); } catch { return fallback; }
      }
      return val;
    };
    const images = Array.isArray(parseJson(r.images, [])) ? parseJson(r.images, []) : [];
    const media = Array.isArray(parseJson(r.media, [])) ? parseJson(r.media, []) : [];
    return {
      id: r.id,
      name: r.name,
      price: Number(r.price) || 0,
      description: r.description || '',
      popular: Boolean(r.popular),
      features: Array.isArray(parseJson(r.features, [])) ? parseJson(r.features, []) : [],
      media,
      images,
      image: images[0] || (media[0] && media[0].url ? media[0].url : undefined),
      video: r.video || '',
      isLive: Boolean(r.is_live),
    };
  }

  private async attachPackagesToVendors(vendors: Vendor[]): Promise<Vendor[]> {
    if (!vendors || vendors.length === 0) return vendors;
    const vendorIds = vendors.map((v) => v.id);
    const placeholders = vendorIds.map(() => '?').join(',');
    const packageRows = await this.db.query(
      `SELECT * FROM \`vendor_packages\` WHERE \`vendor_id\` IN (${placeholders}) ORDER BY \`display_order\` ASC, \`created_at\` ASC`,
      vendorIds
    );

    const packagesByVendorId: Record<string, VendorPackage[]> = {};
    for (const pr of packageRows) {
      if (!packagesByVendorId[pr.vendor_id]) {
        packagesByVendorId[pr.vendor_id] = [];
      }
      packagesByVendorId[pr.vendor_id].push(this.mapPackageRow(pr));
    }

    for (const v of vendors) {
      if (packagesByVendorId[v.id] && packagesByVendorId[v.id].length > 0) {
        v.packages = packagesByVendorId[v.id];
      } else if (Array.isArray(v.packages) && v.packages.length > 0) {
        this.syncVendorPackages(v.id, v.packages).catch(() => {});
      } else {
        v.packages = [];
      }
    }
    return vendors;
  }

  private async syncVendorPackages(vendorId: string, packages: any[]): Promise<void> {
    if (!Array.isArray(packages)) return;

    try {
      const existingRows = await this.db.query(
        'SELECT `id` FROM `vendor_packages` WHERE `vendor_id` = ?',
        [vendorId]
      );
      const existingIds = new Set(existingRows.map((r: any) => r.id));
      const currentIds = new Set(packages.filter((p) => p && p.id).map((p) => p.id));

      for (const existingId of existingIds) {
        if (!currentIds.has(existingId)) {
          await this.db.query('DELETE FROM `vendor_packages` WHERE `id` = ? AND `vendor_id` = ?', [
            existingId,
            vendorId,
          ]);
        }
      }

      for (let i = 0; i < packages.length; i++) {
        const p = packages[i];
        if (!p) continue;
        let pkgId = p.id || `pkg-${Date.now()}-${i}`;
        const takenByOther: any[] = await this.db.query(
          'SELECT `id` FROM `vendor_packages` WHERE `id` = ? AND `vendor_id` <> ? LIMIT 1',
          [pkgId, vendorId]
        );
        if (takenByOther.length > 0) {
          pkgId = `pkg-${randomUUID()}`;
        }
        const price = Number.isFinite(Number(p.price)) ? Math.round(Number(p.price)) : 0;
        const images = Array.isArray(p.images) && p.images.length > 0
          ? p.images
          : (p.image ? [p.image] : []);
        const media = Array.isArray(p.media) ? p.media : (images.length > 0 ? images.map((url: string) => ({ type: 'image', url, name: p.name || 'Photo' })) : []);

        await this.db.query(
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
            pkgId,
            vendorId,
            p.name ? String(p.name).trim() : 'Subservice',
            price,
            p.description || '',
            p.popular ? 1 : 0,
            JSON.stringify(Array.isArray(p.features) ? p.features : []),
            JSON.stringify(media),
            JSON.stringify(images),
            p.video || '',
            p.isLive ? 1 : 0,
            i,
          ]
        );
      }
    } catch (err) {
      this.logger.error(`Error in syncVendorPackages for vendor ${vendorId}`, err);
      throw err;
    }
  }

  private mapRow(r: any, actor?: AuthenticatedUser | null): Vendor {
    const parseJson = (val: any, fallback: any) => {
      if (!val) return fallback;
      if (typeof val === 'string') {
        try {
          return JSON.parse(val);
        } catch {
          return fallback;
        }
      }
      return val;
    };

    const images = parseJson(r.images, []);
    const coverImage = r.cover_image || (Array.isArray(images) && images[0]) || '';
    const isAuthenticated = Boolean(actor);
    const isPrivileged = Boolean(actor && (actor.role === 'admin' || this.authService.matchesVendorRow(r, actor)));

    return {
      id: r.id,
      name: r.name,
      businessOwner: r.business_owner || '',
      ...(isPrivileged && r.owner_user_id ? { ownerUserId: r.owner_user_id } : {}),
      category: r.category,
      subcategory: r.subcategory,
      coverImage,
      images: Array.isArray(images) ? images : [],
      logo: r.logo || coverImage,
      rating: r.rating !== null && r.rating !== undefined && !isNaN(Number(r.rating)) ? Number(r.rating) : 0,
      reviewCount: Number(r.review_count) || 0,
      startingPrice: Number(r.starting_price) || 0,
      priceUnit: r.price_unit || 'per event',
      pincode: r.pincode || '',
      latitude: r.latitude !== null && r.latitude !== undefined ? Number(r.latitude) : null,
      longitude: r.longitude !== null && r.longitude !== undefined ? Number(r.longitude) : null,
      googleMapsUrl: r.google_maps_url || '',
      mapAddress: r.map_address || '',
      location: {
        city: r.city || '',
        area: r.area || '',
        distance: r.distance || '',
        pincode: r.pincode || '',
        latitude: r.latitude !== null && r.latitude !== undefined ? Number(r.latitude) : null,
        longitude: r.longitude !== null && r.longitude !== undefined ? Number(r.longitude) : null,
        googleMapsUrl: r.google_maps_url || '',
        mapAddress: r.map_address || '',
      },
      verified: Boolean(r.verified),
      isLive: r.is_live !== undefined && r.is_live !== null ? Boolean(r.is_live) : true,
      featured: Boolean(r.featured),
      badge: r.badge || '',
      about: r.about || '',
      services: Array.isArray(parseJson(r.services, [])) ? parseJson(r.services, []) : [],
      packages: Array.isArray(parseJson(r.packages, [])) ? parseJson(r.packages, []) : [],
      amenities: Array.isArray(parseJson(r.amenities, [])) ? parseJson(r.amenities, []) : [],
      policies: Array.isArray(parseJson(r.policies, [])) ? parseJson(r.policies, []) : [],
      faqs: Array.isArray(parseJson(r.faqs, [])) ? parseJson(r.faqs, []) : [],
      portfolio: parseJson(r.portfolio, { images: [] }),
      videos: Array.isArray(parseJson(r.portfolio, {})?.videos)
        ? parseJson(r.portfolio, {})?.videos
        : (parseJson(r.portfolio, {})?.videoUrl ? [parseJson(r.portfolio, {})?.videoUrl] : []),
      video: parseJson(r.portfolio, {})?.videoUrl || (Array.isArray(parseJson(r.portfolio, {})?.videos) ? parseJson(r.portfolio, {})?.videos[0] : '') || '',
      availability: Array.isArray(parseJson(r.availability, [])) ? parseJson(r.availability, []) : [],
      contactEmail: isPrivileged ? (r.contact_email || '') : '',
      contactPhone: isAuthenticated ? (r.contact_phone || '') : '',
      verificationStatus: r.verification_status || (Boolean(r.verified) ? 'VERIFIED' : 'PENDING'),
      serviceStatus: (r.service_status || (r.is_suspended ? 'suspended' : 'active')) as 'active' | 'suspended',
      isSuspended: Boolean(r.is_suspended || r.service_status === 'suspended'),
      ...(isPrivileged
        ? {
            suspensionReason: r.suspension_reason || '',
            suspendedAt: r.suspended_at ? new Date(r.suspended_at).toISOString() : '',
            subscriptionPlan: r.subscription_plan || undefined,
            subscriptionStatus: (r.subscription_expires_at && new Date(r.subscription_expires_at).getTime() < Date.now()
              ? 'expired'
              : (r.subscription_status || 'inactive')) as 'active' | 'inactive' | 'expired',
            subscriptionAmount: r.subscription_amount !== null && r.subscription_amount !== undefined ? Number(r.subscription_amount) : undefined,
            subscriptionStartDate: r.subscription_start_date ? new Date(r.subscription_start_date).toISOString() : undefined,
            subscriptionExpiresAt: r.subscription_expires_at ? new Date(r.subscription_expires_at).toISOString() : undefined,
          }
        : {}),
    };
  }

  async findAll(filters: VendorFilterOptions = {}, actor?: AuthenticatedUser | null): Promise<Vendor[]> {
    let sql = 'SELECT * FROM `vendors` WHERE 1=1';
    const params: any[] = [];

    if (filters.query) {
      sql += ' AND (`name` LIKE ? OR `business_owner` LIKE ? OR `category` LIKE ? OR `subcategory` LIKE ? OR `city` LIKE ? OR `area` LIKE ? OR `about` LIKE ?)';
      const q = `%${filters.query}%`;
      params.push(q, q, q, q, q, q, q);
    }

    if (filters.category && filters.category !== 'all') {
      const rawCat = filters.category.trim();
      let matchedName = rawCat;
      try {
        const catRows: any = await this.db.query(
          'SELECT `id`, `name`, `slug` FROM `categories` WHERE `id` = ? OR `slug` = ? OR `name` = ? LIMIT 1',
          [rawCat, rawCat, rawCat]
        );
        if (catRows && catRows.length > 0) {
          matchedName = catRows[0].name;
        }
      } catch {}

      const cleanCat = rawCat.replace(/^cat-/, '');
      sql += ' AND (`category` LIKE ? OR `category` = ? OR `category` LIKE ? OR `category` = ? OR `category` LIKE ?)';
      params.push(`%${matchedName}%`, matchedName, `%${cleanCat}%`, rawCat, `%${rawCat}%`);
    }

    if (filters.subcategory) {
      sql += ' AND `subcategory` = ?';
      params.push(filters.subcategory);
    }

    if (filters.pincode && filters.pincode.trim()) {
      const pin = filters.pincode.trim();
      const prefix3 = pin.length >= 3 ? pin.slice(0, 3) : pin;
      sql += ' AND (`pincode` LIKE ? OR `pincode` LIKE ? OR `city` LIKE ? OR `area` LIKE ?)';
      params.push(`%${pin}%`, `${prefix3}%`, `%${pin}%`, `%${pin}%`);
    }

    if (filters.city && filters.city !== 'All Cities') {
      const rawCity = filters.city.trim();
      const tokens = rawCity
        .split(/[\s,/|-]+/)
        .map((t) => t.trim())
        .filter((t) => t.length > 2);

      if (tokens.length > 0) {
        const cityClauses: string[] = [];
        for (const token of tokens) {
          cityClauses.push('`city` LIKE ?');
          params.push(`%${token}%`);
          cityClauses.push('`area` LIKE ?');
          params.push(`%${token}%`);
        }
        cityClauses.push('? LIKE CONCAT("%", `city`, "%")');
        params.push(rawCity);

        sql += ` AND (${cityClauses.join(' OR ')})`;
      } else {
        sql += ' AND (`city` LIKE ? OR `area` LIKE ?)';
        params.push(`%${rawCity}%`, `%${rawCity}%`);
      }
    }

    if (filters.minPrice !== undefined && !isNaN(filters.minPrice)) {
      sql += ' AND `starting_price` >= ?';
      params.push(filters.minPrice);
    }

    if (filters.maxPrice !== undefined && !isNaN(filters.maxPrice)) {
      sql += ' AND `starting_price` <= ?';
      params.push(filters.maxPrice);
    }

    if (filters.minRating !== undefined && !isNaN(filters.minRating)) {
      sql += ' AND `rating` >= ?';
      params.push(filters.minRating);
    }

    if (filters.verifiedOnly) {
      sql += ' AND `verified` = 1';
    }

    // Admins can list everything; vendors can also see their own unpublished listings.
    // Other users only see public listings, regardless of the query string.
    if (filters.liveOnly === true) {
      sql += ` AND (${PUBLIC_VISIBLE_VENDOR_CLAUSE})`;
    } else if (actor?.role === 'vendor') {
      sql += ` AND ((${PUBLIC_VISIBLE_VENDOR_CLAUSE}) OR `owner_user_id` = ?)`;
      params.push(actor.id);
    } else if (actor?.role !== 'admin') {
      sql += ` AND (${PUBLIC_VISIBLE_VENDOR_CLAUSE})`;
    }
    }

    // Sort order
    switch (filters.sort) {
      case 'rating':
      case 'highest_rated':
        sql += ' ORDER BY `rating` DESC';
        break;
      case 'price_asc':
      case 'price_low_to_high':
        sql += ' ORDER BY `starting_price` ASC';
        break;
      case 'price_desc':
      case 'price_high_to_low':
        sql += ' ORDER BY `starting_price` DESC';
        break;
      case 'popular':
      case 'most_booked':
        sql += ' ORDER BY `review_count` DESC';
        break;
      case 'recommended':
      default:
        sql += ' ORDER BY CASE WHEN `subscription_plan` LIKE "%premium%" THEN 1 WHEN `subscription_plan` LIKE "%growth%" THEN 2 WHEN `subscription_plan` LIKE "%starter%" THEN 3 ELSE 4 END ASC, `featured` DESC, `rating` DESC';
        break;
    }

    sql += ' LIMIT 500';
    const rows = await this.db.query(sql, params);
    let results = rows.map((r) => this.mapRow(r, actor));

    return await this.attachPackagesToVendors(results);
  }

  async findById(id: string, actor?: AuthenticatedUser | null): Promise<Vendor | undefined> {
    const rows = await this.db.query('SELECT * FROM `vendors` WHERE `id` = ? LIMIT 1', [id]);
    if (rows.length === 0) return undefined;

    const raw = rows[0];
    const isPrivileged = Boolean(actor && (actor.role === 'admin' || this.authService.matchesVendorRow(raw, actor)));
    const isExpired = Boolean(raw.subscription_expires_at && new Date(raw.subscription_expires_at).getTime() < Date.now());
    const isPubliclyVisible =
      Boolean(raw.is_live) &&
      !Boolean(raw.is_suspended || raw.service_status === 'suspended') &&
      !isExpired;

    if (!isPrivileged && !isPubliclyVisible) {
      return undefined;
    }

    const vendor = this.mapRow(raw, actor);
    const packageRows = await this.db.query(
      'SELECT * FROM `vendor_packages` WHERE `vendor_id` = ? ORDER BY `display_order` ASC, `created_at` ASC',
      [id]
    );
    const dbPackages = packageRows.map((pr: any) => this.mapPackageRow(pr));
    if (dbPackages.length > 0) {
      vendor.packages = dbPackages;
    } else if (Array.isArray(vendor.packages) && vendor.packages.length > 0) {
      this.syncVendorPackages(id, vendor.packages).catch(() => {});
    } else {
      vendor.packages = [];
    }
    return vendor;
  }

  async getSimilar(vendorId: string, actor?: AuthenticatedUser | null): Promise<Vendor[]> {
    const current = await this.findById(vendorId, actor);
    if (!current) {
      return [];
    }

    const rows = await this.db.query(
      `SELECT * FROM `vendors` WHERE `id` != ? AND (`category` = ? OR `city` = ?) AND (${PUBLIC_VISIBLE_VENDOR_CLAUSE}) LIMIT 3`,
      [vendorId, current.category, current.location.city]
    );
    return await this.attachPackagesToVendors(rows.map((r) => this.mapRow(r, actor)));
  }

  async getFeatured(actor?: AuthenticatedUser | null): Promise<Vendor[]> {
    const rows = await this.db.query(
      `SELECT * FROM `vendors` WHERE (`featured` = 1 OR `rating` >= 4.9) AND (${PUBLIC_VISIBLE_VENDOR_CLAUSE}) LIMIT 6`
    );
    return await this.attachPackagesToVendors(rows.map((r) => this.mapRow(r, actor)));
  }

  async getCities(): Promise<string[]> {
    try {
      const [vendorCityRows, cityTableRows] = await Promise.all([
        this.db.query(
          'SELECT DISTINCT `city` FROM `vendors` WHERE `city` IS NOT NULL AND `city` != ""'
        ),
        this.db.query(
          'SELECT DISTINCT `name` FROM `cities` WHERE `is_active` = 1 ORDER BY `is_popular` DESC, `name` ASC'
        ),
      ]);
      const vCities = vendorCityRows.map((r: any) => r.city?.trim()).filter(Boolean);
      const cCities = cityTableRows.map((r: any) => r.name?.trim()).filter(Boolean);
      return Array.from(new Set([...vCities, ...cCities]));
    } catch {
      return ['Mumbai', 'Delhi NCR', 'Bangalore', 'Goa', 'Udaipur', 'Jaipur'];
    }
  }

  async create(data: any, actor?: AuthenticatedUser): Promise<Vendor> {
    const isAdminActor = actor?.role === 'admin';
    const id = data.id || `ven-${Date.now()}`;
    const imagesArray = Array.isArray(data.images) ? data.images : (data.images ? [data.images] : []);
    const coverImage = data.coverImage || imagesArray[0] || 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80';
    const logo = data.logo || coverImage;
    const rating = isAdminActor && data.rating !== undefined && data.rating !== '' && !isNaN(parseFloat(data.rating)) ? parseFloat(data.rating) : 0;
    const reviewCount = isAdminActor ? (Number(data.reviewCount) || 0) : 0;
    const startingPrice = Number(data.startingPrice) || 0;
    const priceUnit = data.priceUnit || 'per event';
    const city = (data.city || data.location?.city || '').trim();
    const area = data.area || data.location?.area || '';
    const distance = data.distance || data.location?.distance || '';

    // Auto-save city to cities table if not already present
    if (city) {
      try {
        const existingCity = await this.db.query(
          'SELECT id FROM `cities` WHERE LOWER(`name`) = LOWER(?) LIMIT 1',
          [city]
        );
        if (!existingCity || existingCity.length === 0) {
          const slug = city.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
          const cityId = `city-${slug}-${Date.now().toString(36)}`;
          await this.db.query(
            'INSERT IGNORE INTO `cities` (`id`, `state_id`, `name`, `state_name`, `slug`, `tier`, `is_popular`, `display_order`, `is_active`) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [cityId, 'state-other', city, 'Other Regions', slug, 'Tier 3', 0, 999, 1]
          );
        }
      } catch (err) {
        this.logger.warn('Could not auto-save vendor city to database:', err);
      }
    }
    const verified = isAdminActor ? (data.verified !== undefined ? (data.verified ? 1 : 0) : 1) : 0;
    const isLive = isAdminActor ? (data.isLive !== undefined ? (data.isLive ? 1 : 0) : 0) : 0;
    const featured = isAdminActor && data.featured ? 1 : 0;
    const badge = isAdminActor ? (data.badge || 'Verified Partner') : '';
    const about = data.about || '';
    const services = Array.isArray(data.services) ? data.services : [];
    const packages = Array.isArray(data.packages) ? data.packages : [];
    const amenities = Array.isArray(data.amenities) ? data.amenities : [];
    const policies = Array.isArray(data.policies) ? data.policies : ['Transparent quotation & direct chat consultation', 'Free schedule alignment with vendor'];
    const faqs = Array.isArray(data.faqs) ? data.faqs : [];
    const rawVideos = Array.isArray(data.videos) ? data.videos : (data.video ? [data.video] : []);
    const portfolio = data.portfolio || {
      images: imagesArray,
      videoUrl: data.video || (rawVideos && rawVideos[0]) || undefined,
      videos: rawVideos,
    };
    const availability = Array.isArray(data.availability) ? data.availability : [];
    const contactEmail = data.contactEmail || (!isAdminActor && actor?.email) || '';
    const contactPhone = data.contactPhone || (!isAdminActor && actor?.phone) || '';

    const businessOwner = data.businessOwner || data.business_owner || data.ownerName || data.owner || (!isAdminActor ? actor?.name : null) || null;
    let ownerUserId = !isAdminActor && actor ? actor.id : (data.ownerUserId || null);
    // An admin entering a vendor's email links the listing to that vendor account.
    if (isAdminActor && !ownerUserId && contactEmail) {
      const owners: any[] = await this.db.query(
        'SELECT `id` FROM `users` WHERE LOWER(`email`) = LOWER(?) AND `role` = "vendor" LIMIT 1',
        [contactEmail.trim()],
      );
      ownerUserId = owners[0]?.id || null;
    }

    // Enforce Subscription Plan Rules:
    // 1. Service Listing count limit: Starter (1), Growth (3), Premium (10)
    // 2. Photo limit: Starter (5), Growth (15), Premium (30)
    let existingVendors: any[] = [];
    if (!isAdminActor) {
      // A vendor's own limit counts only listings their account owns.
      existingVendors = await this.db.query('SELECT * FROM `vendors` WHERE `owner_user_id` = ?', [ownerUserId]);
    } else if (businessOwner || contactEmail || contactPhone) {
      existingVendors = await this.db.query(
        `SELECT * FROM \`vendors\` WHERE
          (? != '' AND \`business_owner\` IS NOT NULL AND LOWER(\`business_owner\`) = LOWER(?)) OR
          (? != '' AND \`contact_email\` IS NOT NULL AND LOWER(\`contact_email\`) = LOWER(?)) OR
          (? != '' AND \`contact_phone\` IS NOT NULL AND \`contact_phone\` = ?)`,
        [
          businessOwner || '', businessOwner || '',
          contactEmail || '', contactEmail || '',
          contactPhone || '', contactPhone || '',
        ]
      );
    }

    const activeSubVendor = existingVendors.find(
      (v: any) =>
        v.subscription_status === 'active' &&
        v.subscription_expires_at &&
        new Date(v.subscription_expires_at).getTime() > Date.now()
    );

    const limits = await this.resolveSubscriptionLimits(
      activeSubVendor?.subscription_plan,
      activeSubVendor?.subscription_status,
      activeSubVendor?.subscription_expires_at
    );

    // If vendor already reached their plan's service listings limit
    if (existingVendors.length >= limits.maxServices) {
      throw new BadRequestException(
        `Subscription plan limit reached! Your ${limits.tierName} allows a maximum of ${limits.maxServices} service listing(s). You already have ${existingVendors.length} registered service(s). Please upgrade your subscription plan to add more services.`
      );
    }

    // Limit photos and packages to tier limits
    const finalImagesArray = imagesArray.slice(0, limits.maxPhotos);
    const finalPackages = packages.slice(0, limits.maxSubServices);

    const subcategoryValue = data.subcategory && data.subcategory.trim() ? data.subcategory.trim() : null;
    const pincode = data.pincode || data.location?.pincode || (city && city.toLowerCase().includes('bhilai') ? '490023' : null);

    const verificationStatus = isAdminActor ? (data.verificationStatus || (verified ? 'VERIFIED' : 'PENDING')) : 'PENDING';

    const CITY_DEFAULT_COORDS: Record<string, { lat: number; lng: number }> = {
      bhilai: { lat: 21.2298182, lng: 81.3455204 },
      durg: { lat: 21.190449, lng: 81.284920 },
      raipur: { lat: 21.2513844, lng: 81.6296413 },
      bilaspur: { lat: 22.0797, lng: 82.1409 },
      korba: { lat: 22.3595, lng: 82.7501 },
      rajnandgaon: { lat: 21.0974, lng: 81.0336 },
      rajanandgaon: { lat: 21.0974, lng: 81.0336 },
    };

    let latitude = data.latitude !== undefined && data.latitude !== null && data.latitude !== '' ? Number(data.latitude) : (data.location?.latitude ? Number(data.location.latitude) : null);
    let longitude = data.longitude !== undefined && data.longitude !== null && data.longitude !== '' ? Number(data.longitude) : (data.location?.longitude ? Number(data.location.longitude) : null);
    let googleMapsUrl = data.googleMapsUrl || data.google_maps_url || data.location?.googleMapsUrl || null;
    let mapAddress = data.mapAddress || data.map_address || data.location?.mapAddress || null;

    // Auto-resolve coordinates if missing
    if ((latitude === null || longitude === null) && city) {
      const cityKey = city.toLowerCase().trim();
      const matched = Object.entries(CITY_DEFAULT_COORDS).find(([k]) => cityKey.includes(k));
      if (matched) {
        latitude = matched[1].lat;
        longitude = matched[1].lng;
      } else {
        latitude = 21.2298182;
        longitude = 81.3455204;
      }
    }
    if (!googleMapsUrl && latitude !== null && longitude !== null) {
      googleMapsUrl = `https://www.google.com/maps?q=${latitude},${longitude}`;
    }
    if (!mapAddress) {
      mapAddress = [area, city, pincode].filter(Boolean).join(', ') || city || 'Bhilai';
    }

    await this.db.query(
      `INSERT INTO \`vendors\` (
        \`id\`, \`name\`, \`business_owner\`, \`owner_user_id\`, \`category\`, \`subcategory\`, \`cover_image\`, \`images\`, \`logo\`,
        \`rating\`, \`review_count\`, \`starting_price\`, \`price_unit\`, \`city\`, \`area\`, \`pincode\`,
        \`latitude\`, \`longitude\`, \`google_maps_url\`, \`map_address\`,
        \`distance\`, \`verified\`, \`is_live\`, \`featured\`, \`badge\`, \`about\`, \`services\`, \`packages\`,
        \`amenities\`, \`policies\`, \`faqs\`, \`portfolio\`, \`availability\`, \`contact_email\`, \`contact_phone\`,
        \`verification_status\`
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        data.name || 'New Service',
        businessOwner,
        ownerUserId,
        data.category || 'Venues',
        subcategoryValue,
        coverImage,
        JSON.stringify(finalImagesArray),
        logo,
        rating,
        reviewCount,
        startingPrice,
        priceUnit,
        city,
        area,
        pincode,
        latitude,
        longitude,
        googleMapsUrl,
        mapAddress,
        distance,
        verified,
        isLive,
        featured,
        badge,
        about,
        JSON.stringify(services),
        null,
        JSON.stringify(amenities),
        JSON.stringify(policies),
        JSON.stringify(faqs),
        JSON.stringify(portfolio),
        JSON.stringify(availability),
        contactEmail,
        contactPhone,
        verificationStatus,
      ]
    );

    if (Array.isArray(finalPackages) && finalPackages.length > 0) {
      await this.syncVendorPackages(id, finalPackages);
    }

    // Generate vendor & admin approval notifications server-side when pending verification
    if (!verified) {
      const nowMs = Date.now();
      const vendorRecipient = actor?.email || actor?.id || contactEmail || id;
      await this.db.query(
        `INSERT INTO \`notifications\` (\`id\`, \`user_id\`, \`target_role\`, \`title\`, \`message\`, \`type\`, \`timestamp\`, \`is_read\`, \`link\`)
         VALUES (?, ?, 'vendor', ?, ?, 'info', 'Just now', 0, '/vendor-dashboard?tab=services')`,
        [
          `notif-${nowMs}-ven-sub`,
          vendorRecipient,
          'Verification Submitted',
          'after verify by admin your service will visible at your dashboard',
        ]
      ).catch(() => {});

      await this.db.query(
        `INSERT INTO \`notifications\` (\`id\`, \`user_id\`, \`target_role\`, \`title\`, \`message\`, \`type\`, \`timestamp\`, \`is_read\`, \`link\`)
         VALUES (?, 'admin', 'admin', ?, ?, 'alert', 'Just now', 0, '/admin?tab=vendor-verification')`,
        [
          `notif-${nowMs}-adm-sub`,
          'pending vendor approval',
          `Pending vendor approval: ${data.name || 'New Service'} in ${city || 'India'} has been submitted for admin approval.`,
        ]
      ).catch(() => {});
    }

    return (await this.findById(id, actor))!;
  }

  async update(id: string, data: any, actor?: AuthenticatedUser): Promise<Vendor> {
    const isAdminActor = actor?.role === 'admin';
    const current = await this.findById(id, actor);
    if (!current) {
      throw new NotFoundException(`Vendor with ID ${id} not found`);
    }

    const limits = await this.resolveSubscriptionLimits(current.subscriptionPlan, current.subscriptionStatus, current.subscriptionExpiresAt);
    const imagesArray = data.images !== undefined ? (Array.isArray(data.images) ? data.images : [data.images]) : (current.images || []);
    const finalImagesArray = imagesArray.slice(0, limits.maxPhotos);
    const coverImage = data.coverImage !== undefined ? data.coverImage : (current.coverImage || finalImagesArray[0] || '');
    const logo = data.logo !== undefined ? data.logo : (current.logo || coverImage);
    const name = data.name !== undefined ? data.name : current.name;
    const businessOwner = data.businessOwner !== undefined ? data.businessOwner : (data.business_owner !== undefined ? data.business_owner : ((current as any).businessOwner || null));
    const category = data.category !== undefined ? data.category : current.category;
    const subcategory = data.subcategory !== undefined ? (data.subcategory && data.subcategory.trim() ? data.subcategory.trim() : null) : current.subcategory;
    const startingPrice = Number.isFinite(Number(data.startingPrice))
      ? Math.round(Number(data.startingPrice))
      : (Number.isFinite(Number(current.startingPrice)) ? Math.round(Number(current.startingPrice)) : 0);
    const priceUnit = data.priceUnit !== undefined ? data.priceUnit : (current.priceUnit || 'per event');
    const city = (data.city ?? data.location?.city ?? current.location?.city ?? '').trim();
    const area = data.area ?? data.location?.area ?? current.location?.area ?? '';
    const about = data.about !== undefined ? data.about : (current.about || '');
    const rawPackages = data.packages !== undefined ? (Array.isArray(data.packages) ? data.packages : []) : (current.packages || []);
    const packages = rawPackages.slice(0, limits.maxSubServices);
    const services = data.services !== undefined
      ? (Array.isArray(data.services) ? data.services : [])
      : (Array.isArray(packages) && packages.length > 0 ? packages.map((p: any) => p?.name).filter(Boolean) : (current.services || []));
    const amenities = data.amenities !== undefined ? (Array.isArray(data.amenities) ? data.amenities : []) : current.amenities;
    const contactEmail = data.contactEmail !== undefined ? data.contactEmail : current.contactEmail;
    const contactPhone = data.contactPhone !== undefined ? data.contactPhone : current.contactPhone;
    const requestedIsLive = data.isLive !== undefined
      ? (data.isLive ? 1 : 0)
      : (data.is_live !== undefined
        ? (data.is_live ? 1 : 0)
        : ((current as any).isLive !== undefined
          ? ((current as any).isLive ? 1 : 0)
          : 0));

    // Vendors can only switch a listing on when it is approved and has an active plan.
    const canGoLive = isAdminActor || (Boolean(current.verified) && current.subscriptionStatus === 'active' && Boolean(current.subscriptionExpiresAt));
    if (!canGoLive && requestedLive === 1 && !current.isLive) {
      throw new BadRequestException('Admin approval and an active plan are required before this service can go live.');
    }
    const isLive = canGoLive ? requestedLive : 0;

    const currentPortfolio = current.portfolio || { images: current.images };
    const rawVideos = data.videos !== undefined ? (Array.isArray(data.videos) ? data.videos : [data.videos]) : (current.videos || []);
    const portfolio = data.portfolio || {
      images: finalImagesArray,
      videoUrl: data.video || (rawVideos && rawVideos[0]) || currentPortfolio.videoUrl || undefined,
      videos: rawVideos,
    };

    const pincode = data.pincode !== undefined ? (data.pincode ? String(data.pincode).trim() : null) : (data.location?.pincode !== undefined ? (data.location.pincode ? String(data.location.pincode).trim() : null) : ((current as any).pincode || null));

    const verified = isAdminActor && data.verified !== undefined
      ? (data.verified ? 1 : 0)
      : (current.verified ? 1 : 0);

    const badge = isAdminActor && data.badge !== undefined
      ? data.badge
      : (verified ? (current.badge || 'Verified Partner') : (current.badge === 'Verified Partner' ? '' : (current.badge || '')));

    const verificationStatus = isAdminActor && data.verificationStatus !== undefined
      ? data.verificationStatus
      : (current.verificationStatus || (verified ? 'VERIFIED' : 'PENDING'));

    const isSuspended = isAdminActor
      ? (data.isSuspended !== undefined
        ? (data.isSuspended ? 1 : 0)
        : (data.is_suspended !== undefined
          ? (data.is_suspended ? 1 : 0)
          : (current.isSuspended ? 1 : 0)))
      : (current.isSuspended ? 1 : 0);

    // Non-admin vendors can only keep/set isLive=1 when not suspended AND holding an active unexpired subscription
    const isLive = this.resolveEffectiveIsLive(current, requestedIsLive, isSuspended, isAdminActor);

    const serviceStatus = isAdminActor
      ? (data.serviceStatus !== undefined
        ? data.serviceStatus
        : (data.service_status !== undefined
          ? data.service_status
          : (isSuspended ? 'suspended' : (current.serviceStatus || 'active'))))
      : (isSuspended ? 'suspended' : (current.serviceStatus || 'active'));
    const suspensionReason = isAdminActor
      ? (data.suspensionReason !== undefined
        ? (data.suspensionReason || null)
        : (data.suspension_reason !== undefined
          ? (data.suspension_reason || null)
          : (current.suspensionReason || null)))
      : (current.suspensionReason || null);
    const suspendedAt = isSuspended
      ? (current.suspendedAt ? new Date(current.suspendedAt) : new Date())
      : null;

    const latitude = data.latitude !== undefined && data.latitude !== null && data.latitude !== ''
      ? Number(data.latitude)
      : (data.location?.latitude ? Number(data.location.latitude) : (current.latitude ?? null));
    const longitude = data.longitude !== undefined && data.longitude !== null && data.longitude !== ''
      ? Number(data.longitude)
      : (data.location?.longitude ? Number(data.location.longitude) : (current.longitude ?? null));
    const googleMapsUrl = data.googleMapsUrl !== undefined
      ? (data.googleMapsUrl || null)
      : (data.google_maps_url !== undefined
        ? (data.google_maps_url || null)
        : (data.location?.googleMapsUrl !== undefined ? (data.location.googleMapsUrl || null) : (current.googleMapsUrl ?? null)));
    const mapAddress = data.mapAddress !== undefined
      ? (data.mapAddress || null)
      : (data.map_address !== undefined
        ? (data.map_address || null)
        : (data.location?.mapAddress !== undefined ? (data.location.mapAddress || null) : (current.mapAddress ?? null)));

    await this.db.query(
      `UPDATE \`vendors\` SET
        \`name\` = ?,
        \`business_owner\` = ?,
        \`category\` = ?,
        \`subcategory\` = ?,
        \`cover_image\` = ?,
        \`images\` = ?,
        \`logo\` = ?,
        \`starting_price\` = ?,
        \`price_unit\` = ?,
        \`city\` = ?,
        \`area\` = ?,
        \`pincode\` = ?,
        \`latitude\` = ?,
        \`longitude\` = ?,
        \`google_maps_url\` = ?,
        \`map_address\` = ?,
        \`about\` = ?,
        \`services\` = ?,
        \`packages\` = ?,
        \`amenities\` = ?,
        \`portfolio\` = ?,
        \`contact_email\` = ?,
        \`contact_phone\` = ?,
        \`is_live\` = ?,
        \`verified\` = ?,
        \`badge\` = ?,
        \`verification_status\` = ?,
        \`service_status\` = ?,
        \`is_suspended\` = ?,
        \`suspension_reason\` = ?,
        \`suspended_at\` = ?
      WHERE \`id\` = ?`,
      [
        name,
        businessOwner,
        category,
        subcategory,
        coverImage,
        JSON.stringify(finalImagesArray),
        logo,
        startingPrice,
        priceUnit,
        city,
        area,
        pincode,
        latitude,
        longitude,
        googleMapsUrl,
        mapAddress,
        about,
        JSON.stringify(services),
        null,
        JSON.stringify(amenities),
        JSON.stringify(portfolio),
        contactEmail,
        contactPhone,
        isLive,
        verified,
        badge,
        verificationStatus,
        serviceStatus,
        isSuspended,
        suspensionReason,
        suspendedAt,
        id,
      ]
    );

    // Support updating subscription fields if passed by administrator
    if (
      isAdminActor &&
      (
        data.subscriptionPlan !== undefined ||
        data.subscriptionStatus !== undefined ||
        data.subscriptionExpiresAt !== undefined ||
        data.subscriptionAmount !== undefined ||
        data.subscriptionStartDate !== undefined
      )
    ) {
      const subPlan = data.subscriptionPlan !== undefined ? data.subscriptionPlan : (current.subscriptionPlan || null);
      const subStatus = data.subscriptionStatus !== undefined ? data.subscriptionStatus : (current.subscriptionStatus || 'inactive');
      const subAmount = data.subscriptionAmount !== undefined ? (Number(data.subscriptionAmount) || 0) : (current.subscriptionAmount || null);
      const subStart = data.subscriptionStartDate !== undefined
        ? (data.subscriptionStartDate ? new Date(data.subscriptionStartDate).toISOString().slice(0, 19).replace('T', ' ') : null)
        : (current.subscriptionStartDate ? new Date(current.subscriptionStartDate).toISOString().slice(0, 19).replace('T', ' ') : null);
      const subExpires = data.subscriptionExpiresAt !== undefined
        ? (data.subscriptionExpiresAt ? new Date(data.subscriptionExpiresAt).toISOString().slice(0, 19).replace('T', ' ') : null)
        : (current.subscriptionExpiresAt ? new Date(current.subscriptionExpiresAt).toISOString().slice(0, 19).replace('T', ' ') : null);

      await this.db.query(
        `UPDATE \`vendors\` SET
          \`subscription_plan\` = ?,
          \`subscription_status\` = ?,
          \`subscription_amount\` = ?,
          \`subscription_start_date\` = ?,
          \`subscription_expires_at\` = ?
        WHERE \`id\` = ?`,
        [subPlan, subStatus, subAmount, subStart, subExpires, id]
      );
    }

    if (data.packages !== undefined && Array.isArray(data.packages)) {
      await this.syncVendorPackages(id, data.packages);
    }

    return (await this.findById(id, actor))!;
  }

  async suspendService(id: string, suspend: boolean, reason?: string): Promise<Vendor> {
    const current = await this.findById(id);
    if (!current) {
      throw new NotFoundException(`Vendor with ID ${id} not found`);
    }

    const isSuspended = suspend ? 1 : 0;
    const serviceStatus = suspend ? 'suspended' : 'active';
    const isLive = suspend ? 0 : 1;
    const suspensionReason = suspend ? (reason || 'Service suspended by Administrator') : null;
    const suspendedAt = suspend ? new Date() : null;

    await this.db.query(
      `UPDATE \`vendors\` SET
        \`is_suspended\` = ?,
        \`service_status\` = ?,
        \`is_live\` = ?,
        \`suspension_reason\` = ?,
        \`suspended_at\` = ?
      WHERE \`id\` = ?`,
      [isSuspended, serviceStatus, isLive, suspensionReason, suspendedAt, id]
    );

    // Save notification in database for both the vendor and admin
    const vendorTarget = current.contactEmail || (current as any).businessOwner || id;
    if (suspend) {
      // Vendor notification
      await this.db.query(
        `INSERT INTO \`notifications\` (\`id\`, \`user_id\`, \`target_role\`, \`title\`, \`message\`, \`type\`, \`timestamp\`, \`is_read\`, \`link\`)
         VALUES (?, ?, 'vendor', ?, ?, 'alert', 'Just now', 0, '/vendor-dashboard?tab=services')`,
        [
          `notif-${Date.now()}-ven-susp`,
          vendorTarget,
          `Service "${current.name}" Suspended`,
          `Your service listing "${current.name}" has been suspended by admin. Reason: ${suspensionReason}. It is temporarily hidden from customer portal searches.`,
        ]
      ).catch(() => {});

      // Admin notification log
      await this.db.query(
        `INSERT INTO \`notifications\` (\`id\`, \`user_id\`, \`target_role\`, \`title\`, \`message\`, \`type\`, \`timestamp\`, \`is_read\`, \`link\`)
         VALUES (?, 'admin', 'admin', ?, ?, 'alert', 'Just now', 0, '/admin?tab=vendors')`,
        [
          `notif-${Date.now()}-adm-susp`,
          `Service "${current.name}" Suspended`,
          `Admin suspended service listing "${current.name}". Reason: ${suspensionReason}.`,
        ]
      ).catch(() => {});
    } else {
      // Vendor notification
      await this.db.query(
        `INSERT INTO \`notifications\` (\`id\`, \`user_id\`, \`target_role\`, \`title\`, \`message\`, \`type\`, \`timestamp\`, \`is_read\`, \`link\`)
         VALUES (?, ?, 'vendor', ?, ?, 'success', 'Just now', 0, '/vendor-dashboard?tab=services')`,
        [
          `notif-${Date.now()}-ven-react`,
          vendorTarget,
          `Service "${current.name}" Reactivated & Live`,
          `Great news! Your service listing "${current.name}" has been reactivated by admin and is now live on PlanZoo.`,
        ]
      ).catch(() => {});

      // Admin notification log
      await this.db.query(
        `INSERT INTO \`notifications\` (\`id\`, \`user_id\`, \`target_role\`, \`title\`, \`message\`, \`type\`, \`timestamp\`, \`is_read\`, \`link\`)
         VALUES (?, 'admin', 'admin', ?, ?, 'success', 'Just now', 0, '/admin?tab=vendors')`,
        [
          `notif-${Date.now()}-adm-react`,
          `Service "${current.name}" Reactivated`,
          `Service listing "${current.name}" was reactivated and restored to live status.`,
        ]
      ).catch(() => {});
    }

    return (await this.findById(id))!;
  }

  async updateOwner(id: string, businessOwner: string): Promise<Vendor> {
    const current = await this.findById(id);
    if (!current) {
      throw new NotFoundException(`Vendor with ID ${id} not found`);
    }

    await this.db.query(
      `UPDATE \`vendors\` SET \`business_owner\` = ? WHERE \`id\` = ?`,
      [businessOwner ? businessOwner.trim() : null, id]
    );

    return (await this.findById(id))!;
  }

  async delete(id: string): Promise<boolean> {
    await this.db.query('DELETE FROM `vendor_packages` WHERE `vendor_id` = ?', [id]);
    await this.db.query('DELETE FROM `reviews` WHERE `vendor_id` = ?', [id]);
    await this.db.query('DELETE FROM `vendors` WHERE `id` = ?', [id]);
    return true;
  }

  // Direct Package / Subservice CRUD methods for vendor_packages table
  async getPackages(vendorId: string): Promise<VendorPackage[]> {
    const rows = await this.db.query(
      'SELECT * FROM `vendor_packages` WHERE `vendor_id` = ? ORDER BY `display_order` ASC, `created_at` ASC',
      [vendorId]
    );
    return rows.map((r: any) => this.mapPackageRow(r));
  }

  async getPackage(vendorId: string, pkgId: string): Promise<VendorPackage | null> {
    const rows = await this.db.query(
      'SELECT * FROM `vendor_packages` WHERE `vendor_id` = ? AND `id` = ? LIMIT 1',
      [vendorId, pkgId]
    );
    if (!rows || rows.length === 0) return null;
    return this.mapPackageRow(rows[0]);
  }

  private resolveEffectiveIsLive(
    vendor: Partial<Vendor> | null | undefined,
    requestedIsLive: number,
    isSuspended: number | boolean,
    isAdminActor: boolean,
  ): number {
    if (isAdminActor) return requestedIsLive ? 1 : 0;
    const hasActiveUnexpiredSub =
      vendor?.subscriptionStatus === 'active' &&
      Boolean(vendor?.subscriptionExpiresAt) &&
      new Date(vendor.subscriptionExpiresAt!).getTime() > Date.now();
    return Boolean(isSuspended) || !hasActiveUnexpiredSub ? 0 : (requestedIsLive ? 1 : 0);
  }

  async createPackage(vendorId: string, pkgData: any, actor?: AuthenticatedUser): Promise<VendorPackage> {
    const isAdminActor = actor?.role === 'admin';
    const vendor = await this.findById(vendorId, actor);
    if (vendor) {
      const limits = await this.resolveSubscriptionLimits(vendor.subscriptionPlan, vendor.subscriptionStatus, vendor.subscriptionExpiresAt);
      const existing = await this.getPackages(vendorId);
      if (existing.length >= limits.maxSubServices) {
        throw new BadRequestException(
          `Subscription plan limit reached! Your ${limits.tierName} allows up to ${limits.maxSubServices} sub-service(s). You have reached this limit (${existing.length} sub-services registered). Please upgrade your subscription plan to add more sub-services.`
        );
      }
    }

    let id = pkgData.id || generateId('pkg');
    const taken: any[] = await this.db.query('SELECT `id` FROM `vendor_packages` WHERE `id` = ? LIMIT 1', [id]);
    if (taken.length > 0) {
      id = `pkg-${randomUUID()}`;
    }
    const requestedIsLive = pkgData.isLive !== undefined ? (pkgData.isLive ? 1 : 0) : 0;
    const isLive = this.resolveEffectiveIsLive(vendor, requestedIsLive, vendor?.isSuspended || false, isAdminActor);
    const price = Number.isFinite(Number(pkgData.price)) ? Math.max(0, Math.round(Number(pkgData.price))) : 0;
    await this.db.query(
      `INSERT INTO \`vendor_packages\` (
        \`id\`, \`vendor_id\`, \`name\`, \`price\`, \`description\`, \`popular\`,
        \`features\`, \`media\`, \`images\`, \`video\`, \`is_live\`, \`display_order\`
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        vendorId,
        pkgData.name || 'Package',
        price,
        pkgData.description || '',
        pkgData.popular ? 1 : 0,
        JSON.stringify(Array.isArray(pkgData.features) ? pkgData.features : []),
        JSON.stringify(Array.isArray(pkgData.media) ? pkgData.media : []),
        JSON.stringify(Array.isArray(pkgData.images) ? pkgData.images : []),
        pkgData.video || '',
        isLive,
        pkgData.displayOrder || 0,
      ]
    );
    return (await this.getPackage(vendorId, id))!;
  }

  async updatePackage(vendorId: string, pkgId: string, pkgData: any, actor?: AuthenticatedUser): Promise<VendorPackage> {
    const isAdminActor = actor?.role === 'admin';
    const [current, vendor] = await Promise.all([
      this.getPackage(vendorId, pkgId),
      this.findById(vendorId, actor),
    ]);
    if (!current) {
      throw new NotFoundException(`Package with ID ${pkgId} not found under vendor ${vendorId}`);
    }
    const name = pkgData.name !== undefined ? pkgData.name : current.name;
    const rawPrice = pkgData.price !== undefined ? Number(pkgData.price) : current.price;
    const price = Number.isFinite(rawPrice) ? Math.max(0, Math.round(rawPrice)) : 0;
    const description = pkgData.description !== undefined ? pkgData.description : current.description;
    const popular = pkgData.popular !== undefined ? (pkgData.popular ? 1 : 0) : (current.popular ? 1 : 0);
    const features = pkgData.features !== undefined ? pkgData.features : current.features;
    const media = pkgData.media !== undefined ? pkgData.media : (current as any).media;
    const images = pkgData.images !== undefined ? pkgData.images : current.images;
    const video = pkgData.video !== undefined ? pkgData.video : current.video;
    const requestedIsLive = pkgData.isLive !== undefined ? (pkgData.isLive ? 1 : 0) : (current.isLive ? 1 : 0);
    const isLive = this.resolveEffectiveIsLive(vendor, requestedIsLive, vendor?.isSuspended || false, isAdminActor);
    const displayOrder = pkgData.displayOrder !== undefined ? Number(pkgData.displayOrder) : 0;

    await this.db.query(
      `UPDATE \`vendor_packages\` SET
        \`name\` = ?,
        \`price\` = ?,
        \`description\` = ?,
        \`popular\` = ?,
        \`features\` = ?,
        \`media\` = ?,
        \`images\` = ?,
        \`video\` = ?,
        \`is_live\` = ?,
        \`display_order\` = ?
      WHERE \`id\` = ? AND \`vendor_id\` = ?`,
      [
        name,
        price,
        description,
        popular,
        JSON.stringify(Array.isArray(features) ? features : []),
        JSON.stringify(Array.isArray(media) ? media : []),
        JSON.stringify(Array.isArray(images) ? images : []),
        video || '',
        isLive,
        displayOrder,
        pkgId,
        vendorId,
      ]
    );
    return (await this.getPackage(vendorId, pkgId))!;
  }

  async deletePackage(vendorId: string, pkgId: string): Promise<boolean> {
    await this.db.query('DELETE FROM `vendor_packages` WHERE `id` = ? AND `vendor_id` = ?', [
      pkgId,
      vendorId,
    ]);
    return true;
  }

  // ============================================================
  // VENDOR VISIT COUNT & VISITOR ANALYTICS
  // ============================================================

  async recordVisit(vendorId: string, data: any) {
    // Strictly ignore visits from unauthenticated visitors (without login)
    const rawVisitorId = data.visitorId;
    if (
      !rawVisitorId ||
      typeof rawVisitorId !== 'string' ||
      rawVisitorId.startsWith('guest-') ||
      rawVisitorId.trim() === '' ||
      rawVisitorId.toLowerCase() === 'anonymous'
    ) {
      return { ignored: true, message: 'Visit not recorded: only visits from logged-in users are counted.' };
    }

    const visitorId = rawVisitorId.trim();

    // Verify that visitor exists as a registered user in MySQL database
    const userRows: any[] = await this.db.query('SELECT id, name FROM `users` WHERE `id` = ? LIMIT 1', [visitorId]);
    if (!userRows || userRows.length === 0) {
      return { ignored: true, message: 'Visit not recorded: visitor is not a registered logged-in user.' };
    }

    const realUser = userRows[0];
    const visitorName = realUser.name || data.visitorName || 'Registered Customer';
    const id = 'vis-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7);
    const pageUrl = data.pageUrl || `/vendors/${vendorId}`;
    const subserviceId = data.subserviceId || null;
    const subserviceName = data.subserviceName || null;
    const city = data.city || '';
    const referrer = data.referrer || 'Direct';
    const device = data.device || 'Unknown';
    const ipAddress = data.ipAddress || null;

    await this.db.query(
      `INSERT INTO \`vendor_visits\` (\`id\`, \`vendor_id\`, \`visitor_id\`, \`visitor_name\`, \`page_url\`, \`subservice_id\`, \`subservice_name\`, \`city\`, \`referrer\`, \`device\`, \`ip_address\`, \`visited_at\`)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [id, vendorId, visitorId, visitorName, pageUrl, subserviceId, subserviceName, city, referrer, device, ipAddress]
    );

    return { id, vendorId, visitorId, visitedAt: new Date().toISOString() };
  }

  // ============================================================
  // VENDOR LEADS TRACKING & ANALYTICS (Chat, WhatsApp, Call)
  // ============================================================

  async recordLead(vendorId: string, data: any) {
    const customerId = data.customerId || null;
    const customerName = data.customerName || 'Anonymous Customer';
    const customerPhone = data.customerPhone || null;
    const customerEmail = data.customerEmail || null;
    const type = data.type || 'chat'; // 'chat' | 'whatsapp' | 'call'
    const subserviceId = data.subserviceId || null;
    const subserviceName = data.subserviceName || null;
    const notes = data.notes || null;

    // Deduplication check: if a lead of the same type from this customer was already recorded for this vendor in the last 15 minutes, do not duplicate
    try {
      const recentCheck: any = await this.db.query(
        `SELECT id, created_at FROM \`vendor_leads\` 
         WHERE vendor_id = ? 
           AND type = ? 
           AND (
             (customer_id IS NOT NULL AND customer_id = ?) 
             OR (customer_email IS NOT NULL AND customer_email != '' AND customer_email = ?) 
             OR (customer_phone IS NOT NULL AND customer_phone != '' AND customer_phone = ?) 
             OR customer_name = ?
           )
           AND created_at >= SUBDATE(NOW(), INTERVAL 15 MINUTE)
         ORDER BY created_at DESC LIMIT 1`,
        [vendorId, type, customerId || '', customerEmail || '', customerPhone || '', customerName]
      );

      if (recentCheck && recentCheck.length > 0) {
        return {
          id: recentCheck[0].id,
          vendorId,
          customerName,
          type,
          subserviceName,
          createdAt: recentCheck[0].created_at,
          isDuplicate: true,
        };
      }
    } catch {}

    const id = 'lead-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7);
    const vendorName = data.vendorName || null;

    await this.db.query(
      `INSERT INTO \`vendor_leads\` (\`id\`, \`vendor_id\`, \`vendor_name\`, \`customer_id\`, \`customer_name\`, \`customer_phone\`, \`customer_email\`, \`type\`, \`subservice_id\`, \`subservice_name\`, \`notes\`, \`created_at\`)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        id,
        vendorId,
        vendorName,
        customerId,
        customerName,
        customerPhone,
        customerEmail,
        type,
        subserviceId,
        subserviceName,
        notes,
      ]
    );

    return {
      id,
      vendorId,
      customerName,
      type,
      subserviceName,
      createdAt: new Date().toISOString(),
    };
  }

  async getLeadAnalytics(vendorIds: string[]) {
    let targetIds = Array.isArray(vendorIds) ? vendorIds.filter(Boolean) : [];
    if (targetIds.length === 0) {
      const allVendors: any = await this.db.query('SELECT id FROM `vendors`');
      targetIds = allVendors.map((v: any) => v.id);
    }
    if (targetIds.length === 0) {
      return {
        totalLeads: 0,
        chatLeads: 0,
        whatsappLeads: 0,
        callLeads: 0,
        todayLeads: 0,
        monthLeads: 0,
        leads: [],
      };
    }

    const placeholders = targetIds.map(() => '?').join(',');

    const totalRows: any = await this.db.query(
      `SELECT COUNT(*) as count FROM \`vendor_leads\` WHERE vendor_id IN (${placeholders})`,
      targetIds
    );

    // Current month leads (automatically resets when month changes)
    const monthRows: any = await this.db.query(
      `SELECT COUNT(*) as count FROM \`vendor_leads\` 
       WHERE vendor_id IN (${placeholders}) 
         AND YEAR(created_at) = YEAR(CURDATE()) 
         AND MONTH(created_at) = MONTH(CURDATE())`,
      targetIds
    );

    const monthTypeRows: any = await this.db.query(
      `SELECT type, COUNT(*) as count FROM \`vendor_leads\` 
       WHERE vendor_id IN (${placeholders}) 
         AND YEAR(created_at) = YEAR(CURDATE()) 
         AND MONTH(created_at) = MONTH(CURDATE()) 
       GROUP BY type`,
      targetIds
    );

    const todayRows: any = await this.db.query(
      `SELECT COUNT(*) as count FROM \`vendor_leads\` 
       WHERE vendor_id IN (${placeholders}) 
         AND DATE(created_at) = CURDATE()`,
      targetIds
    );

    const listRows: any = await this.db.query(
      `SELECT * FROM \`vendor_leads\` 
       WHERE vendor_id IN (${placeholders}) 
         AND YEAR(created_at) = YEAR(CURDATE()) 
         AND MONTH(created_at) = MONTH(CURDATE()) 
       ORDER BY created_at DESC LIMIT 150`,
      targetIds
    );

    const monthTypeCounts: Record<string, number> = {};
    for (const r of monthTypeRows) {
      monthTypeCounts[r.type] = Number(r.count) || 0;
    }

    const currentMonthCount = Number(monthRows[0]?.count) || 0;
    const allTimeCount = Number(totalRows[0]?.count) || 0;

    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    const now = new Date();
    const monthLabel = `${monthNames[now.getMonth()]} ${now.getFullYear()}`;

    return {
      totalLeads: currentMonthCount,
      allTimeLeads: allTimeCount,
      chatLeads: monthTypeCounts['chat'] || 0,
      whatsappLeads: monthTypeCounts['whatsapp'] || 0,
      callLeads: monthTypeCounts['call'] || 0,
      todayLeads: Number(todayRows[0]?.count) || 0,
      monthLeads: currentMonthCount,
      monthLabel,
      leads: listRows.map((r: any) => ({
        id: r.id,
        vendorId: r.vendor_id,
        vendorName: r.vendor_name,
        customerId: r.customer_id,
        customerName: r.customer_name || 'Customer',
        customerPhone: r.customer_phone || '',
        customerEmail: r.customer_email || '',
        type: r.type,
        subserviceId: r.subservice_id,
        subserviceName: r.subservice_name || 'General Inquiry',
        notes: r.notes || '',
        createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
      })),
    };
  }

  async getVisitAnalytics(vendorIds: string[]) {
    let targetIds = Array.isArray(vendorIds) ? vendorIds.filter(Boolean) : [];
    if (targetIds.length === 0) {
      const allVendors: any = await this.db.query('SELECT id FROM `vendors`');
      targetIds = allVendors.map((v: any) => v.id);
    }
    if (targetIds.length === 0) {
      return this.getEmptyAnalytics();
    }

    const placeholders = targetIds.map(() => '?').join(',');

    // ==========================================================
    // A. DAY STATS (Today, Yesterday, Hourly Breakdown)
    // ==========================================================
    const [todayCountRow]: any = await this.db.query(
      `SELECT COUNT(*) as count, COUNT(DISTINCT visitor_id) as uniqueCount 
       FROM \`vendor_visits\` 
       WHERE vendor_id IN (${placeholders}) AND DATE(visited_at) = CURDATE()`,
      targetIds
    );
    const todayTotal = Number(todayCountRow?.count || 0);
    const uniqueVisitorsToday = Number(todayCountRow?.uniqueCount || 0);

    const [yesterdayCountRow]: any = await this.db.query(
      `SELECT COUNT(*) as count 
       FROM \`vendor_visits\` 
       WHERE vendor_id IN (${placeholders}) AND DATE(visited_at) = SUBDATE(CURDATE(), 1)`,
      targetIds
    );
    const yesterdayTotal = Number(yesterdayCountRow?.count || 0);

    // Hourly distribution today (00 to 23)
    const hourlyRows: any = await this.db.query(
      `SELECT HOUR(visited_at) as hr, COUNT(*) as count 
       FROM \`vendor_visits\` 
       WHERE vendor_id IN (${placeholders}) AND DATE(visited_at) = CURDATE()
       GROUP BY HOUR(visited_at)
       ORDER BY hr ASC`,
      targetIds
    );
    const hourlyMap: Record<number, number> = {};
    for (const r of hourlyRows || []) {
      hourlyMap[Number(r.hr)] = Number(r.count);
    }
    const hourly = [];
    let maxHourVisits = 0;
    let peakHourIndex = 14;
    for (let h = 0; h < 24; h++) {
      const visits = hourlyMap[h] || 0;
      if (visits > maxHourVisits) {
        maxHourVisits = visits;
        peakHourIndex = h;
      }
      const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
      const ampm = h >= 12 ? 'PM' : 'AM';
      hourly.push({
        hour: `${h.toString().padStart(2, '0')}:00`,
        label: `${hour12} ${ampm}`,
        visits,
      });
    }

    const peakHour = maxHourVisits > 0
      ? `${peakHourIndex === 0 ? 12 : peakHourIndex > 12 ? peakHourIndex - 12 : peakHourIndex}:00 ${peakHourIndex >= 12 ? 'PM' : 'AM'} - ${((peakHourIndex % 12) + 1)}:00 ${peakHourIndex >= 12 ? 'PM' : 'AM'}`
      : 'No visits yet';

    // Subservices viewed today
    const subservicesToday: any = await this.db.query(
      `SELECT COALESCE(subservice_name, 'General Portfolio') as name, COUNT(*) as visits 
       FROM \`vendor_visits\` 
       WHERE vendor_id IN (${placeholders}) AND DATE(visited_at) = CURDATE()
       GROUP BY name 
       ORDER BY visits DESC 
       LIMIT 8`,
      targetIds
    );

    // Recent visitor activity logs
    const recentLogs: any = await this.db.query(
      `SELECT id, visitor_name, city, device, referrer, subservice_name, visited_at
       FROM \`vendor_visits\`
       WHERE vendor_id IN (${placeholders})
       ORDER BY visited_at DESC
       LIMIT 15`,
      targetIds
    );

    // ==========================================================
    // B. MONTH STATS (This Month, Last Month, Daily Trend, Weekly)
    // ==========================================================
    const [monthCountRow]: any = await this.db.query(
      `SELECT COUNT(*) as count, COUNT(DISTINCT visitor_id) as uniqueCount 
       FROM \`vendor_visits\` 
       WHERE vendor_id IN (${placeholders}) 
         AND YEAR(visited_at) = YEAR(CURDATE()) 
         AND MONTH(visited_at) = MONTH(CURDATE())`,
      targetIds
    );
    const monthTotal = Number(monthCountRow?.count || 0);
    const uniqueVisitorsMonth = Number(monthCountRow?.uniqueCount || 0);

    const [lastMonthCountRow]: any = await this.db.query(
      `SELECT COUNT(*) as count 
       FROM \`vendor_visits\` 
       WHERE vendor_id IN (${placeholders}) 
         AND visited_at >= DATE_SUB(DATE_FORMAT(CURDATE(), '%Y-%m-01'), INTERVAL 1 MONTH)
         AND visited_at < DATE_FORMAT(CURDATE(), '%Y-%m-01')`,
      targetIds
    );
    const lastMonthTotal = Number(lastMonthCountRow?.count || 0);

    // Daily breakdown for this month
    const dailyMonthRows: any = await this.db.query(
      `SELECT DAY(visited_at) as d, DATE_FORMAT(visited_at, '%e %b') as label, COUNT(*) as count
       FROM \`vendor_visits\`
       WHERE vendor_id IN (${placeholders})
         AND YEAR(visited_at) = YEAR(CURDATE())
         AND MONTH(visited_at) = MONTH(CURDATE())
       GROUP BY DAY(visited_at), label
       ORDER BY d ASC`,
      targetIds
    );
    const currentDay = new Date().getDate();
    const dailyMonthMap: Record<number, { label: string; count: number }> = {};
    for (const r of dailyMonthRows || []) {
      dailyMonthMap[Number(r.d)] = { label: r.label, count: Number(r.count) };
    }
    const monthDaily = [];
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentMonthName = monthNames[new Date().getMonth()];
    for (let d = 1; d <= currentDay; d++) {
      monthDaily.push({
        day: d,
        label: dailyMonthMap[d]?.label || `${d} ${currentMonthName}`,
        visits: dailyMonthMap[d]?.count || 0,
      });
    }

    // Weekly breakdown for this month
    const weeklyTotals = [
      { week: 'Week 1 (Days 1-7)', visits: 0 },
      { week: 'Week 2 (Days 8-14)', visits: 0 },
      { week: 'Week 3 (Days 15-21)', visits: 0 },
      { week: 'Week 4 (Days 22-31)', visits: 0 },
    ];
    for (const item of monthDaily) {
      if (item.day <= 7) weeklyTotals[0].visits += item.visits;
      else if (item.day <= 14) weeklyTotals[1].visits += item.visits;
      else if (item.day <= 21) weeklyTotals[2].visits += item.visits;
      else weeklyTotals[3].visits += item.visits;
    }

    // Top traffic sources this month
    const monthSources: any = await this.db.query(
      `SELECT COALESCE(referrer, 'Direct / Search') as source, COUNT(*) as count 
       FROM \`vendor_visits\`
       WHERE vendor_id IN (${placeholders})
         AND YEAR(visited_at) = YEAR(CURDATE())
         AND MONTH(visited_at) = MONTH(CURDATE())
       GROUP BY source
       ORDER BY count DESC
       LIMIT 6`,
      targetIds
    );

    // Subservices viewed this month
    const subservicesMonth: any = await this.db.query(
      `SELECT COALESCE(subservice_name, 'General Portfolio') as name, COUNT(*) as visits 
       FROM \`vendor_visits\` 
       WHERE vendor_id IN (${placeholders})
         AND YEAR(visited_at) = YEAR(CURDATE())
         AND MONTH(visited_at) = MONTH(CURDATE())
       GROUP BY name 
       ORDER BY visits DESC 
       LIMIT 8`,
      targetIds
    );

    // ==========================================================
    // C. OVER ALL STATS (All-Time, Devices, Cities, Conversion)
    // ==========================================================
    const [overallRow]: any = await this.db.query(
      `SELECT COUNT(*) as count, COUNT(DISTINCT visitor_id) as uniqueCount 
       FROM \`vendor_visits\` 
       WHERE vendor_id IN (${placeholders})`,
      targetIds
    );
    const overallTotal = Number(overallRow?.count || 0);
    const overallUnique = Number(overallRow?.uniqueCount || 0);

    const [inquiryRow]: any = await this.db.query(
      `SELECT COUNT(*) as count FROM \`chat_threads\` WHERE vendor_id IN (${placeholders})`,
      targetIds
    );
    const totalInquiries = Number(inquiryRow?.count || 0);

    // Device breakdown all-time
    const deviceRows: any = await this.db.query(
      `SELECT COALESCE(device, 'Desktop') as device, COUNT(*) as count 
       FROM \`vendor_visits\`
       WHERE vendor_id IN (${placeholders})
       GROUP BY device
       ORDER BY count DESC`,
      targetIds
    );

    // City breakdown all-time
    const cityRows: any = await this.db.query(
      `SELECT COALESCE(city, 'Bhilai') as city, COUNT(*) as count 
       FROM \`vendor_visits\`
       WHERE vendor_id IN (${placeholders})
       GROUP BY city
       ORDER BY count DESC
       LIMIT 8`,
      targetIds
    );

    // All-time Subservices distribution
    const subservicesOverall: any = await this.db.query(
      `SELECT COALESCE(subservice_name, 'General Portfolio') as name, COUNT(*) as visits 
       FROM \`vendor_visits\` 
       WHERE vendor_id IN (${placeholders})
       GROUP BY name 
       ORDER BY visits DESC 
       LIMIT 8`,
      targetIds
    );

    // 6-Month trajectory
    const monthlyHistoryRows: any = await this.db.query(
      `SELECT DATE_FORMAT(visited_at, '%b %Y') as monthLabel, 
              YEAR(visited_at) as yr, MONTH(visited_at) as mo, COUNT(*) as count
       FROM \`vendor_visits\`
       WHERE vendor_id IN (${placeholders})
         AND visited_at >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
       GROUP BY yr, mo, monthLabel
       ORDER BY yr ASC, mo ASC`,
      targetIds
    );

    // Lead Analytics (Chat, WhatsApp, Call)
    const leadAnalytics = await this.getLeadAnalytics(targetIds);

    return {
      day: {
        todayTotal,
        yesterdayTotal,
        percentChange: yesterdayTotal > 0 ? Math.round(((todayTotal - yesterdayTotal) / yesterdayTotal) * 100) : (todayTotal > 0 ? 100 : 0),
        uniqueVisitorsToday,
        peakHour,
        hourly,
        subservicesToday: subservicesToday || [],
        recentLogs: (recentLogs || []).map((l: any) => ({
          id: l.id,
          visitorName: l.visitor_name,
          city: l.city,
          device: l.device,
          referrer: l.referrer,
          subserviceName: l.subservice_name,
          visitedAt: l.visited_at,
        })),
      },
      month: {
        monthTotal,
        lastMonthTotal,
        percentChange: lastMonthTotal > 0 ? Math.round(((monthTotal - lastMonthTotal) / lastMonthTotal) * 100) : (monthTotal > 0 ? 100 : 0),
        uniqueVisitorsMonth,
        dailyAverage: currentDay > 0 ? Math.round(monthTotal / currentDay) : monthTotal,
        conversionRate: monthTotal > 0 ? Number(((totalInquiries / monthTotal) * 100).toFixed(1)) : 0,
        daily: monthDaily,
        weekly: weeklyTotals,
        topSources: (monthSources || []).map((s: any) => ({
          source: s.source,
          count: Number(s.count),
          percentage: monthTotal > 0 ? Math.round((Number(s.count) / monthTotal) * 100) : 0,
        })),
        subservicesMonth: subservicesMonth || [],
      },
      overall: {
        totalVisits: overallTotal,
        uniqueVisitors: overallUnique,
        totalInquiries,
        conversionRate: overallTotal > 0 ? Number(((totalInquiries / overallTotal) * 100).toFixed(1)) : 0,
        byDevice: (deviceRows || []).map((d: any) => ({
          device: d.device,
          visits: Number(d.count),
          percentage: overallTotal > 0 ? Math.round((Number(d.count) / overallTotal) * 100) : 0,
        })),
        byCity: (cityRows || []).map((c: any) => ({
          city: c.city,
          visits: Number(c.count),
          percentage: overallTotal > 0 ? Math.round((Number(c.count) / overallTotal) * 100) : 0,
        })),
        bySubservice: subservicesOverall || [],
        monthlyHistory: (monthlyHistoryRows || []).map((m: any) => ({
          monthLabel: m.monthLabel,
          visits: Number(m.count),
        })),
      },
      leads: leadAnalytics,
    };
  }

  private getEmptyAnalytics() {
    return {
      day: {
        todayTotal: 0,
        yesterdayTotal: 0,
        percentChange: 0,
        uniqueVisitorsToday: 0,
        peakHour: 'N/A',
        hourly: [],
        subservicesToday: [],
        recentLogs: [],
      },
      month: {
        monthTotal: 0,
        lastMonthTotal: 0,
        percentChange: 0,
        uniqueVisitorsMonth: 0,
        dailyAverage: 0,
        conversionRate: 0,
        daily: [],
        weekly: [],
        topSources: [],
        subservicesMonth: [],
      },
      overall: {
        totalVisits: 0,
        uniqueVisitors: 0,
        totalInquiries: 0,
        conversionRate: 0,
        byDevice: [],
        byCity: [],
        bySubservice: [],
        monthlyHistory: [],
      },
      leads: {
        totalLeads: 0,
        chatLeads: 0,
        whatsappLeads: 0,
        callLeads: 0,
        todayLeads: 0,
        monthLeads: 0,
        leads: [],
      },
    };
  }

  async subscribeVendor(
    vendorId: string,
    dto: {
      planDuration: 'monthly' | '6months' | 'yearly';
      amount: number;
      paymentMethod?: string;
      tier?: string;
    },
    actor?: AuthenticatedUser,
  ): Promise<{ vendor: Vendor; subscription: VendorSubscription }> {
    const current = await this.findById(vendorId, actor);
    if (!current) {
      throw new NotFoundException(`Vendor with ID ${vendorId} not found`);
    }

    const duration = dto.planDuration || 'monthly';
    let amount = Number(dto.amount) || 0;
    const paymentMethod = dto.paymentMethod || 'UPI';
    const tier = (dto.tier || '').trim();

    // Enforce authoritative server-side plan pricing from subscription_plans table
    try {
      const planRows: any[] = await this.db.query(
        'SELECT `id`, `name`, `monthly_price`, `six_month_price`, `yearly_price` FROM `subscription_plans` WHERE `is_active` = 1'
      );
      if (Array.isArray(planRows) && planRows.length > 0) {
        const lowerTier = tier.toLowerCase();
        const matchedPlan = lowerTier
          ? planRows.find((p) => {
              const pName = String(p.name || '').toLowerCase();
              const pId = String(p.id || '').toLowerCase();
              return pId === lowerTier || pName === lowerTier || pName.includes(lowerTier) || lowerTier.includes(pName);
            })
          : planRows[0];
        if (matchedPlan) {
          const serverPrice =
            duration === 'yearly'
              ? Number(matchedPlan.yearly_price)
              : duration === '6months'
              ? Number(matchedPlan.six_month_price)
              : Number(matchedPlan.monthly_price);
          if (Number.isFinite(serverPrice) && serverPrice > 0) {
            amount = serverPrice;
          }
        }
      }
    } catch {}

    const planName = tier ? `${duration}_${tier}` : duration;
    const subId = `sub-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const txnId = `PLZ-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const now = new Date();

    // Enforce business rule: A vendor with an active unexpired plan CANNOT take another plan until the current one expires!
    if (
      current.subscriptionExpiresAt &&
      new Date(current.subscriptionExpiresAt).getTime() > now.getTime() &&
      current.subscriptionStatus === 'active'
    ) {
      const activeExpiry = new Date(current.subscriptionExpiresAt);
      const formattedDate = this.formatDisplayDate(activeExpiry);
      const planInfo = this.parsePlanDetails(current.subscriptionPlan, current.subscriptionAmount);
      throw new BadRequestException(
        `Active subscription in effect! You already have an active subscription (${planInfo.planLabel}) valid until ${formattedDate}. You cannot take or switch to another plan until your current subscription expires.`
      );
    }

    const startDate = now;
    const expiresAt = new Date(now);
    if (duration === 'monthly') {
      expiresAt.setMonth(expiresAt.getMonth() + 1);
    } else if (duration === '6months') {
      expiresAt.setMonth(expiresAt.getMonth() + 6);
    } else if (duration === 'yearly') {
      expiresAt.setFullYear(expiresAt.getFullYear() + 1);
    } else {
      expiresAt.setMonth(expiresAt.getMonth() + 1);
    }

    const formatSqlDate = (d: Date) => d.toISOString().slice(0, 19).replace('T', ' ');
    const sqlStartDate = formatSqlDate(startDate);
    const sqlExpiresAt = formatSqlDate(expiresAt);

    const isPremium = planName.toLowerCase().includes('premium');
    const isGrowth = planName.toLowerCase().includes('growth');
    const badge = isPremium ? 'Premium Partner' : isGrowth ? 'Growth Partner' : 'Verified Partner';
    const featured = isPremium ? 1 : 0;

    // Atomically expire prior subscriptions, insert the new subscription, and activate vendor listing
    await this.db.withTransaction(async (conn) => {
      await conn.query(
        'UPDATE `vendor_subscriptions` SET `status` = "expired" WHERE `vendor_id` = ?',
        [vendorId]
      );

      await conn.query(
        `INSERT INTO \`vendor_subscriptions\` (
          \`id\`, \`vendor_id\`, \`plan_duration\`, \`amount\`, \`payment_method\`,
          \`transaction_id\`, \`status\`, \`start_date\`, \`expires_at\`
        ) VALUES (?, ?, ?, ?, ?, ?, 'completed', ?, ?)`,
        [subId, vendorId, planName, amount, paymentMethod, txnId, sqlStartDate, sqlExpiresAt]
      );

      await conn.query(
        `UPDATE \`vendors\` SET
          \`is_live\` = 1,
          \`subscription_plan\` = ?,
          \`subscription_status\` = 'active',
          \`subscription_amount\` = ?,
          \`subscription_start_date\` = ?,
          \`subscription_expires_at\` = ?,
          \`featured\` = ?,
          \`badge\` = ?
        WHERE \`id\` = ?`,
        [planName, amount, sqlStartDate, sqlExpiresAt, featured, badge, vendorId]
      );
    });

    const updatedVendor = await this.findById(vendorId, actor);
    const subscription: VendorSubscription = {
      id: subId,
      vendorId,
      planDuration: duration,
      amount,
      paymentMethod,
      transactionId: txnId,
      status: 'completed',
      startDate: startDate.toISOString(),
      expiresAt: expiresAt.toISOString(),
      createdAt: now.toISOString(),
    };

    return { vendor: updatedVendor!, subscription };
  }

  async getSubscriptions(vendorId: string): Promise<VendorSubscription[]> {
    const rows = await this.db.query(
      'SELECT * FROM `vendor_subscriptions` WHERE `vendor_id` = ? ORDER BY `created_at` DESC',
      [vendorId]
    );
    return rows.map((r: any) => ({
      id: r.id,
      vendorId: r.vendor_id,
      planDuration: r.plan_duration,
      amount: Number(r.amount) || 0,
      paymentMethod: r.payment_method || 'UPI',
      transactionId: r.transaction_id,
      status: r.status,
      startDate: r.start_date ? new Date(r.start_date).toISOString() : '',
      expiresAt: r.expires_at ? new Date(r.expires_at).toISOString() : '',
      createdAt: r.created_at ? new Date(r.created_at).toISOString() : '',
    }));
  }

  private parseCountToken(token?: string | null): number | null {
    if (!token) return null;
    const t = token.toLowerCase().trim();
    const num = parseInt(t, 10);
    if (!isNaN(num) && num > 0) return num;
    const words: Record<string, number> = {
      one: 1, two: 2, three: 3, four: 4, five: 5,
      six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
      fifteen: 15, twenty: 20, thirty: 30, fifty: 50,
    };
    return words[t] ?? null;
  }

  private extractLimitsFromPlanRow(planRow: any, fallbackTier: 'starter' | 'growth' | 'premium') {
    const baseDefaults =
      fallbackTier === 'premium'
        ? { maxServices: 10, maxSubServices: 10, maxPhotos: 30 }
        : fallbackTier === 'growth'
        ? { maxServices: 3, maxSubServices: 3, maxPhotos: 15 }
        : { maxServices: 1, maxSubServices: 1, maxPhotos: 5 };

    let features: string[] = [];
    try {
      const raw = typeof planRow?.features === 'string' ? JSON.parse(planRow.features) : planRow?.features;
      if (Array.isArray(raw)) features = raw.map((f: any) => String(f || ''));
    } catch {
      features = [];
    }

    let maxServices = baseDefaults.maxServices;
    let maxSubServices = baseDefaults.maxSubServices;
    let maxPhotos = baseDefaults.maxPhotos;

    for (const line of features) {
      const svcMatch = line.match(/\b(one|two|three|four|five|six|seven|eight|nine|ten|\d+)\s+service\s+listing/i);
      if (svcMatch) {
        const parsed = this.parseCountToken(svcMatch[1]);
        if (parsed !== null) maxServices = parsed;
      }
      const subMatch = line.match(/\b(one|two|three|four|five|six|seven|eight|nine|ten|\d+)\s+sub-?service/i);
      if (subMatch) {
        const parsed = this.parseCountToken(subMatch[1]);
        if (parsed !== null) maxSubServices = parsed;
      }
      const photoMatch = line.match(/\b(one|two|three|four|five|six|seven|eight|nine|ten|fifteen|twenty|thirty|fifty|\d+)\s+(?:service\s+)?photo/i);
      if (photoMatch) {
        const parsed = this.parseCountToken(photoMatch[1]);
        if (parsed !== null) maxPhotos = parsed;
      }
    }

    return { maxServices, maxSubServices, maxPhotos };
  }

  // Enforce Subscription Plan Rules & Limits dynamically from database `subscription_plans`
  public async resolveSubscriptionLimits(rawPlan?: string | null, status?: string | null, expiresAt?: Date | string | null): Promise<{
    tier: 'starter' | 'growth' | 'premium';
    tierName: string;
    maxServices: number;
    maxSubServices: number;
    maxPhotos: number;
    isActive: boolean;
  }> {
    const base = this.getSubscriptionLimits(rawPlan, status, expiresAt);
    try {
      const planRows: any[] = await this.db.query(
        'SELECT `id`, `name`, `monthly_price`, `six_month_price`, `yearly_price`, `features` FROM `subscription_plans` WHERE `is_active` = 1 ORDER BY `display_order` ASC'
      );
      if (Array.isArray(planRows) && planRows.length > 0) {
        const str = (rawPlan || '').toLowerCase();
        const matched =
          planRows.find((p: any) => str && (str.includes(String(p.id).toLowerCase()) || str.includes(String(p.name).toLowerCase()))) ||
          planRows.find((p: any) => String(p.id).toLowerCase() === base.tier || String(p.name).toLowerCase().includes(base.tier));
        if (matched) {
          const parsedLimits = this.extractLimitsFromPlanRow(matched, base.tier);
          return {
            ...base,
            tierName: `${matched.name} Plan`,
            ...parsedLimits,
          };
        }
      }
    } catch {
      // Fallback safely to base tier limits if table unavailable
    }
    return base;
  }

  // Synchronous baseline limits resolver
  public getSubscriptionLimits(rawPlan?: string | null, status?: string | null, expiresAt?: Date | string | null): {
    tier: 'starter' | 'growth' | 'premium';
    tierName: string;
    maxServices: number;
    maxSubServices: number;
    maxPhotos: number;
    isActive: boolean;
  } {
    const isExpired = expiresAt ? new Date(expiresAt).getTime() < Date.now() : true;
    const isActive = status === 'active' && !isExpired;
    const { tierName } = this.parsePlanDetails(rawPlan);

    if (tierName.toLowerCase().includes('premium')) {
      return { tier: 'premium', tierName: `${tierName} Plan`, maxServices: 10, maxSubServices: 10, maxPhotos: 30, isActive };
    }
    if (tierName.toLowerCase().includes('growth')) {
      return { tier: 'growth', tierName: `${tierName} Plan`, maxServices: 3, maxSubServices: 3, maxPhotos: 15, isActive };
    }
    return { tier: 'starter', tierName: `${tierName} Plan`, maxServices: 1, maxSubServices: 1, maxPhotos: 5, isActive };
  }

  // Parse raw plan string into display Tier and Duration using DB plan pricing when available
  private parsePlanDetails(rawPlan?: string | null, amount?: number, dbPlanRows: any[] = []) {
    if (!rawPlan) {
      return { tierName: 'Starter', durationLabel: 'Standard Plan', planLabel: 'Starter (Standard Plan)' };
    }
    const str = rawPlan.toLowerCase();
    let durationLabel = 'Monthly';
    if (str.includes('year') || str.includes('annual')) {
      durationLabel = 'Yearly';
    } else if (str.includes('6month') || str.includes('six_month') || str.includes('half_year')) {
      durationLabel = '6 Months';
    } else if (str.includes('month')) {
      durationLabel = 'Monthly';
    }

    let tierName = '';
    if (Array.isArray(dbPlanRows) && dbPlanRows.length > 0) {
      const matchedByName = dbPlanRows.find(
        (p: any) => str.includes(String(p.id).toLowerCase()) || str.includes(String(p.name).toLowerCase())
      );
      if (matchedByName) {
        tierName = matchedByName.name;
      } else if (amount) {
        const matchedByAmount = dbPlanRows.find(
          (p: any) =>
            Number(p.monthly_price) === Number(amount) ||
            Number(p.six_month_price) === Number(amount) ||
            Number(p.yearly_price) === Number(amount)
        );
        if (matchedByAmount) tierName = matchedByAmount.name;
      }
    }

    if (!tierName) {
      if (str.includes('starter')) {
        tierName = 'Starter';
      } else if (str.includes('premium')) {
        tierName = 'Premium';
      } else if (str.includes('growth')) {
        tierName = 'Growth';
      } else {
        tierName = 'Starter';
      }
    }

    return {
      tierName,
      durationLabel,
      planLabel: `${tierName} (${durationLabel} Plan)`,
    };
  }

  // Format date helper: "12 Nov 2026"
  private formatDisplayDate(dateObj?: Date | null): string {
    if (!dateObj || isNaN(dateObj.getTime())) return 'N/A';
    const day = dateObj.getDate();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = months[dateObj.getMonth()];
    const year = dateObj.getFullYear();
    return `${day} ${month} ${year}`;
  }

  // Admin: Get all subscribed vendors & payment transactions
  async getAllVendorSubscriptionsAdmin(): Promise<{
    vendors: any[];
    subscriptions: any[];
    summary: {
      totalSubscribedVendors: number;
      activeSubscriptions: number;
      expiringSoon: number;
      expiredSubscriptions: number;
      totalRevenue: number;
      dailyRevenue?: number;
      dailyTransactionsCount?: number;
      monthlyRevenue?: number;
      monthlyTransactionsCount?: number;
      yearlyRevenue?: number;
      yearlyTransactionsCount?: number;
      totalTransactions?: number;
      averageRevenuePerVendor?: number;
      revenueByTier?: Record<string, { revenue: number; count: number }>;
      revenueByDuration?: Record<string, { revenue: number; count: number }>;
      revenueByPaymentMethod?: Record<string, { revenue: number; count: number }>;
    };
  }> {
    // 1. Get all subscription transactions joined with vendor info
    const subRows = await this.db.query(`
      SELECT 
        s.id AS subscription_id,
        s.vendor_id,
        s.plan_duration,
        s.amount,
        s.payment_method,
        s.transaction_id,
        s.status AS subscription_status,
        s.start_date,
        s.expires_at,
        s.created_at,
        v.name AS vendor_name,
        v.business_owner,
        v.category,
        v.subcategory,
        v.contact_email,
        v.contact_phone,
        v.city,
        v.area,
        v.logo,
        v.verified,
        v.is_live,
        v.subscription_plan AS current_vendor_plan,
        v.subscription_status AS current_vendor_status,
        v.subscription_expires_at AS current_vendor_expires_at
      FROM \`vendor_subscriptions\` s
      LEFT JOIN \`vendors\` v ON s.vendor_id = v.id
      ORDER BY s.created_at DESC
    `);

    // 2. Get all vendors with active/current subscription or any history
    const vendorRows = await this.db.query(`
      SELECT 
        v.id,
        v.name,
        v.business_owner,
        v.category,
        v.subcategory,
        v.contact_email,
        v.contact_phone,
        v.city,
        v.area,
        v.logo,
        v.verified,
        v.is_live,
        v.subscription_plan,
        v.subscription_status,
        v.subscription_amount,
        v.subscription_start_date,
        v.subscription_expires_at,
        (SELECT COUNT(*) FROM \`vendor_subscriptions\` WHERE vendor_id = v.id) AS total_plans_count,
        (SELECT SUM(amount) FROM \`vendor_subscriptions\` WHERE vendor_id = v.id) AS total_amount_paid,
        (SELECT MAX(created_at) FROM \`vendor_subscriptions\` WHERE vendor_id = v.id) AS last_subscribed_at,
        (SELECT payment_method FROM \`vendor_subscriptions\` WHERE vendor_id = v.id ORDER BY created_at DESC LIMIT 1) AS last_payment_method,
        (SELECT transaction_id FROM \`vendor_subscriptions\` WHERE vendor_id = v.id ORDER BY created_at DESC LIMIT 1) AS last_transaction_id
      FROM \`vendors\` v
      WHERE v.subscription_plan IS NOT NULL 
         OR v.subscription_status = 'active'
         OR v.id IN (SELECT DISTINCT vendor_id FROM \`vendor_subscriptions\`)
      ORDER BY v.subscription_expires_at DESC
    `);

    const dbPlanRows: any[] = await this.db.query(
      'SELECT `id`, `name`, `monthly_price`, `six_month_price`, `yearly_price` FROM `subscription_plans` WHERE `is_active` = 1 ORDER BY `display_order` ASC'
    ).catch(() => []);

    const now = Date.now();
    let totalRevenue = 0;
    let activeSubscriptions = 0;
    let expiringSoon = 0;
    let expiredSubscriptions = 0;

    const mappedVendors = vendorRows.map((v: any) => {
      const expiresAtDate = v.subscription_expires_at ? new Date(v.subscription_expires_at) : null;
      const startDateDate = v.subscription_start_date ? new Date(v.subscription_start_date) : null;

      let daysRemaining = 0;
      let status: 'active' | 'expiring_soon' | 'expired' = 'expired';

      if (expiresAtDate && !isNaN(expiresAtDate.getTime())) {
        const diffMs = expiresAtDate.getTime() - now;
        daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
        if (daysRemaining <= 0) {
          status = 'expired';
          expiredSubscriptions++;
        } else {
          // Unexpired subscription is actively valid & live
          activeSubscriptions++;
          if (daysRemaining <= 5) {
            status = 'expiring_soon';
            expiringSoon++;
          } else {
            status = 'active';
          }
        }
      } else {
        status = 'expired';
        expiredSubscriptions++;
      }

      const planInfo = this.parsePlanDetails(v.subscription_plan, Number(v.subscription_amount), dbPlanRows);
      const amountPaid = Number(v.subscription_amount) || Number(v.total_amount_paid) || 0;

      const subcat = v.subcategory && v.subcategory.trim() ? v.subcategory.trim() : '';
      const cat = v.category || '';
      const categoryWithSubcategory = subcat ? `${cat} • ${subcat}` : cat;

      return {
        id: v.id,
        vendorId: v.id,
        serviceName: v.name || 'Unnamed Service',
        ownerName: v.business_owner || v.name || 'Vendor Partner',
        category: cat,
        subcategory: subcat,
        categoryWithSubcategory,
        contactEmail: v.contact_email || 'N/A',
        contactPhone: v.contact_phone || 'N/A',
        city: v.city || '',
        area: v.area || '',
        logo: v.logo || '',
        planRaw: v.subscription_plan || '',
        planTier: planInfo.tierName,
        planDuration: planInfo.durationLabel,
        planLabel: planInfo.planLabel,
        amount: amountPaid,
        startDate: startDateDate ? startDateDate.toISOString() : '',
        startDateFormatted: this.formatDisplayDate(startDateDate),
        planValidTill: expiresAtDate ? expiresAtDate.toISOString() : '',
        planValidTillFormatted: this.formatDisplayDate(expiresAtDate),
        daysRemaining,
        status,
        isLive: Boolean(v.is_live),
        verified: Boolean(v.verified),
        lastPaymentMethod: v.last_payment_method || 'UPI',
        lastTransactionId: v.last_transaction_id || 'N/A',
        totalPlansTaken: Number(v.total_plans_count) || 1,
      };
    });

    const revenueByTier: Record<string, { revenue: number; count: number }> = {};
    for (const p of dbPlanRows) {
      if (p?.name) revenueByTier[p.name] = { revenue: 0, count: 0 };
    }
    if (Object.keys(revenueByTier).length === 0) {
      revenueByTier.Starter = { revenue: 0, count: 0 };
      revenueByTier.Growth = { revenue: 0, count: 0 };
      revenueByTier.Premium = { revenue: 0, count: 0 };
    }

    const revenueByDuration: Record<string, { revenue: number; count: number }> = {
      Monthly: { revenue: 0, count: 0 },
      '6 Months': { revenue: 0, count: 0 },
      Yearly: { revenue: 0, count: 0 },
    };

    const revenueByPaymentMethod: Record<string, { revenue: number; count: number }> = {};
    const seenActiveVendorIds = new Set<string>();

    const nowObj = new Date();
    // Start of today: 12:00:00 AM today (resets daily at 12:00 AM)
    const startOfToday = new Date(nowObj.getFullYear(), nowObj.getMonth(), nowObj.getDate(), 0, 0, 0, 0);
    // Start of this month: 12:00:00 AM on 1st day of month (resets on 1st of next month at 12:00 AM)
    const startOfMonth = new Date(nowObj.getFullYear(), nowObj.getMonth(), 1, 0, 0, 0, 0);
    // Start of this year: 12:00:00 AM on Jan 1st of year (resets on Jan 1st of next year at 12:00 AM)
    const startOfYear = new Date(nowObj.getFullYear(), 0, 1, 0, 0, 0, 0);

    let dailyRevenue = 0;
    let dailyTransactionsCount = 0;
    let monthlyRevenue = 0;
    let monthlyTransactionsCount = 0;
    let yearlyRevenue = 0;
    let yearlyTransactionsCount = 0;

    const mappedSubscriptions = subRows.map((s: any) => {
      const subExpires = s.expires_at ? new Date(s.expires_at) : null;
      const subStart = s.start_date ? new Date(s.start_date) : null;
      const subCreated = s.created_at ? new Date(s.created_at) : null;
      const amount = Number(s.amount) || 0;
      totalRevenue += amount;

      const txDate = subCreated || subStart;
      if (txDate && !isNaN(txDate.getTime())) {
        if (txDate.getTime() >= startOfToday.getTime()) {
          dailyRevenue += amount;
          dailyTransactionsCount += 1;
        }
        if (txDate.getTime() >= startOfMonth.getTime()) {
          monthlyRevenue += amount;
          monthlyTransactionsCount += 1;
        }
        if (txDate.getTime() >= startOfYear.getTime()) {
          yearlyRevenue += amount;
          yearlyTransactionsCount += 1;
        }
      }

      const planInfo = this.parsePlanDetails(s.plan_duration, amount, dbPlanRows);
      const subcat = s.subcategory && s.subcategory.trim() ? s.subcategory.trim() : '';
      const cat = s.category || '';
      const categoryWithSubcategory = subcat ? `${cat} • ${subcat}` : cat;

      // Aggregate breakdown
      if (!revenueByTier[planInfo.tierName]) {
        revenueByTier[planInfo.tierName] = { revenue: 0, count: 0 };
      }
      revenueByTier[planInfo.tierName].revenue += amount;
      revenueByTier[planInfo.tierName].count += 1;
      if (revenueByDuration[planInfo.durationLabel]) {
        revenueByDuration[planInfo.durationLabel].revenue += amount;
        revenueByDuration[planInfo.durationLabel].count += 1;
      }
      const pMethod = s.payment_method || 'UPI';
      if (!revenueByPaymentMethod[pMethod]) {
        revenueByPaymentMethod[pMethod] = { revenue: 0, count: 0 };
      }
      revenueByPaymentMethod[pMethod].revenue += amount;
      revenueByPaymentMethod[pMethod].count += 1;

      let daysRemaining = 0;
      let status: 'active' | 'expiring_soon' | 'expired' = 'expired';
      if (subExpires && !isNaN(subExpires.getTime())) {
        const diffMs = subExpires.getTime() - now;
        const rawDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
        // Business Rule: A vendor owner can only have ONE currently active subscription.
        // Any older or superseded subscription for this vendor is marked as expired!
        if (rawDays > 0 && !seenActiveVendorIds.has(s.vendor_id)) {
          seenActiveVendorIds.add(s.vendor_id);
          daysRemaining = rawDays;
          if (daysRemaining <= 5) status = 'expiring_soon';
          else status = 'active';
        } else {
          daysRemaining = 0;
          status = 'expired';
        }
      }

      return {
        id: s.subscription_id,
        subscriptionId: s.subscription_id,
        vendorId: s.vendor_id,
        serviceName: s.vendor_name || 'Unnamed Service',
        ownerName: s.business_owner || s.vendor_name || 'Vendor Partner',
        category: cat,
        subcategory: subcat,
        categoryWithSubcategory,
        contactEmail: s.contact_email || 'N/A',
        contactPhone: s.contact_phone || 'N/A',
        city: s.city || '',
        area: s.area || '',
        logo: s.logo || '',
        planRaw: s.plan_duration,
        planTier: planInfo.tierName,
        planDuration: planInfo.durationLabel,
        planLabel: planInfo.planLabel,
        amount,
        paymentMethod: s.payment_method || 'UPI',
        transactionId: s.transaction_id,
        status,
        subscriptionStatus: s.subscription_status || 'completed',
        startDate: subStart ? subStart.toISOString() : '',
        startDateFormatted: this.formatDisplayDate(subStart),
        expiresAt: subExpires ? subExpires.toISOString() : '',
        planValidTillFormatted: this.formatDisplayDate(subExpires),
        daysRemaining,
        createdAt: subCreated ? subCreated.toISOString() : '',
        createdAtFormatted: this.formatDisplayDate(subCreated),
        isLive: Boolean(s.is_live),
        verified: Boolean(s.verified),
      };
    });

    return {
      vendors: mappedVendors,
      subscriptions: mappedSubscriptions,
      summary: {
        totalSubscribedVendors: mappedVendors.length,
        activeSubscriptions,
        expiringSoon,
        expiredSubscriptions,
        totalRevenue,
        dailyRevenue,
        dailyTransactionsCount,
        monthlyRevenue,
        monthlyTransactionsCount,
        yearlyRevenue,
        yearlyTransactionsCount,
        totalTransactions: mappedSubscriptions.length,
        averageRevenuePerVendor: mappedVendors.length > 0 ? Math.round(totalRevenue / mappedVendors.length) : 0,
        revenueByTier,
        revenueByDuration,
        revenueByPaymentMethod,
      },
    };
  }

  // Admin: Extend or renew a vendor subscription validity
  async extendVendorSubscription(
    vendorId: string,
    options: {
      days?: number;
      months?: number;
      years?: number;
      newExpiresAt?: string;
      planTier?: string;
      note?: string;
    }
  ): Promise<{ vendor: Vendor; newExpiresAt: string; message: string }> {
    const vendor = await this.findById(vendorId);
    if (!vendor) {
      throw new NotFoundException(`Vendor with ID ${vendorId} not found`);
    }

    const now = new Date();
    let currentExpiry = vendor.subscriptionExpiresAt ? new Date(vendor.subscriptionExpiresAt) : now;
    if (isNaN(currentExpiry.getTime()) || currentExpiry.getTime() < now.getTime()) {
      currentExpiry = new Date();
    }

    let targetExpiry: Date;
    if (options.newExpiresAt) {
      targetExpiry = new Date(options.newExpiresAt);
      if (isNaN(targetExpiry.getTime())) {
        throw new BadRequestException('Invalid expiration date format');
      }
    } else {
      targetExpiry = new Date(currentExpiry);
      if (options.years) {
        targetExpiry.setFullYear(targetExpiry.getFullYear() + options.years);
      }
      if (options.months) {
        targetExpiry.setMonth(targetExpiry.getMonth() + options.months);
      }
      if (options.days) {
        targetExpiry.setDate(targetExpiry.getDate() + options.days);
      }
    }

    const formatSqlDate = (d: Date) => d.toISOString().slice(0, 19).replace('T', ' ');
    const sqlExpiresAt = formatSqlDate(targetExpiry);
    const subTier = options.planTier || vendor.subscriptionPlan || 'yearly_growth';

    // Record renewal transaction in vendor_subscriptions and mark previous as expired
    const subId = `sub-admin-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const txnId = `PLZ-ADMIN-${Date.now()}`;
    await this.db.query(
      'UPDATE `vendor_subscriptions` SET `status` = "expired" WHERE `vendor_id` = ?',
      [vendorId]
    );
    await this.db.query(
      `INSERT INTO \`vendor_subscriptions\` (
        \`id\`, \`vendor_id\`, \`plan_duration\`, \`amount\`, \`payment_method\`,
        \`transaction_id\`, \`status\`, \`start_date\`, \`expires_at\`
      ) VALUES (?, ?, ?, 0.00, 'ADMIN_GRANT', ?, 'completed', NOW(), ?)`,
      [subId, vendorId, subTier, txnId, sqlExpiresAt]
    );

    await this.db.query(
      `UPDATE \`vendors\` SET
        \`is_live\` = 1,
        \`subscription_status\` = 'active',
        \`subscription_plan\` = ?,
        \`subscription_expires_at\` = ?
      WHERE \`id\` = ?`,
      [subTier, sqlExpiresAt, vendorId]
    );

    const updated = await this.findById(vendorId);
    return {
      vendor: updated!,
      newExpiresAt: targetExpiry.toISOString(),
      message: `Plan validity for ${vendor.name} successfully extended until ${this.formatDisplayDate(targetExpiry)}.`,
    };
  }
}
