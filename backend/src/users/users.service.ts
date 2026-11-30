import { Injectable, Logger, BadRequestException, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import * as crypto from 'crypto';
import { DatabaseService } from '../database/database.service';
import { AuthService } from '../auth/auth.service';
import { AuthenticatedUser } from '../auth/auth.decorators';
import { generateId } from '../common/id.util';

const SAFE_USER_COLUMNS =
  '`id`, `name`, `email`, `role`, `active_portal`, `active_portal_token`, `phone`, `avatar`, `address`, `city`, `saved_coupons`, `preferences`, `status`, `is_suspended`, `suspended_at`, `suspension_reason`, `token_version`, `updated_at`';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private readonly db: DatabaseService,
    private readonly authService: AuthService,
  ) {}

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
    const rows = await this.db.query(
      `SELECT ${SAFE_USER_COLUMNS} FROM \`users\` WHERE \`id\` = ? LIMIT 1`,
      [id]
    );
    if (rows.length === 0) return null;
    return this.mapUser(rows[0]);
  }

  async checkUser(rawIdentifier: string): Promise<{ exists: boolean; identifier: string; isEmail: boolean }> {
    const trimmed = (rawIdentifier || '').trim();
    if (!trimmed) {
      return { exists: false, identifier: '', isEmail: false };
    }

    const isEmail = trimmed.includes('@');
    const digitsOnly = trimmed.replace(/\D/g, '');
    const clean10 = digitsOnly.length >= 10 ? digitsOnly.slice(-10) : '';

    let rows: any[] = [];
    if (isEmail) {
      rows = await this.db.query('SELECT id FROM `users` WHERE LOWER(`email`) = ? LIMIT 1', [trimmed.toLowerCase()]);
    } else if (clean10) {
      rows = await this.db.query(
        `SELECT id FROM \`users\` 
         WHERE REPLACE(REPLACE(REPLACE(REPLACE(\`phone\`, ' ', ''), '-', ''), '+91', ''), '+', '') = ? 
            OR \`phone\` LIKE ? 
         LIMIT 1`,
        [clean10, `%${clean10}%`]
      );
    } else {
      rows = await this.db.query(
        'SELECT id FROM `users` WHERE LOWER(`email`) = ? OR `phone` LIKE ? OR LOWER(`name`) = ? LIMIT 1',
        [trimmed.toLowerCase(), `%${trimmed}%`, trimmed.toLowerCase()]
      );
    }

    if (rows.length === 0 && trimmed.toLowerCase() === 'admin') {
      const adminRows = await this.db.query('SELECT id FROM `users` WHERE `role` = "admin" LIMIT 1');
      if (adminRows.length > 0) {
        return {
          exists: true,
          identifier: trimmed,
          isEmail: false,
        };
      }
    }

    return {
      exists: rows.length > 0,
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
      this.logger.warn('Could not update active_portal in users table:', err);
    }
  }

  async logoutPortal(userId: string, portal?: 'customer' | 'vendor') {
    try {
      const user = await this.getProfile(userId);
      if (!user) return;
      if (!portal || user.activePortal === portal) {
        await this.db.query(
          'UPDATE `users` SET `active_portal` = NULL, `active_portal_token` = NULL, `token_version` = COALESCE(`token_version`, 1) + 1 WHERE `id` = ?',
          [userId]
        );
      } else {
        await this.db.query(
          'UPDATE `users` SET `token_version` = COALESCE(`token_version`, 1) + 1 WHERE `id` = ?',
          [userId]
        );
      }
    } catch (err) {
      this.logger.warn('Could not reset active_portal in users table:', err);
    }
  }

  async login(payload: { email?: string; phone?: string; identifier?: string; password?: string; customerId?: string; portal?: 'customer' | 'vendor' | 'admin' }) {
    if (payload.customerId) {
      throw new UnauthorizedException('Password authentication is required to switch accounts.');
    }

    // Email or Phone + strict password authentication
    const rawIdentifier = (payload.identifier || payload.email || payload.phone || '').trim();
    if (!rawIdentifier) {
      throw new BadRequestException('Please provide your mobile number or email address');
    }

    const providedPassword = typeof payload.password === 'string' ? payload.password : '';
    if (!providedPassword.trim()) {
      throw new UnauthorizedException('Password is required to sign in.');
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
      rows = await this.db.query(
        'SELECT * FROM `users` WHERE LOWER(`email`) = ? OR `phone` LIKE ? OR `id` = ? LIMIT 1',
        [rawIdentifier.toLowerCase(), `%${rawIdentifier}%`, rawIdentifier]
      );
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

    if (payload.portal === 'admin' && userRow.role !== 'admin') {
      throw new UnauthorizedException('Access denied. Administrator privileges required.');
    }

    const pwCheck = this.authService.verifyPassword(providedPassword, userRow.password);
    if (!pwCheck.valid) {
      throw new UnauthorizedException(
        userRow.role === 'admin'
          ? 'Incorrect admin password. Please try again.'
          : 'Incorrect password. Please try again.'
      );
    }

    // Transparently upgrade any legacy plaintext password to salted scrypt hash
    if (pwCheck.needsRehash) {
      const upgradedHash = this.authService.hashPassword(providedPassword);
      await this.db.query('UPDATE `users` SET `password` = ? WHERE `id` = ?', [upgradedHash, userRow.id]).catch(() => {});
    }

    const portal = payload.portal || (userRow.role === 'admin' ? 'admin' : userRow.role === 'vendor' ? 'vendor' : 'customer');
    const token = await this.authService.signToken({
      id: userRow.id,
      role: userRow.role || 'customer',
      email: userRow.email || '',
      portal,
      tokenVersion: Number(userRow.token_version ?? 1),
    });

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

    if (data.role === 'admin') {
      throw new ForbiddenException('Administrator accounts cannot be self-registered.');
    }

    const email = data.email.trim().toLowerCase();
    const existing = await this.db.query('SELECT id FROM `users` WHERE LOWER(`email`) = ? LIMIT 1', [email]);
    if (existing.length > 0) {
      throw new BadRequestException('An account with this email already exists. Please log in.');
    }

    const phone = (data.phone || '').trim();
    const phoneDigits = phone.replace(/\D/g, '');
    const clean10 = phoneDigits.length >= 10 ? phoneDigits.slice(-10) : '';
    if (clean10) {
      const existingPhone = await this.db.query(
        `SELECT id FROM \`users\`
         WHERE REPLACE(REPLACE(REPLACE(REPLACE(\`phone\`, ' ', ''), '-', ''), '+91', ''), '+', '') = ?
         LIMIT 1`,
        [clean10]
      );
      if (existingPhone.length > 0) {
        throw new BadRequestException('An account with this mobile number already exists. Please log in.');
      }
    }

    const plainPassword = typeof data.password === 'string' ? data.password.trim() : '';
    if (plainPassword.length < 6) {
      throw new BadRequestException('Password must be at least 6 characters long.');
    }

    const isVendor = data.role === 'vendor';
    const role = isVendor ? 'vendor' : 'customer';
    const newId = isVendor ? `ven-user-${Date.now().toString(36)}` : `cust-${Date.now().toString(36)}`;
    const passwordHash = this.authService.hashPassword(plainPassword);
    const city = (data.city || '').trim();
    const avatar = '';
    const initialCoupons: any[] = [];
    const initialPreferences = {
      eventTypes: [],
      preferredCities: city ? [city] : [],
      businessName: data.businessName || data.name,
      category: data.category || '',
      notifications: { email: true, whatsapp: true, sms: false },
    };

    await this.db.query(
      `INSERT INTO \`users\` (\`id\`, \`name\`, \`email\`, \`password\`, \`role\`, \`phone\`, \`avatar\`, \`address\`, \`city\`, \`saved_coupons\`, \`preferences\`)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newId,
        data.name.trim(),
        email,
        passwordHash,
        role,
        phone,
        avatar,
        '',
        city,
        JSON.stringify(initialCoupons),
        JSON.stringify(initialPreferences),
      ]
    );

    const token = await this.authService.signToken({
      id: newId,
      role,
      email,
      portal: role,
    });
    await this.setExclusivePortal(email, phone, role, token);

    const created = await this.getProfile(newId);
    return {
      user: created,
      token,
    };
  }

  async updateProfile(data: any, id?: string, actor?: AuthenticatedUser) {
    if (!id) return null;
    const current = await this.getProfile(id);
    if (!current) return null;

    const isAdminActor = actor?.role === 'admin';
    const mergedName = data.name !== undefined ? data.name : current.name;

    let mergedEmail = current.email;
    if (data.email !== undefined) {
      const nextEmail = String(data.email || '').trim().toLowerCase();
      if (!nextEmail || !nextEmail.includes('@')) {
        throw new BadRequestException('Please provide a valid email address.');
      }
      if (nextEmail !== String(current.email || '').trim().toLowerCase()) {
        const dupEmail = await this.db.query(
          'SELECT `id` FROM `users` WHERE LOWER(`email`) = ? AND `id` != ? LIMIT 1',
          [nextEmail, id]
        );
        if (dupEmail.length > 0) {
          throw new BadRequestException('An account with this email already exists.');
        }
        if (!isAdminActor) {
          const conflictingVendor = await this.db.query(
            'SELECT `id`, `owner_user_id` FROM `vendors` WHERE LOWER(`contact_email`) = ? LIMIT 1',
            [nextEmail]
          );
          if (
            conflictingVendor.length > 0 &&
            conflictingVendor[0].owner_user_id !== id
          ) {
            throw new ForbiddenException('This email is already linked to another vendor profile.');
          }
        }
      }
      mergedEmail = nextEmail;
    }

    // Prevent non-admin privilege escalation on role or suspension flags
    const mergedRole = isAdminActor && data.role !== undefined ? data.role : current.role;

    let mergedPhone = current.phone;
    if (data.phone !== undefined) {
      const nextPhone = String(data.phone || '').trim();
      const currentDigits = String(current.phone || '').replace(/\D/g, '').slice(-10);
      const nextDigits = nextPhone.replace(/\D/g, '').slice(-10);
      if (nextDigits.length >= 10 && nextDigits !== currentDigits) {
        const dupPhone = await this.db.query(
          `SELECT \`id\` FROM \`users\`
           WHERE \`id\` != ?
             AND RIGHT(REPLACE(REPLACE(REPLACE(COALESCE(\`phone\`, ''), '+', ''), ' ', ''), '-', ''), 10) = ?
           LIMIT 1`,
          [id, nextDigits]
        );
        if (dupPhone.length > 0) {
          throw new BadRequestException('An account with this mobile number already exists.');
        }
        if (!isAdminActor) {
          const conflictingVendor = await this.db.query(
            `SELECT \`id\`, \`owner_user_id\` FROM \`vendors\`
             WHERE RIGHT(REPLACE(REPLACE(REPLACE(COALESCE(\`contact_phone\`, ''), '+', ''), ' ', ''), '-', ''), 10) = ?
             LIMIT 1`,
            [nextDigits]
          );
          if (
            conflictingVendor.length > 0 &&
            conflictingVendor[0].owner_user_id !== id
          ) {
            throw new ForbiddenException('This mobile number is already linked to another vendor profile.');
          }
        }
      }
      mergedPhone = nextPhone;
    }
    const mergedAvatar = data.avatar !== undefined ? data.avatar : current.avatar;
    const mergedAddress = data.address !== undefined ? data.address : current.address;
    const mergedCity = data.city !== undefined ? data.city : current.city;
    const mergedPrefs = {
      ...current.preferences,
      ...(data.preferences || {}),
    };
    const mergedStatus = isAdminActor
      ? data.status !== undefined
        ? data.status
        : data.isSuspended !== undefined
        ? (data.isSuspended ? 'suspended' : 'active')
        : (current.status || 'active')
      : (current.status || 'active');
    const mergedIsSuspended = isAdminActor
      ? data.isSuspended !== undefined
        ? (data.isSuspended ? 1 : 0)
        : (mergedStatus === 'suspended' ? 1 : 0)
      : (current.isSuspended ? 1 : 0);
    const mergedSuspendedAt = isAdminActor
      ? (mergedIsSuspended ? (current.suspendedAt || new Date()) : null)
      : (current.suspendedAt || null);
    const mergedSuspensionReason = isAdminActor && data.suspensionReason !== undefined
      ? data.suspensionReason
      : (current.suspensionReason || null);

    if (data.password && typeof data.password === 'string' && data.password.trim().length > 0) {
      const nextPassword = data.password.trim();
      if (nextPassword.length < 6) {
        throw new BadRequestException('New password must be at least 6 characters long.');
      }
      if (!isAdminActor) {
        const rawRows: any[] = await this.db.query('SELECT `password` FROM `users` WHERE `id` = ? LIMIT 1', [id]);
        const existingStored = rawRows[0]?.password;
        if (existingStored && String(existingStored).trim().length > 0) {
          const check = this.authService.verifyPassword(String(data.currentPassword || ''), existingStored);
          if (!check.valid) {
            throw new UnauthorizedException('Current password is required and must be correct.');
          }
        }
      }
      const nextHash = this.authService.hashPassword(nextPassword);
      await this.db.query(
        'UPDATE `users` SET `password` = ?, `token_version` = COALESCE(`token_version`, 1) + 1 WHERE `id` = ?',
        [nextHash, id]
      );
    }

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

    // Automatically synchronize updated avatar and name into vendor chat threads
    try {
      if (mergedAvatar !== undefined) {
        await this.db.query(
          'UPDATE `chat_threads` SET `customer_avatar` = ? WHERE `customer_id` = ? OR (LENGTH(COALESCE(`customer_email`, "")) > 0 AND LOWER(`customer_email`) = LOWER(?))',
          [mergedAvatar || '', id, mergedEmail || '']
        );
      }
      if (mergedName !== undefined) {
        await this.db.query(
          'UPDATE `chat_threads` SET `customer_name` = ? WHERE `customer_id` = ?',
          [mergedName, id]
        );
      }
    } catch (syncErr) {
      this.logger.error('Failed to sync avatar with chat_threads:', syncErr);
    }

    return await this.getProfile(id);
  }

  async findAllUsers() {
    const rows = await this.db.query(`SELECT ${SAFE_USER_COLUMNS} FROM \`users\` ORDER BY \`name\` ASC LIMIT 1000`);
    return rows.map((r) => this.mapUser(r));
  }

  async createUser(data: any) {
    const id = data.id || generateId('usr');
    const rawPassword =
      typeof data.password === 'string' && data.password.trim().length > 0
        ? data.password.trim()
        : crypto.randomBytes(12).toString('hex');
    const passwordHash = this.authService.hashPassword(rawPassword);
    await this.db.query(
      `INSERT INTO \`users\` (\`id\`, \`name\`, \`email\`, \`password\`, \`role\`, \`phone\`, \`avatar\`, \`address\`, \`city\`, \`preferences\`)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        data.name || 'New User',
        data.email,
        passwordHash,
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
    return await this.db.withTransaction(async (conn) => {
      await conn.query(
        'UPDATE `vendors` SET `owner_user_id` = NULL, `is_live` = 0 WHERE `owner_user_id` = ?',
        [id]
      );
      await conn.query(
        'UPDATE `vendor_queries` SET `vendor_user_id` = NULL WHERE `vendor_user_id` = ?',
        [id]
      );
      await conn.query('DELETE FROM `notification_reads` WHERE `reader_key` = ?', [id]).catch(() => {});
      await conn.query('DELETE FROM `notifications` WHERE `user_id` = ?', [id]);
      const [res]: any = await conn.query('DELETE FROM `users` WHERE `id` = ?', [id]);
      return res?.affectedRows > 0;
    });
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

    // If suspended, invalidate active portal token and bump token_version immediately
    if (suspend) {
      await this.db.query(
        'UPDATE `users` SET `active_portal_token` = NULL, `token_version` = COALESCE(`token_version`, 1) + 1 WHERE `id` = ?',
        [id]
      );
    }

    return await this.getProfile(id);
  }
}
