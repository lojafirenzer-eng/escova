import { hmacSha256Hex, timingSafeEqualStrings } from './crypto.js';
import type { LiberPayConfig } from './paymentConfig.js';

export type NormalizedPixStatus = 'PENDING' | 'PAID' | 'CANCELLED' | 'FAILED';

export interface GatewayChargeRequest {
  orderCode: string;
  amountBrl: number;
  customer: {
    name: string;
    email: string;
    phone: string;
    document: string;
  };
  items: Array<{ name: string; quantity: number; price: number }>;
  shopOrigin: string;
  tracking?: Record<string, string>;
}

export interface ParsedPixTransaction {
  transactionId: string;
  pixCode: string;
  status: NormalizedPixStatus;
  expiresAt: string | null;
}

const LIBERPAY_AUTH_TIMEOUT_MS = 10_000;
const LIBERPAY_DEPOSIT_TIMEOUT_MS = 20_000;
const LIBERPAY_STATUS_TIMEOUT_MS = 8_000;

const digits = (s: string) => s.replace(/\D/g, '');

export function sanitizeDiagnosticText(raw: string, maxLen = 200): string {
  return raw
    .replace(/<[^>]*>/g, '')
    .replace(/\b(Bearer\s+[A-Za-z0-9._~+/=-]{8,})/gi, 'Bearer [REDACTED]')
    .replace(/\b(sk|pk|whsec|lp_sk|lp_ck|eyJ)[A-Za-z0-9._-]{8,}\b/g, '[REDACTED]')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[EMAIL]')
    .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, '[CPF]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function normalizePixStatus(raw: unknown): NormalizedPixStatus {
  const s = String(raw ?? '').trim().toLowerCase();
  if (
    s === 'paid' ||
    s === 'approved' ||
    s === 'completed' ||
    s === 'confirmed' ||
    s === 'settled' ||
    s === 'pago'
  ) {
    return 'PAID';
  }
  if (s === 'canceled' || s === 'cancelled' || s === 'expired' || s === 'cancelado' || s === 'expirado') {
    return 'CANCELLED';
  }
  if (s === 'failed' || s === 'refused' || s === 'error' || s === 'refunded' || s === 'chargeback') {
    return 'FAILED';
  }
  return 'PENDING';
}

export function isValidPixEmvCode(code: string): boolean {
  const trimmed = code.trim();
  if (trimmed.length < 30 || trimmed.length > 1000) return false;
  if (/[\x00-\x1f\x7f<>]/.test(trimmed)) return false;
  if (!trimmed.startsWith('000201')) return false;
  return trimmed.toLowerCase().includes('br.gov.bcb.pix');
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function pickString(obj: Record<string, unknown> | null | undefined, keys: readonly string[]): string {
  if (!obj) return '';
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === 'string' && val.trim()) return val.trim();
    if (typeof val === 'number' && Number.isFinite(val)) return String(val);
  }
  return '';
}

function extractToken(raw: unknown): string {
  if (!raw || typeof raw !== 'object') return '';
  const r = raw as Record<string, unknown>;
  const data = r.data && typeof r.data === 'object' ? (r.data as Record<string, unknown>) : null;
  for (const candidate of [
    r.token,
    r.access_token,
    r.accessToken,
    data?.token,
    data?.access_token,
    data?.accessToken,
  ]) {
    if (typeof candidate === 'string' && candidate.trim()) return candidate.trim();
  }
  return '';
}

