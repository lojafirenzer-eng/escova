import { hmacSha256Hex, timingSafeEqualStrings } from './crypto.js';
import type { VtxPagConfig } from './paymentConfig.js';
import type { GatewayChargeRequest, NormalizedPixStatus, ParsedPixTransaction } from './liberpay.js';

const digits = (s: string) => s.replace(/\D/g, '');

function vtxHeaders(config: VtxPagConfig): Record<string, string> {
  return {
    Authorization: `Bearer ${config.apiKey}`,
    'x-api-key': config.apiKey,
    'content-type': 'application/json',
    accept: 'application/json',
  };
}

export function mapVtxPagStatus(raw: unknown): NormalizedPixStatus {
  const s = String(raw ?? '').trim().toLowerCase();
  if (s === 'paid' || s === 'approved' || s === 'completed') return 'PAID';
  if (s === 'canceled' || s === 'cancelled' || s === 'expired' || s === 'refunded') return 'CANCELLED';
  if (s === 'failed' || s === 'refused') return 'FAILED';
  return 'PENDING';
}

export function mapVtxPagWebhookEventToStatus(
  eventType: string,
  rawStatus?: unknown
): NormalizedPixStatus | null {
  const ev = eventType.trim().toLowerCase();
  if (ev === 'sale.paid') return 'PAID';
  if (ev === 'sale.refunded' || ev === 'sale.canceled' || ev === 'sale.cancelled') return 'CANCELLED';
  if (ev === 'sale.pending') return 'PENDING';
  if (rawStatus !== undefined && rawStatus !== null && String(rawStatus).trim()) {
    return mapVtxPagStatus(rawStatus);
  }
  return null;
}

export async function createVtxPagPixCharge(
  config: VtxPagConfig,
  input: GatewayChargeRequest
): Promise<ParsedPixTransaction> {
  const amountCents = Math.round(input.amountBrl * 100);
  if (!Number.isInteger(amountCents) || amountCents < 100 || amountCents > 10_000_000) {
    throw new Error('Valor do pedido fora do limite permitido pela VtxPag.');
  }

  const rawPhone = digits(input.customer.phone);
  const phone = rawPhone.length > 11 && rawPhone.startsWith('55') ? rawPhone.slice(2) : rawPhone;
  const document = digits(input.customer.document);

  const body = {
    ...(config.productCode ? { product: config.productCode } : {}),
    amount_cents: amountCents,
    customer: {
      name: input.customer.name.trim().slice(0, 120),
      email: input.customer.email.trim().toLowerCase().slice(0, 160),
      phone: phone.slice(0, 15),
      ...(document.length >= 11 && document.length <= 14 ? { document } : {}),
    },
    external_id: input.orderCode.slice(0, 100),
    ...(input.tracking && Object.keys(input.tracking).length > 0 ? { tracking: input.tracking } : {}),
    ...(config.splits && config.splits.length > 0 ? { splits: config.splits } : {}),
  };

  const res = await fetch(`${config.apiBaseUrl}/v1/transactions`, {
    method: 'POST',
    headers: vtxHeaders(config),
    body: JSON.stringify(body),
  });

  const raw = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (!res.ok || !raw) {
    throw new Error(`VtxPag retornou HTTP ${res.status}.`);
  }

  const r =
    raw.data && typeof raw.data === 'object' && raw.id === undefined
      ? (raw.data as Record<string, unknown>)
      : raw;
  const pixObj = r.pix && typeof r.pix === 'object' ? (r.pix as Record<string, unknown>) : null;
  const id = typeof r.id === 'string' ? r.id.trim() : typeof r.id === 'number' ? String(r.id) : '';
  const pixCode =
    (typeof pixObj?.code === 'string' && pixObj.code.trim()) ||
    (typeof pixObj?.qr_code === 'string' && pixObj.qr_code.trim()) ||
    (typeof pixObj?.copy_paste === 'string' && pixObj.copy_paste.trim()) ||
    (typeof pixObj?.emv === 'string' && pixObj.emv.trim()) ||
    (typeof r.pix_code === 'string' && r.pix_code.trim()) ||
    (typeof r.qr_code === 'string' && r.qr_code.trim()) ||
    '';

  if (!id || !pixCode) {
    throw new Error('VtxPag não retornou um código Pix válido.');
  }

  return {
    transactionId: id,
    pixCode,
    status: mapVtxPagStatus(r.status),
    expiresAt: typeof pixObj?.expires_at === 'string' ? pixObj.expires_at : null,
  };
}

export async function fetchVtxPagStatus(
  config: VtxPagConfig,
  transactionId: string
): Promise<{ ok: boolean; status: NormalizedPixStatus; raw?: Record<string, unknown> }> {
  try {
    const res = await fetch(`${config.apiBaseUrl}/v1/transactions/${encodeURIComponent(transactionId)}`, {
      method: 'GET',
      headers: vtxHeaders(config),
    });
    if (!res.ok) return { ok: false, status: 'PENDING' };
    const root = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    if (!root) return { ok: false, status: 'PENDING' };
    const r =
      root.data && typeof root.data === 'object' && typeof root.status !== 'string'
        ? (root.data as Record<string, unknown>)
        : root;
    return { ok: true, status: mapVtxPagStatus(r.status), raw: r };
  } catch {
    return { ok: false, status: 'PENDING' };
  }
}

export function verifyVtxPagSignature(
  signatureHeader: string | null,
  timestampHeader: string | null,
  rawBody: string,
  secret: string,
  toleranceSec = 300
): boolean {
  if (!signatureHeader || !timestampHeader || !secret) return false;
  const tsRaw = timestampHeader.trim();
  const sigRaw = signatureHeader.trim();
  if (!tsRaw || !sigRaw.toLowerCase().startsWith('sha256=')) return false;
  const hex = sigRaw.slice('sha256='.length).trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(hex)) return false;

  const num = Number(tsRaw);
  const tsSec = Number.isFinite(num) && num > 0 ? (num > 1e12 ? num / 1000 : num) : Date.parse(tsRaw) / 1000;
  if (!Number.isFinite(tsSec) || Math.abs(Date.now() / 1000 - tsSec) > toleranceSec) return false;

  const expectedHex = hmacSha256Hex(secret, `${tsRaw}.${rawBody}`).toLowerCase();
  return timingSafeEqualStrings(expectedHex, hex);
}
