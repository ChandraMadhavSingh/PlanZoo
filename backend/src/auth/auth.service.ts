import { Injectable, OnModuleInit } from '@nestjs/common';
import * as crypto from 'crypto';
import { DatabaseService } from '../database/database.service';
import { AuthenticatedUser } from './auth.decorators';

export interface AuthTokenPayload {
  sub: string;
  role: string;
  email?: string;
  portal?: string;
  tv?: number;
  iat: number;
  exp: number;
}

@Injectable()
export class AuthService implements OnModuleInit {
  private secretBuffer: Buffer = crypto.randomBytes(32);
  private secretInitialized = false;

  constructor(private readonly db: DatabaseService) {}

  async onModuleInit(): Promise<void> {
    await this.ensureSigningSecret();
  }

  private async ensureSigningSecret(): Promise<Buffer> {
    if (this.secretInitialized) return this.secretBuffer;

    const envSecret = process.env.AUTH_SECRET?.trim();
    const isProd = process.env.NODE_ENV === 'production';
    const insecurePlaceholders = new Set([
      'planzoo_dev_secret_change_this_before_production',
      'change_this_to_a_long_random_string_min_32_chars',
    ]);
    if (isProd && (!envSecret || envSecret.length < 32 || insecurePlaceholders.has(envSecret))) {
      throw new Error(
        'Refusing to start in production without a strong AUTH_SECRET (minimum 32 random characters).'
      );
    }

    if (envSecret && envSecret.length >= 16) {
      this.secretBuffer = crypto.createHash('sha256').update(envSecret).digest();
      this.secretInitialized = true;
      return this.secretBuffer;
    }

    try {
      await this.db.query(`
        CREATE TABLE IF NOT EXISTS \`system_settings\` (
          \`setting_key\` VARCHAR(128) PRIMARY KEY,
          \`setting_value\` TEXT NOT NULL,
          \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      const rows: any[] = await this.db.query(
        'SELECT `setting_value` FROM `system_settings` WHERE `setting_key` = ? LIMIT 1',
        ['auth_hmac_secret'],
      );
      if (rows.length > 0 && rows[0].setting_value) {
        this.secretBuffer = Buffer.from(String(rows[0].setting_value), 'hex');
        if (this.secretBuffer.length >= 16) {
          this.secretInitialized = true;
          return this.secretBuffer;
        }
      }

      const generated = crypto.randomBytes(32).toString('hex');
      await this.db.query(
        `INSERT INTO \`system_settings\` (\`setting_key\`, \`setting_value\`)
         VALUES (?, ?)
         ON DUPLICATE KEY UPDATE \`setting_key\` = \`setting_key\``,
        ['auth_hmac_secret', generated],
      );

      const finalRows: any[] = await this.db.query(
        'SELECT `setting_value` FROM `system_settings` WHERE `setting_key` = ? LIMIT 1',
        ['auth_hmac_secret'],
      );
      const hex = finalRows[0]?.setting_value || generated;
      this.secretBuffer = Buffer.from(String(hex), 'hex');
      this.secretInitialized = true;
    } catch {
      // Ephemeral fallback if DB isn't reachable yet
      this.secretInitialized = true;
    }

    return this.secretBuffer;
  }

  isPasswordHashed(storedPassword: string | null | undefined): boolean {
    if (!storedPassword) return false;
    return /^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/i.test(String(storedPassword).trim());
  }

  hashPassword(password: string): string {
    const clean = String(password || '');
    if (this.isPasswordHashed(clean)) {
      return clean.trim();
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(clean, salt, 64).toString('hex');
    return `scrypt$${salt}$${derived}`;
  }

  verifyPassword(
    plainPassword: string,
    storedHash: string | null | undefined,
  ): { valid: boolean; needsRehash: boolean } {
    if (!plainPassword || !storedHash || !String(storedHash).trim()) {
      return { valid: false, needsRehash: false };
    }

    const stored = String(storedHash);
    if (stored.startsWith('scrypt$')) {
      const parts = stored.split('$');
      if (parts.length !== 3) {
        return { valid: false, needsRehash: false };
      }
      const [, salt, hexDigest] = parts;
      if (!salt || !hexDigest) {
        return { valid: false, needsRehash: false };
      }
      try {
        const expected = Buffer.from(hexDigest, 'hex');
        const derived = crypto.scryptSync(plainPassword, salt, 64);
        if (expected.length !== derived.length) {
          return { valid: false, needsRehash: false };
        }
        return {
          valid: crypto.timingSafeEqual(expected, derived),
          needsRehash: false,
        };
      } catch {
        return { valid: false, needsRehash: false };
      }
    }

    // Legacy plaintext password migration check using constant-time byte comparison
    const a = Buffer.from(plainPassword, 'utf8');
    const b = Buffer.from(stored, 'utf8');
    if (a.length !== b.length) {
      return { valid: false, needsRehash: false };
    }
    const matches = crypto.timingSafeEqual(a, b);
    return { valid: matches, needsRehash: matches };
  }

  private base64UrlEncode(input: Buffer | string): string {
    const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
    return buf
      .toString('base64')
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');
  }

  private base64UrlDecode(input: string): Buffer {
    const padLen = (4 - (input.length % 4)) % 4;
    const base64 = input.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
    return Buffer.from(base64, 'base64');
  }

  async signToken(user: {
    id: string;
    role: string;
    email?: string;
    portal?: string;
    tokenVersion?: number;
  }): Promise<string> {
    const secret = await this.ensureSigningSecret();
    const now = Math.floor(Date.now() / 1000);
    const header = this.base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload = this.base64UrlEncode(
      JSON.stringify({
        sub: user.id,
        role: user.role || 'customer',
        email: user.email || '',
        portal: user.portal || user.role || 'customer',
        tv: user.tokenVersion ?? 1,
        iat: now,
        exp: now + 7 * 24 * 60 * 60,
      } as AuthTokenPayload),
    );
    const signingInput = `${header}.${payload}`;
    const signature = this.base64UrlEncode(
      crypto.createHmac('sha256', secret).update(signingInput).digest(),
    );
    return `${signingInput}.${signature}`;
  }

  async verifyToken(token: string): Promise<AuthTokenPayload | null> {
    if (!token || typeof token !== 'string') return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, payloadB64, sigB64] = parts;
    if (!header || !payloadB64 || !sigB64) return null;

    const secret = await this.ensureSigningSecret();
    const expectedSig = this.base64UrlEncode(
      crypto.createHmac('sha256', secret).update(`${header}.${payloadB64}`).digest(),
    );

    const sigBuf = Buffer.from(sigB64, 'utf8');
    const expBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    try {
      const payload = JSON.parse(this.base64UrlDecode(payloadB64).toString('utf8')) as AuthTokenPayload;
      if (!payload?.sub || !payload?.exp) return null;
      const now = Math.floor(Date.now() / 1000);
      if (payload.exp <= now) return null;
      return payload;
    } catch {
      return null;
    }
  }