async function getLiberPayAuthHeaders(config: LiberPayConfig): Promise<Record<string, string>> {
  const relay: Record<string, string> = config.proxySecret ? { 'x-proxy-secret': config.proxySecret } : {};

  if (config.authMode === 'headers') {
    return { 'x-public-key': config.clientId, 'x-secret-key': config.clientSecret, ...relay };
  }
  if (config.authMode === 'client-headers') {
    return { 'x-client-id': config.clientId, 'x-client-secret': config.clientSecret, ...relay };
  }
  if (config.authMode === 'basic') {
    const encoded = Buffer.from(`${config.clientId}:${config.clientSecret}`, 'utf8').toString('base64');
    return { Authorization: `Basic ${encoded}`, ...relay };
  }

  // Default OAuth2 client_credentials flow
  if (config.clientId) {
    const res = await fetchWithTimeout(
      `${config.apiBaseUrl}/auth/token`,
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          accept: 'application/json',
          ...relay,
        },
        body: JSON.stringify({
          client_id: config.clientId,
          client_secret: config.clientSecret,
        }),
      },
      LIBERPAY_AUTH_TIMEOUT_MS
    );
    const text = await res.text().catch(() => '');
    const parsed = text ? JSON.parse(text) : {};
    const token = extractToken(parsed);
    if (!res.ok || !token) {
      throw new Error(`Falha ao autenticar na LiberPay (HTTP ${res.status}).`);
    }
    return { Authorization: `Bearer ${token}`, ...relay };
  }

  return { Authorization: `Bearer ${config.clientSecret}`, ...relay };
}

function normalizePhone(phone: string): string {
  let d = digits(phone);
  if (d.length > 11 && d.startsWith('55')) d = d.slice(2);
  if (d.length === 12 && d.startsWith('0')) d = d.slice(1);
  return d;
}

const PIX_CODE_KEYS = [
  'qrcode',
  'qr_code',
  'qrCode',
  'pixCode',
  'pix_code',
  'copyPaste',
  'copy_paste',
  'emv',
  'payload',
  'brcode',
  'br_code',
  'pix_copia_e_cola',
  'qr_code_text',
  'qrCodeText',
  'code',
] as const;

const TX_ID_KEYS = ['transactionId', 'transaction_id', 'id', 'uuid', 'reference'] as const;
const STATUS_KEYS = ['transactionStatus', 'status'] as const;
const EXPIRES_KEYS = ['expiresAt', 'expires_at', 'expirationDate', 'expiration_date'] as const;

export function parseLiberPayDepositResponse(httpStatus: number, raw: unknown): ParsedPixTransaction {
  if (httpStatus < 200 || httpStatus >= 300 || !raw || typeof raw !== 'object') {
    throw new Error(`LiberPay retornou HTTP ${httpStatus}.`);
  }

  const root = raw as Record<string, unknown>;
  const rootData = root.data && typeof root.data === 'object' ? (root.data as Record<string, unknown>) : null;
  const qrResp =
    (root.qrCodeResponse && typeof root.qrCodeResponse === 'object'
      ? (root.qrCodeResponse as Record<string, unknown>)
      : null) ??
    (rootData?.qrCodeResponse && typeof rootData.qrCodeResponse === 'object'
      ? (rootData.qrCodeResponse as Record<string, unknown>)
      : null);
  const txObj =
    root.transaction && typeof root.transaction === 'object'
      ? (root.transaction as Record<string, unknown>)
      : null;
  const pixObj =
    root.pix && typeof root.pix === 'object' ? (root.pix as Record<string, unknown>) : null;

  const rawStatus =
    pickString(qrResp, STATUS_KEYS) ||
    pickString(rootData, STATUS_KEYS) ||
    pickString(txObj, STATUS_KEYS) ||
    pickString(root, STATUS_KEYS);
  const status = normalizePixStatus(rawStatus);
  if (status === 'FAILED' || status === 'CANCELLED') {
    throw new Error(`Cobrança Pix recusada pela adquirente (${rawStatus || status}).`);
  }

  const transactionId =
    pickString(qrResp, TX_ID_KEYS) ||
    pickString(rootData, TX_ID_KEYS) ||
    pickString(txObj, TX_ID_KEYS) ||
    pickString(root, TX_ID_KEYS);

  const pixCode =
    pickString(qrResp, PIX_CODE_KEYS) ||
    pickString(pixObj, PIX_CODE_KEYS) ||
    pickString(txObj, PIX_CODE_KEYS) ||
    pickString(rootData, PIX_CODE_KEYS) ||
    pickString(root, PIX_CODE_KEYS);

  if (!transactionId || !pixCode || !isValidPixEmvCode(pixCode)) {
    throw new Error('LiberPay não retornou um código Pix EMV válido.');
  }

  const expiresAt =
    pickString(qrResp, EXPIRES_KEYS) ||
    pickString(rootData, EXPIRES_KEYS) ||
    pickString(pixObj, EXPIRES_KEYS) ||
    pickString(root, EXPIRES_KEYS) ||
    null;

  return { transactionId, pixCode, status, expiresAt };
}

