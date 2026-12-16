import crypto from 'node:crypto';
import type { FastifyRequest } from 'fastify';

export type AuditAction =
  | 'LOGIN'
  | 'GUEST_LOGIN'
  | 'REGISTER'
  | 'CHAT_STRIKE'
  | 'JOIN_LEAGUE';

export interface AccessAuditRecord {
  id: string;
  userId: string | null;
  action: AuditAction;
  ipAddress: string;
  remotePort: number | null;
  userAgent: string | null;
  createdAt: string;
}

export interface StoredAuthUser {
  id: string;
  email: string;
  username: string;
  displayName: string;
  passwordHash: string;
  isGuest: boolean;
  activeUniverseId: string | null;
  activeClubId: string | null;
  createdAt: string;
}

export interface JwtPayload {
  sub: string;
  email: string;
  username: string;
  iat: number;
  exp: number;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(keyHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(padded, 'base64').toString('utf8');
}

export function signJwt(
  payload: Omit<JwtPayload, 'iat' | 'exp'>,
  secret: string,
  expiresInSeconds = 7 * 24 * 60 * 60,
): string {
  const now = Math.floor(Date.now() / 1000);
  const fullPayload: JwtPayload = {
    ...payload,
    iat: now,
    exp: now + expiresInSeconds,
  };
  const headerB64 = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadB64 = base64UrlEncode(JSON.stringify(fullPayload));
  const sig = crypto
    .createHmac('sha256', secret)
    .update(`${headerB64}.${payloadB64}`)
    .digest();
  return `${headerB64}.${payloadB64}.${base64UrlEncode(sig)}`;
}

export function verifyJwt(token: string, secret: string): JwtPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;
  if (!headerB64 || !payloadB64 || !sigB64) return null;

  const expectedSig = base64UrlEncode(
    crypto
      .createHmac('sha256', secret)
      .update(`${headerB64}.${payloadB64}`)
      .digest(),
  );

  const sigBuf = Buffer.from(sigB64);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(base64UrlDecode(payloadB64)) as JwtPayload;
    const now = Math.floor(Date.now() / 1000);
    if (typeof parsed.exp !== 'number' || parsed.exp < now) return null;
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Extracts real client IP (cf-connecting-ip -> x-forwarded-for -> request.ip)
 * and remote TCP port (request.socket.remotePort) for security audit logging.
 */
export function extractClientNetworkInfo(req: FastifyRequest): {
  ipAddress: string;
  remotePort: number | null;
  userAgent: string | null;
} {
  const cfIp = req.headers['cf-connecting-ip'];
  const xff = req.headers['x-forwarded-for'];

  let ipAddress = req.ip || '0.0.0.0';
  if (typeof cfIp === 'string' && cfIp.trim().length > 0) {
    ipAddress = cfIp.trim();
  } else if (typeof xff === 'string' && xff.trim().length > 0) {
    ipAddress = xff.split(',')[0]?.trim() || ipAddress;
  }

  const remotePort =
    typeof req.socket?.remotePort === 'number' ? req.socket.remotePort : null;
  const ua = req.headers['user-agent'];
  const userAgent = typeof ua === 'string' ? ua : null;

  return { ipAddress, remotePort, userAgent };
}

export class AuthAuditStore {
  private readonly usersById = new Map<string, StoredAuthUser>();
  private readonly usersByEmail = new Map<string, StoredAuthUser>();
  private readonly usersByUsername = new Map<string, StoredAuthUser>();
  private readonly auditLogs: AccessAuditRecord[] = [];
  private userCounter = 0;

  createUser(params: {
    email: string;
    username: string;
    displayName: string;
    password: string;
  }): StoredAuthUser {
    const emailKey = params.email.trim().toLowerCase();
    const userKey = params.username.trim().toLowerCase();
    if (this.usersByEmail.has(emailKey)) {
      throw new Error('EMAIL_EXISTS');
    }
    if (this.usersByUsername.has(userKey)) {
      throw new Error('USERNAME_EXISTS');
    }

    this.userCounter += 1;
    const id = `50000000-0000-4000-8000-${this.userCounter.toString(16).padStart(12, '0')}`;
    const user: StoredAuthUser = {
      id,
      email: emailKey,
      username: params.username.trim(),
      displayName: params.displayName.trim(),
      passwordHash: hashPassword(params.password),
      isGuest: false,
      activeUniverseId: null,
      activeClubId: null,
      createdAt: new Date().toISOString(),
    };

    this.usersById.set(id, user);
    this.usersByEmail.set(emailKey, user);
    this.usersByUsername.set(userKey, user);
    return user;
  }

  createGuestUser(): StoredAuthUser {
    this.userCounter += 1;
    const id = crypto.randomUUID();
    const tag = String(1000 + (this.userCounter * 73) % 9000);
    const username = `guest_${id.slice(0, 8)}`;
    const email = `${username}@guest.rewritefc.local`;
    const user: StoredAuthUser = {
      id,
      email,
      username,
      displayName: `Menajer #${tag}`,
      passwordHash: '',
      isGuest: true,
      activeUniverseId: null,
      activeClubId: null,
      createdAt: new Date().toISOString(),
    };

    this.usersById.set(id, user);
    this.usersByEmail.set(email, user);
    this.usersByUsername.set(username, user);
    return user;
  }

  setActiveCareer(userId: string, universeId: string, clubId: string | null): void {
    const user = this.usersById.get(userId);
    if (!user) return;
    user.activeUniverseId = universeId;
    user.activeClubId = clubId;
  }

  findByIdentifier(identifier: string): StoredAuthUser | undefined {
    const key = identifier.trim().toLowerCase();
    return this.usersByEmail.get(key) ?? this.usersByUsername.get(key);
  }

  findById(id: string): StoredAuthUser | undefined {
    return this.usersById.get(id);
  }

  recordAudit(
    req: FastifyRequest,
    action: AuditAction,
    userId: string | null,
  ): AccessAuditRecord {
    const net = extractClientNetworkInfo(req);
    const entry: AccessAuditRecord = {
      id: `audit-${this.auditLogs.length + 1}`,
      userId,
      action,
      ipAddress: net.ipAddress,
      remotePort: net.remotePort,
      userAgent: net.userAgent,
      createdAt: new Date().toISOString(),
    };
    this.auditLogs.push(entry);
    return entry;
  }

  getAuditLogs(): readonly AccessAuditRecord[] {
    return this.auditLogs;
  }
}