  async resolveUserFromRequest(authHeader?: string): Promise<AuthenticatedUser | null> {
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.slice(7).trim();
    if (!token) return null;

    const payload = await this.verifyToken(token);
    if (!payload) return null;

    const rows: any[] = await this.db.query(
      'SELECT `id`, `name`, `email`, `phone`, `role`, `active_portal`, `status`, `is_suspended`, `token_version` FROM `users` WHERE `id` = ? LIMIT 1',
      [payload.sub],
    );
    if (!rows || rows.length === 0) return null;

    const u = rows[0];
    const currentVersion = Number(u.token_version ?? 1);
    const tokenVersion = Number(payload.tv ?? 1);
    if (tokenVersion !== currentVersion) {
      return null;
    }

    return {
      id: u.id,
      name: u.name || '',
      email: u.email || '',
      phone: u.phone || '',
      role: u.role || 'customer',
      activePortal: u.active_portal || null,
      status: u.status || 'active',
      isSuspended: Boolean(u.is_suspended),
    };
  }

  private normalizePhone10(val?: string | null): string {
    const digits = String(val || '').replace(/\D/g, '');
    return digits.length >= 10 ? digits.slice(-10) : '';
  }

  async getOwnedVendorIds(user?: AuthenticatedUser | null): Promise<string[]> {
    if (!user) return [];
    const conditions: string[] = ['`owner_user_id` = ?'];
    const params: any[] = [user.id];

    const email = (user.email || '').trim().toLowerCase();
    if (email) {
      conditions.push('LOWER(`contact_email`) = ?');
      params.push(email);
    }

    const phone10 = this.normalizePhone10(user.phone);
    if (phone10) {
      conditions.push("RIGHT(REPLACE(REPLACE(REPLACE(COALESCE(`contact_phone`, ''), '+', ''), ' ', ''), '-', ''), 10) = ?");
      params.push(phone10);
    }

    const rows: any[] = await this.db.query(
      `SELECT \`id\`, \`owner_user_id\`, \`contact_email\`, \`contact_phone\` FROM \`vendors\` WHERE ${conditions.join(' OR ')}`,
      params,
    );

    const matchedIds: string[] = [];
    for (const r of rows) {
      if (this.matchesVendorRow(r, user)) {
        matchedIds.push(r.id);
      }
    }
    return matchedIds;
  }

  matchesVendorRow(row: any, user?: AuthenticatedUser | null): boolean {
    if (!row || !user) return false;
    if (user.role === 'admin') return true;

    const ownerId = row.owner_user_id ?? row.ownerUserId;
    if (ownerId) {
      return ownerId === user.id;
    }

    // Legacy fallback ONLY when owner_user_id is unset (NULL)
    const uEmail = (user.email || '').trim().toLowerCase();
    const vEmail = String(row.contact_email ?? row.contactEmail ?? '').trim().toLowerCase();
    if (uEmail && vEmail && uEmail === vEmail) return true;

    const uPhone10 = this.normalizePhone10(user.phone);
    const vPhone10 = this.normalizePhone10(row.contact_phone ?? row.contactPhone);
    if (uPhone10 && vPhone10 && uPhone10 === vPhone10) return true;

    return false;
  }

  async isVendorOwner(vendorId: string, user?: AuthenticatedUser | null): Promise<boolean> {
    if (!user) return false;
    if (user.role === 'admin') return true;
    const rows: any[] = await this.db.query(
      'SELECT `id`, `owner_user_id`, `contact_email`, `contact_phone` FROM `vendors` WHERE `id` = ? LIMIT 1',
      [vendorId],
    );
    if (!rows || rows.length === 0) return false;
    return this.matchesVendorRow(rows[0], user);
  }
}