export async function createLiberPayPixCharge(
  config: LiberPayConfig,
  input: GatewayChargeRequest
): Promise<ParsedPixTransaction> {
  const authHeaders = await getLiberPayAuthHeaders(config);
  const payload = {
    amount: Number(input.amountBrl.toFixed(2)),
    external_id: input.orderCode,
    payment_method: 'pix' as const,
    payer: {
      name: input.customer.name.replace(/\s+/g, ' ').trim().slice(0, 120),
      document: digits(input.customer.document),
      email: input.customer.email.trim().toLowerCase(),
      phone: normalizePhone(input.customer.phone),
    },
    metadata: {
      provider: 'CandyBrush',
      user_email: input.customer.email.trim().toLowerCase(),
      order_id: input.orderCode,
      checkout_url: `${input.shopOrigin}/checkout`,
      shop_url: input.shopOrigin,
      ...(input.tracking ?? {}),
    },
  };

  const res = await fetchWithTimeout(
    `${config.apiBaseUrl}${config.pixCreatePath}`,
    {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json',
        ...authHeaders,
      },
      body: JSON.stringify(payload),
    },
    LIBERPAY_DEPOSIT_TIMEOUT_MS
  );

  const rawText = await res.text().catch(() => '');
  let parsed: unknown = {};
  try {
    parsed = rawText ? JSON.parse(rawText) : {};
  } catch {
    parsed = { error: sanitizeDiagnosticText(rawText, 180) };
  }

  return parseLiberPayDepositResponse(res.status, parsed);
}

export async function fetchLiberPayStatus(
  config: LiberPayConfig,
  transactionId: string
): Promise<{ ok: boolean; status: NormalizedPixStatus; raw?: Record<string, unknown> }> {
  try {
    const authHeaders = await getLiberPayAuthHeaders(config);
    const safeId = encodeURIComponent(transactionId);
    const path = config.statusPathTemplate.includes('{id}')
      ? config.statusPathTemplate.replace('{id}', safeId)
      : `${config.statusPathTemplate.replace(/\/+$/, '')}/${safeId}`;

    const res = await fetchWithTimeout(
      `${config.apiBaseUrl}${path}`,
      {
        method: 'GET',
        headers: { accept: 'application/json', ...authHeaders },
      },
      LIBERPAY_STATUS_TIMEOUT_MS
    );
    if (!res.ok) return { ok: false, status: 'PENDING' };
    const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    if (!data || typeof data !== 'object') return { ok: false, status: 'PENDING' };

    const nested = (
      data.qrCodeResponse && typeof data.qrCodeResponse === 'object'
        ? data.qrCodeResponse
        : data.data && typeof data.data === 'object'
          ? data.data
          : data.transaction && typeof data.transaction === 'object'
            ? data.transaction
            : data
    ) as Record<string, unknown>;

    const status = normalizePixStatus(
      nested.transactionStatus ?? nested.status ?? data.transactionStatus ?? data.status
    );
    return { ok: true, status, raw: nested };
  } catch {
    return { ok: false, status: 'PENDING' };
  }
}

