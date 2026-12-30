import {
  hashPasswordScrypt,
  hmacSha256Hex,
  randomHex,
  readEnv,
  timingSafeEqualStrings,
  verifyPasswordScrypt,
} from './crypto.js';

const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const activeSessions = new Map<string, { expiresAt: number }>();
const revokedTokens = new Set<string>();

interface ClaimedAdminRecord {
  salt: string;
  passwordHash: string;
  claimedAt: number;
}

let claimedAdminRecord: ClaimedAdminRecord | null = null;
const memorySigningSecret = randomHex(32);

export type AdminAuthMode = 'env_configured' | 'setup_required' | 'password_configured';

function getEnvAdminPassword(): string {
  const primary = readEnv('ADMIN_PASSWORD');
  if (primary && primary.length >= 6) return primary;
  const fallback = readEnv('RECOVERY_ADMIN_PASSCODE');
  if (fallback && fallback.length >= 6) return fallback;
  return '';
}

function getSigningKey(): string {
  const envPass = getEnvAdminPassword();
  const extra = readEnv('RECOVERY_TOKEN_SECRET') || '';
  if (envPass) return `candybrush-admin-v1:${envPass}:${extra}`;
  return `candybrush-admin-mem:${memorySigningSecret}`;
}

export function getAdminAuthMode(): AdminAuthMode {
  if (getEnvAdminPassword()) return 'env_configured';
  return claimedAdminRecord ? 'password_configured' : 'setup_required';
}

function issueSession(): { token: string; expiresAt: number } {
  const now = Date.now();
  for (const [k, v] of activeSessions.entries()) {
    if (v.expiresAt <= now) activeSessions.delete(k);
  }
  const expiresAt = now + SESSION_TTL_MS;
  const payload = `v1.${expiresAt.toString(16)}.${randomHex(8)}`;
  const sig = hmacSha256Hex(getSigningKey(), payload);
  const token = `${payload}.${sig}`;
  activeSessions.set(token, { expiresAt });
  return { token, expiresAt };
}

export function claimInitialAdminPassword(
  password: string
): { ok: true; token: string; expiresAt: number } | { ok: false; status: number; error: string } {
  if (getAdminAuthMode() !== 'setup_required') {
    return { ok: false, status: 409, error: 'A senha de administrador já foi configurada.' };
  }
  const trimmed = password.trim();
  if (trimmed.length < 8 || trimmed.length > 128) {
    return { ok: false, status: 400, error: 'Escolha uma senha com 8 a 128 caracteres.' };
  }
  const salt = randomHex(16);
  const passwordHash = hashPasswordScrypt(trimmed, salt);
  claimedAdminRecord = { salt, passwordHash, claimedAt: Date.now() };
  return { ok: true, ...issueSession() };
}

export function verifyAdminPassword(
  password: string
): { ok: true; token: string; expiresAt: number } | { ok: false; status: number; error: string } {
  const mode = getAdminAuthMode();
  if (mode === 'setup_required') {
    return { ok: false, status: 409, error: 'Configure a senha de administrador primeiro.' };
  }
  const trimmed = password.trim();
  if (!trimmed) {
    return { ok: false, status: 401, error: 'Informe a senha de administrador.' };
  }
  if (mode === 'env_configured') {
    if (!timingSafeEqualStrings(trimmed, getEnvAdminPassword())) {
      return { ok: false, status: 401, error: 'Senha de administrador incorreta.' };
    }
    return { ok: true, ...issueSession() };
  }
  if (
    !claimedAdminRecord ||
    !verifyPasswordScrypt(trimmed, claimedAdminRecord.salt, claimedAdminRecord.passwordHash)
  ) {
    return { ok: false, status: 401, error: 'Senha de administrador incorreta.' };
  }
  return { ok: true, ...issueSession() };
}

export function extractBearer(authHeader: string | undefined): string | null {
  if (!authHeader) return null;
  const match = /^Bearer\s+([A-Za-z0-9._-]{32,180})$/.exec(authHeader.trim());
  return match?.[1] ?? null;
}

export function verifyAdminAuthHeader(authHeader: string | undefined): boolean {
  const token = extractBearer(authHeader);
  if (!token || revokedTokens.has(token)) return false;

  const session = activeSessions.get(token);
  if (session) {
    if (session.expiresAt <= Date.now()) {
      activeSessions.delete(token);
      return false;
    }
    return true;
  }

  const parts = token.split('.');
  if (parts.length !== 4 || parts[0] !== 'v1') return false;
  const [, expHex, nonce, sig] = parts;
  if (!expHex || !nonce || !sig) return false;
  const expiresAt = Number.parseInt(expHex, 16);
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return false;
  const expected = hmacSha256Hex(getSigningKey(), `v1.${expHex}.${nonce}`);
  return timingSafeEqualStrings(sig, expected);
}

export function revokeAdminToken(authHeader: string | undefined): void {
  const token = extractBearer(authHeader);
  if (!token) return;
  activeSessions.delete(token);
  if (revokedTokens.size > 500) {
    const oldest = revokedTokens.values().next().value;
    if (oldest) revokedTokens.delete(oldest);
  }
  revokedTokens.add(token);
}
