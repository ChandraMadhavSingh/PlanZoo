import { Injectable, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class UsersService {
  constructor(private readonly db: DatabaseService) {}

  private mapUser(r: any) {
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

    return {
      id: r.id,
      name: r.name,
      email: r.email,
      role: r.role || 'customer',
      activePortal: r.active_portal || null,
      activePortalToken: r.active_portal_token || null,
      phone: r.phone || '',
      avatar: r.avatar !== undefined && r.avatar !== null ? r.avatar : '',
      address: r.address || '',
      city: r.city || 'Mumbai',
      savedCoupons: parseJson(r.saved_coupons, []),
      preferences: parseJson(r.preferences, {}),
      status: r.status || (r.is_suspended ? 'suspended' : 'active'),
      isSuspended: Boolean(r.is_suspended || r.status === 'suspended'),
      suspendedAt: r.suspended_at || null,
      suspensionReason: r.suspension_reason || '',
    };
  }

  async findAllCustomers() {
    const rows = await this.db.query('SELECT id, name, email, role, phone, avatar, city FROM `users` WHERE `role` = "customer" ORDER BY `name` ASC');
    return rows.map((r) => this.mapUser(r));
  }

  async getProfile(id?: string) {
    if (!id) return null;
    const rows = await this.db.query('SELECT * FROM `users` WHERE `id` = ? LIMIT 1', [id]);
    if (rows.length === 0) return null;
    return this.mapUser(rows[0]);
  }

  async checkUser(rawIdentifier: string): Promise<{ exists: boolean; identifier: string; isEmail: boolean; name?: string; role?: string }> {
    const trimmed = (rawIdentifier || '').trim();
    if (!trimmed) {
      return { exists: false, identifier: '', isEmail: false };
    }

    const isEmail = trimmed.includes('@');
    const digitsOnly = trimmed.replace(/\D/g, '');
    const clean10 = digitsOnly.length >= 10 ? digitsOnly.slice(-10) : '';

    let rows: any[] = [];
    if (isEmail) {
      rows = await this.db.query('SELECT id, name, email, phone, role FROM `users` WHERE LOWER(`email`) = ? LIMIT 1', [trimmed.toLowerCase()]);
    } else if (clean10) {
      rows = await this.db.query(
        `SELECT id, name, email, phone, role FROM \`users\` 
         WHERE REPLACE(REPLACE(REPLACE(REPLACE(\`phone\`, ' ', ''), '-', ''), '+91', ''), '+', '') = ? 
            OR \`phone\` LIKE ? 
         LIMIT 1`,
        [clean10, `%${clean10}%`]
      );
    } else {
      rows = await this.db.query(
        'SELECT id, name, email, phone, role FROM `users` WHERE LOWER(`email`) = ? OR `phone` LIKE ? OR LOWER(`name`) = ? LIMIT 1',
        [trimmed.toLowerCase(), `%${trimmed}%`, trimmed.toLowerCase()]
      );
    }

    // If not found in users table, check vendors table
    if (rows.length === 0) {
      let vRows: any[] = [];
      if (isEmail) {
        vRows = await this.db.query('SELECT id, name, contact_email, contact_phone, business_owner FROM `vendors` WHERE LOWER(`contact_email`) = ? LIMIT 1', [trimmed.toLowerCase()]);
      } else if (clean10) {
        vRows = await this.db.query(
          `SELECT id, name, contact_email, contact_phone, business_owner FROM \`vendors\` 
           WHERE REPLACE(REPLACE(REPLACE(REPLACE(\`contact_phone\`, ' ', ''), '-', ''), '+91', ''), '+', '') = ? 
              OR \`contact_phone\` LIKE ? 
           LIMIT 1`,
          [clean10, `%${clean10}%`]
        );
      } else {
        vRows = await this.db.query(
          'SELECT id, name, contact_email, contact_phone, business_owner FROM `vendors` WHERE LOWER(`contact_email`) = ? OR `contact_phone` LIKE ? OR LOWER(`name`) = ? OR LOWER(`business_owner`) = ? LIMIT 1',
          [trimmed.toLowerCase(), `%${trimmed}%`, trimmed.toLowerCase(), trimmed.toLowerCase()]
        );
      }

      if (vRows.length > 0) {
        return {
          exists: true,
          identifier: trimmed,
          isEmail,
          name: vRows[0].business_owner || vRows[0].name,
          role: 'vendor',
        };
      }
    }

    // Special case for admin login with 'admin' keyword
    if (rows.length === 0 && trimmed.toLowerCase() === 'admin') {
      const adminRows = await this.db.query('SELECT id, name, email, phone, role FROM `users` WHERE `role` = "admin" LIMIT 1');
      if (adminRows.length > 0) {
        return {
          exists: true,
          identifier: trimmed,
          isEmail: false,
          name: adminRows[0].name,
          role: 'admin',
        };
      }
    }

    if (rows.length > 0) {
      return {
        exists: true,
        identifier: trimmed,
        isEmail,
        name: rows[0].name,
        role: rows[0].role,
      };
    }

    return {
      exists: false,
      identifier: trimmed,
      isEmail,
    };
  }

  async setExclusivePortal(email?: string, phone?: string, portal: 'customer' | 'vendor' | 'admin' = 'customer', token?: string) {
    try {
      const cleanEmail = (email || '').trim().toLowerCase();
      const phoneDigits = (phone || '').replace(/\D/g, '');
      const clean10 = phoneDigits.length >= 10 ? phoneDigits.slice(-10) : '';

      if (cleanEmail && clean10) {
        await this.db.query(
          `UPDATE \`users\` SET \`active_portal\` = ?, \`active_portal_token\` = ?
           WHERE LOWER(\`email\`) = ? 
              OR REPLACE(REPLACE(REPLACE(REPLACE(\`phone\`, ' ', ''), '-', ''), '+91', ''), '+', '') = ?
              OR \`phone\` LIKE ?`,
          [portal, token || null, cleanEmail, clean10, `%${clean10}%`]
        );
      } else if (cleanEmail) {
        await this.db.query(
          'UPDATE `users` SET `active_portal` = ?, `active_portal_token` = ? WHERE LOWER(`email`) = ?',
          [portal, token || null, cleanEmail]
        );
      } else if (clean10) {
        await this.db.query(
          `UPDATE \`users\` SET \`active_portal\` = ?, \`active_portal_token\` = ?
           WHERE REPLACE(REPLACE(REPLACE(REPLACE(\`phone\`, ' ', ''), '-', ''), '+91', ''), '+', '') = ?
              OR \`phone\` LIKE ?`,
          [portal, token || null, clean10, `%${clean10}%`]
        );
      }
    } catch (err) {
      console.warn('Could not update active_portal in users table:', err);
    }
  }

  async logoutPortal(userId: string, portal?: 'customer' | 'vendor') {
    try {
      const user = await this.getProfile(userId);
      if (!user) return;
      if (!portal || user.activePortal === portal) {
        await this.db.query(
          'UPDATE `users` SET `active_portal` = NULL, `active_portal_token` = NULL WHERE `id` = ?',
          [userId]
        );
      }
    } catch (err) {
      console.warn('Could not reset active_portal in users table:', err);
    }
  }

  async login(payload: { email?: string; phone?: string; identifier?: string; password?: string; customerId?: string; portal?: 'customer' | 'vendor' | 'admin' }) {
    // 1. Direct switch / open any customer id
    if (payload.customerId) {
      const user = await this.getProfile(payload.customerId);
      if (!user) throw new BadRequestException(`Customer with ID "${payload.customerId}" not found`);
      if (user.isSuspended || user.status === 'suspended') {
        throw new UnauthorizedException(
          user.suspensionReason
            ? `Your account has been suspended: ${user.suspensionReason}. Please contact support.`
            : 'Your account has been suspended by the administrator. Please contact support.'
        );
      }
      const token = `session_${user.id}_${Date.now()}`;
      const portal = payload.portal || 'customer';
      await this.setExclusivePortal(user.email, user.phone, portal, token);
      user.activePortal = portal;
      user.activePortalToken = token;
      return {
        user,
        token,
      };
    }

    // 2. Email or Phone + password authentication
    const rawIdentifier = (payload.identifier || payload.email || payload.phone || '').trim();
    if (!rawIdentifier) {
      throw new BadRequestException('Please provide your mobile number or email address');
    }

    let rows: any[] = [];
    const isEmail = rawIdentifier.includes('@');
    const digitsOnly = rawIdentifier.replace(/\D/g, '');
    const clean10 = digitsOnly.length >= 10 ? digitsOnly.slice(-10) : '';

    if (payload.portal === 'admin' && (rawIdentifier.toLowerCase() === 'admin' || rawIdentifier.toLowerCase() === 'administrator')) {
      rows = await this.db.query('SELECT * FROM `users` WHERE `role` = "admin" LIMIT 1');
    } else if (isEmail) {
      rows = await this.db.query('SELECT * FROM `users` WHERE LOWER(`email`) = ? LIMIT 1', [rawIdentifier.toLowerCase()]);
    } else if (clean10) {
      // Look up by mobile number (supports +91, spaces, dashes)
      rows = await this.db.query(
        `SELECT * FROM \`users\` 
         WHERE REPLACE(REPLACE(REPLACE(REPLACE(\`phone\`, ' ', ''), '-', ''), '+91', ''), '+', '') = ? 
            OR \`phone\` LIKE ? 
         LIMIT 1`,
        [clean10, `%${clean10}%`]
      );
    } else {
      // Fallback: search email, phone, name, or id
      rows = await this.db.query(
        'SELECT * FROM `users` WHERE LOWER(`email`) = ? OR `phone` LIKE ? OR LOWER(`name`) = ? OR `id` = ? LIMIT 1',
        [rawIdentifier.toLowerCase(), `%${rawIdentifier}%`, rawIdentifier.toLowerCase(), rawIdentifier]
      );
    }

    // If still not found in users table, check vendors table
    if (rows.length === 0) {
      let vRows: any[] = [];
      if (isEmail) {
        vRows = await this.db.query('SELECT * FROM `vendors` WHERE LOWER(`contact_email`) = ? LIMIT 1', [rawIdentifier.toLowerCase()]);
      } else if (clean10) {
        vRows = await this.db.query(
          `SELECT * FROM \`vendors\` 
           WHERE REPLACE(REPLACE(REPLACE(REPLACE(\`contact_phone\`, ' ', ''), '-', ''), '+91', ''), '+', '') = ? 
              OR \`contact_phone\` LIKE ? 
           LIMIT 1`,
          [clean10, `%${clean10}%`]
        );
      } else {
        vRows = await this.db.query(
          'SELECT * FROM `vendors` WHERE LOWER(`contact_email`) = ? OR `contact_phone` LIKE ? OR LOWER(`name`) = ? OR LOWER(`business_owner`) = ? OR `id` = ? LIMIT 1',
          [rawIdentifier.toLowerCase(), `%${rawIdentifier}%`, rawIdentifier.toLowerCase(), rawIdentifier.toLowerCase(), rawIdentifier]
        );
      }

      if (vRows.length > 0) {
        const v = vRows[0];
        const vEmail = (v.contact_email || '').trim().toLowerCase();
        const vPhoneDigits = (v.contact_phone || '').replace(/\D/g, '');
        const vClean10 = vPhoneDigits.length >= 10 ? vPhoneDigits.slice(-10) : '';

        if (vEmail) {
          rows = await this.db.query('SELECT * FROM `users` WHERE LOWER(`email`) = ? LIMIT 1', [vEmail]);
        }
        if (rows.length === 0 && vClean10) {
          rows = await this.db.query(
            `SELECT * FROM \`users\` 
             WHERE REPLACE(REPLACE(REPLACE(REPLACE(\`phone\`, ' ', ''), '-', ''), '+91', ''), '+', '') = ? 
                OR \`phone\` LIKE ? 
             LIMIT 1`,
            [vClean10, `%${vClean10}%`]
          );
        }

        // If no user record exists yet for this vendor, auto-create one
        if (rows.length === 0) {
          const newUserId = `ven-user-${Date.now().toString(36)}`;
          const userPassword = payload.password || 'Saumya';
          const userName = v.business_owner || v.name || 'Vendor Partner';
          const userPhone = v.contact_phone || '';
          const userCity = v.city || 'Mumbai';

          await this.db.query(
            `INSERT INTO \`users\` (\`id\`, \`name\`, \`email\`, \`password\`, \`role\`, \`phone\`, \`avatar\`, \`address\`, \`city\`, \`preferences\`)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              newUserId,
              userName,
              vEmail || `${v.name.replace(/\s+/g, '').toLowerCase()}@planzoo.in`,
              userPassword,
              'vendor',
              userPhone,
              v.cover_image || 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=300&q=80',
              v.map_address || `101 Business Hub, ${userCity}`,
              userCity,
              JSON.stringify({ businessName: v.name, category: v.category }),
            ]
          );
          rows = await this.db.query('SELECT * FROM `users` WHERE `id` = ? LIMIT 1', [newUserId]);
        }
      }
    }

    if (rows.length === 0) {
      if (isEmail) {
        throw new UnauthorizedException(`No account found with email "${rawIdentifier}". Please check your email or create an account.`);
      } else {
        throw new UnauthorizedException(`No account found with mobile number "${rawIdentifier}". Please check your number or create an account.`);
      }
    }

    const userRow = rows[0];
    if (userRow.status === 'suspended' || userRow.is_suspended) {
      throw new UnauthorizedException(
        userRow.suspension_reason
          ? `Your account has been suspended: ${userRow.suspension_reason}. Please contact support.`
          : 'Your account has been suspended by the administrator. Please contact support.'
      );
    }
    // If logging into admin portal or admin user
    if (payload.portal === 'admin' || userRow.role === 'admin') {
      if (userRow.role !== 'admin') {
        throw new UnauthorizedException('Access denied. Administrator privileges required.');
      }
      if (payload.password !== userRow.password) {
        throw new UnauthorizedException('Incorrect admin password. Please try again.');
      }
    } else {
      // If password provided, verify strictly against database
      if (payload.password || userRow.password) {
        if (userRow.password !== payload.password) {
          throw new UnauthorizedException('Incorrect password. Please try again.');
        }
      }
    }

    const token = `session_${userRow.id}_${Date.now()}`;
    const portal = payload.portal || (userRow.role === 'admin' ? 'admin' : userRow.role === 'vendor' ? 'vendor' : 'customer');
    if (portal !== 'admin') {
      await this.setExclusivePortal(userRow.email, userRow.phone, portal, token);
    }
    userRow.active_portal = portal;
    userRow.active_portal_token = token;

    const user = this.mapUser(userRow);
    return {
      user,
      token,
    };
  }

  async findAllVendors() {
    const rows = await this.db.query('SELECT id, name, email, role, phone, avatar, city, preferences FROM `users` WHERE `role` = "vendor" ORDER BY `name` ASC');
    return rows.map((r) => this.mapUser(r));
  }

  async register(data: { name: string; email: string; password?: string; phone?: string; city?: string; role?: string; businessName?: string; category?: string }) {
    if (!data.name || !data.email) {
      throw new BadRequestException('Name and email are required');
    }

    const email = data.email.trim().toLowerCase();
    const existing = await this.db.query('SELECT id FROM `users` WHERE `email` = ? LIMIT 1', [email]);
    if (existing.length > 0) {
      throw new BadRequestException('An account with this email already exists. Please log in.');
    }

    const isVendor = data.role === 'vendor';
    const role = isVendor ? 'vendor' : 'customer';
    const newId = isVendor ? `ven-user-${Date.now().toString(36)}` : `cust-${Date.now().toString(36)}`;
    const password = data.password ? data.password : `user_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    const phone = data.phone || '';
    const city = data.city || 'Mumbai';
    const avatar = isVendor
      ? 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=300&q=80'
      : 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=80';
    const walletBalance = isVendor ? 0 : 5000;
    const loyaltyPoints = isVendor ? 1000 : 500;
    const initialCoupons = [
      { code: 'WELCOME10', discountPercent: 10, maxDiscount: 10000, minBooking: 25000, title: 'Welcome Privilege' },
      { code: 'CELEBRATE5000', discount: 5000, minBooking: 50000, title: 'Wedding Season Special' },
    ];
    const initialPreferences = {
      eventTypes: ['Wedding', 'Birthday Party', 'Corporate'],
      preferredCities: [city],
      businessName: data.businessName || data.name,
      category: data.category || 'Venues',
      notifications: { email: true, whatsapp: true, sms: false },
    };

    await this.db.query(
      `INSERT INTO \`users\` (\`id\`, \`name\`, \`email\`, \`password\`, \`role\`, \`phone\`, \`avatar\`, \`address\`, \`city\`, \`saved_coupons\`, \`preferences\`)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newId,
        data.name.trim(),
        email,
        password,
        role,
        phone,
        avatar,
        `101 Business Hub, ${city}`,
        city,
        JSON.stringify(initialCoupons),
        JSON.stringify(initialPreferences),
      ]
    );

    const token = `session_${newId}_${Date.now()}`;
    await this.setExclusivePortal(email, phone, role, token);

    const created = await this.getProfile(newId);
    return {
      user: created,
      token,
    };
  }

  async updateProfile(data: any, id?: string) {
    if (!id) return null;
    const current = await this.getProfile(id);
    if (!current) return null;

    const mergedName = data.name !== undefined ? data.name : current.name;
    const mergedEmail = data.email !== undefined ? data.email : current.email;
    const mergedRole = data.role !== undefined ? data.role : current.role;
    const mergedPhone = data.phone !== undefined ? data.phone : current.phone;
    const mergedAvatar = data.avatar !== undefined ? data.avatar : current.avatar;
    const mergedAddress = data.address !== undefined ? data.address : current.address;
    const mergedCity = data.city !== undefined ? data.city : current.city;
    const mergedPrefs = {
      ...current.preferences,
      ...(data.preferences || {}),
    };
    const mergedStatus =
      data.status !== undefined
        ? data.status
        : data.isSuspended !== undefined
        ? (data.isSuspended ? 'suspended' : 'active')
        : (current.status || 'active');
    const mergedIsSuspended =
      data.isSuspended !== undefined
        ? (data.isSuspended ? 1 : 0)
        : (mergedStatus === 'suspended' ? 1 : 0);
    const mergedSuspendedAt =
      mergedIsSuspended ? (current.suspendedAt || new Date()) : null;
    const mergedSuspensionReason =
      data.suspensionReason !== undefined
        ? data.suspensionReason
        : (current.suspensionReason || null);

    await this.db.query(
      `UPDATE \`users\` SET 
      \`name\` = ?, \`email\` = ?, \`role\` = ?, \`phone\` = ?, \`avatar\` = ?, \`address\` = ?, \`city\` = ?, \`preferences\` = ?,
      \`status\` = ?, \`is_suspended\` = ?, \`suspended_at\` = ?, \`suspension_reason\` = ?
      WHERE \`id\` = ?`,
      [
        mergedName,
        mergedEmail,
        mergedRole,
        mergedPhone,
        mergedAvatar,
        mergedAddress,
        mergedCity,
        JSON.stringify(mergedPrefs),
        mergedStatus,
        mergedIsSuspended,
        mergedSuspendedAt,
        mergedSuspensionReason,
        id,
      ]
    );

    if (data.password && typeof data.password === 'string' && data.password.trim().length >= 6) {
      await this.db.query('UPDATE `users` SET `password` = ? WHERE `id` = ?', [data.password.trim(), id]);
    }

    // Automatically synchronize updated avatar and name into vendor chat threads
    try {
      if (mergedAvatar !== undefined) {
        await this.db.query(
          'UPDATE `chat_threads` SET `customer_avatar` = ? WHERE `customer_id` = ? OR `customer_email` = ? OR `customer_name` = ?',
          [mergedAvatar || '', id, mergedEmail, mergedName]
        );
      }
      if (mergedName !== undefined) {
        await this.db.query(
          'UPDATE `chat_threads` SET `customer_name` = ? WHERE `customer_id` = ?',
          [mergedName, id]
        );
      }
    } catch (syncErr) {
      console.error('Failed to sync avatar with chat_threads:', syncErr);
    }

    return await this.getProfile(id);
  }

  async findAllUsers() {
    const rows = await this.db.query('SELECT * FROM `users` ORDER BY `name` ASC');
    return rows.map((r) => this.mapUser(r));
  }

  async createUser(data: any) {
    const id = data.id || `usr-${Date.now()}`;
    await this.db.query(
      `INSERT INTO \`users\` (\`id\`, \`name\`, \`email\`, \`password\`, \`role\`, \`phone\`, \`avatar\`, \`address\`, \`city\`, \`preferences\`)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        data.name || 'New User',
        data.email,
        data.password ? data.password : `user_${Math.random().toString(36).slice(2, 10)}`,
        data.role || 'customer',
        data.phone || '',
        data.avatar || '',
        data.address || '',
        data.city || 'Mumbai',
        JSON.stringify(data.preferences || {}),
      ]
    );
    return await this.getProfile(id);
  }

  async deleteUser(id: string): Promise<boolean> {
    const res: any = await this.db.query('DELETE FROM `users` WHERE `id` = ?', [id]);
    return res?.affectedRows > 0;
  }

  async suspendUser(id: string, suspend: boolean, reason?: string) {
    const status = suspend ? 'suspended' : 'active';
    const isSuspended = suspend ? 1 : 0;
    const suspendedAt = suspend ? new Date() : null;
    const suspensionReason = suspend ? (reason || 'Suspended by administrator') : null;

    await this.db.query(
      'UPDATE `users` SET `status` = ?, `is_suspended` = ?, `suspended_at` = ?, `suspension_reason` = ? WHERE `id` = ?',
      [status, isSuspended, suspendedAt, suspensionReason, id]
    );

    // If suspended, invalidate active portal token immediately
    if (suspend) {
      await this.db.query(
        'UPDATE `users` SET `active_portal_token` = NULL WHERE `id` = ?',
        [id]
      );
    }

    return await this.getProfile(id);
  }
}