export function mapLiberPayWebhookEventToStatus(
  event: string,
  rawStatus?: unknown
): NormalizedPixStatus | null {
  const ev = event.trim().toLowerCase();
  if (ev === 'payment.paid' || ev === 'deposit.paid' || ev === 'transaction.paid') return 'PAID';
  if (ev === 'payment.cancelled' || ev === 'payment.canceled' || ev === 'payment.expired') {
    return 'CANCELLED';
  }
  if (ev === 'payment.failed' || ev === 'payment.refunded' || ev === 'payment.chargeback') {
    return 'FAILED';
  }
  if (ev === 'payment.created' || ev === 'payment.pending') return 'PENDING';
  if (rawStatus !== undefined && rawStatus !== null && String(rawStatus).trim()) {
    return normalizePixStatus(rawStatus);
  }
  return null;
}

export function verifyLiberPayWebhookSignature(
  signatureHeader: string | null,
  timestampHeader: string | null,
  rawBody: string,
  secret: string,
  toleranceSec = 300
): boolean {
  if (!signatureHeader || !secret) return false;
  const sigRaw = signatureHeader.trim();
  const hex = sigRaw.toLowerCase().startsWith('sha256=')
    ? sigRaw.slice('sha256='.length).trim().toLowerCase()
    : sigRaw.toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(hex)) return false;

  if (timestampHeader && timestampHeader.trim()) {
    const tsRaw = timestampHeader.trim();
    const num = Number(tsRaw);
    const tsSec = Number.isFinite(num) && num > 0 ? (num > 1e12 ? num / 1000 : num) : Date.parse(tsRaw) / 1000;
    if (!Number.isFinite(tsSec) || Math.abs(Date.now() / 1000 - tsSec) > toleranceSec) return false;
    const expectedTsHex = hmacSha256Hex(secret, `${tsRaw}.${rawBody}`).toLowerCase();
    if (timingSafeEqualStrings(expectedTsHex, hex)) return true;
  }

  const expectedBodyHex = hmacSha256Hex(secret, rawBody).toLowerCase();
  return timingSafeEqualStrings(expectedBodyHex, hex);
}

// Bounded in-memory tracking & delivery idempotency
const MAX_TRACKED_TX = 500;
const MAX_DELIVERY_IDS = 1000;

export interface TrackedGatewayTransaction {
  status: NormalizedPixStatus;
  provider: 'liberpay' | 'vtxpag' | 'demo';
  orderCode: string;
  email: string;
  name: string;
  phone: string;
  amount: number;
  items: Array<{ name: string; quantity: number; price: number }>;
  pixCode?: string;
  createdAt: number;
}

const trackedTransactions = new Map<string, TrackedGatewayTransaction>();
const processedDeliveries = new Set<string>();
const claimedPaidSideEffects = new Set<string>();

export function registerGatewayTransaction(txId: string, tx: TrackedGatewayTransaction): void {
  if (!txId) return;
  if (trackedTransactions.size >= MAX_TRACKED_TX && !trackedTransactions.has(txId)) {
    const oldest = trackedTransactions.keys().next().value;
    if (oldest) trackedTransactions.delete(oldest);
  }
  trackedTransactions.set(txId, tx);
}

export function getTrackedTransaction(txId: string): TrackedGatewayTransaction | null {
  return trackedTransactions.get(txId) ?? null;
}

export function claimDeliveryId(deliveryId: string | null | undefined): boolean {
  if (!deliveryId) return true;
  if (processedDeliveries.has(deliveryId)) return false;
  if (processedDeliveries.size >= MAX_DELIVERY_IDS) {
    const oldest = processedDeliveries.values().next().value;
    if (oldest) processedDeliveries.delete(oldest);
  }
  processedDeliveries.add(deliveryId);
  return true;
}

export function claimPaidSideEffects(txId: string): boolean {
  if (claimedPaidSideEffects.has(txId)) return false;
  if (claimedPaidSideEffects.size >= MAX_TRACKED_TX) {
    const oldest = claimedPaidSideEffects.values().next().value;
    if (oldest) claimedPaidSideEffects.delete(oldest);
  }
  claimedPaidSideEffects.add(txId);
  return true;
}
