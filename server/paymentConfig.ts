import { readEnv } from './crypto.js';

export type PaymentProvider = 'liberpay' | 'vtxpag';
export type LiberPayAuthMode = 'bearer' | 'headers' | 'client-headers' | 'basic';

export interface LiberPayConfig {
  provider: 'liberpay';
  clientId: string;
  clientSecret: string;
  apiBaseUrl: string;
  pixCreatePath: string;
  statusPathTemplate: string;
  authMode: LiberPayAuthMode;
  webhookSecret?: string;
  proxyConfigured?: boolean;
  proxySecret?: string;
}

export interface VtxPagSplitConfig {
  recipient_id: string;
  percentage?: number;
  amount_cents?: number;
}

export interface VtxPagConfig {
  provider: 'vtxpag';
  apiKey: string;
  apiBaseUrl: string;
  productCode?: string;
  webhookSecret?: string;
  splits?: VtxPagSplitConfig[];
}

export type PaymentGatewayConfig = LiberPayConfig | VtxPagConfig;

export interface PaymentGatewaysStatus {
  activeProvider: PaymentProvider | null;
  demoMode: boolean;
  providers: {
    liberpay: {
      configured: boolean;
      apiBaseUrl: string | null;
      authMode: LiberPayAuthMode | null;
      pixCreatePath: string | null;
      webhookSecretConfigured: boolean;
      proxyConfigured: boolean;
      supportsPix: true;
      supportsCard: false;
    };
    vtxpag: {
      configured: boolean;
      apiBaseUrl: string | null;
      productCodeConfigured: boolean;
      webhookSecretConfigured: boolean;
      splitsCount: number;
      supportsPix: true;
      supportsCard: false;
    };
  };
}

const DEFAULT_LIBERPAY_BASE = 'https://api.liberpay.pro';
const DEFAULT_VTXPAG_BASE = 'https://api.vtxpag.com';

const ALLOWED_GATEWAY_HOSTS = new Set([
  'api.liberpay.pro',
  'api.liberpay.com.br',
  'api.vtxpag.com',
  'api.vtxpag.com.br',
  'api.fluxapay.com',
  'api.fluxapay.com.br',
]);

function isPrivateOrLocalHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (h === 'localhost' || h === '::1' || h.endsWith('.local') || h.endsWith('.internal')) return true;
  if (/^127\./.test(h) || /^10\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h)) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(h)) return true;
  return false;
}

function validateHttpsBaseUrl(raw: string, requireAllowlist: boolean): string {
  const parsed = new URL(raw.trim());
  if (parsed.protocol !== 'https:') {
    throw new Error('Gateway URL deve utilizar HTTPS.');
  }
  if (isPrivateOrLocalHost(parsed.hostname)) {
    throw new Error('Gateway URL não pode apontar para endereço local/privado.');
  }
  if (requireAllowlist && !ALLOWED_GATEWAY_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new Error(`Host de gateway não permitido: ${parsed.hostname}`);
  }
  return parsed.origin + parsed.pathname.replace(/\/+$/, '');
}

function sanitizePath(raw: string | undefined, fallback: string): string {
  const candidate = (raw || '').trim();
  if (!candidate) return fallback;
  if (!candidate.startsWith('/') || candidate.includes('..') || /\s/.test(candidate)) {
    return fallback;
  }
  return candidate;
}

function parseAuthMode(raw: string | undefined): LiberPayAuthMode {
  const mode = (raw || '').trim().toLowerCase();
  if (mode === 'headers' || mode === 'client-headers' || mode === 'basic') return mode;
  return 'bearer';
}

function pickFirstEnv(names: readonly string[]): string {
  for (const name of names) {
    const val = readEnv(name);
    if (val) return val;
  }
  return '';
}

function parseSplits(raw: string): VtxPagSplitConfig[] | undefined {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return undefined;
    const valid: VtxPagSplitConfig[] = [];
    for (const item of parsed) {
      if (item && typeof item === 'object' && typeof item.recipient_id === 'string' && item.recipient_id.trim()) {
        valid.push({
          recipient_id: item.recipient_id.trim(),
          ...(typeof item.percentage === 'number' ? { percentage: item.percentage } : {}),
          ...(typeof item.amount_cents === 'number' ? { amount_cents: item.amount_cents } : {}),
        });
      }
    }
    return valid.length > 0 ? valid : undefined;
  } catch {
    return undefined;
  }
}

export function getProviderConfig(provider: PaymentProvider): PaymentGatewayConfig | null {
  if (provider === 'liberpay') {
    const authMode = parseAuthMode(readEnv('LIBERPAY_AUTH_MODE'));
    const clientId = readEnv('LIBERPAY_CLIENT_ID') || '';
    const clientSecret = readEnv('LIBERPAY_CLIENT_SECRET') || '';
    if (!clientSecret) return null;
    if (authMode !== 'bearer' && !clientId) return null;

    const webhookSecret = readEnv('LIBERPAY_WEBHOOK_SECRET') || undefined;
    const proxyUrl = readEnv('LIBERPAY_PROXY_URL') || '';
    const proxySecret = readEnv('LIBERPAY_PROXY_SECRET') || undefined;
    const pixCreatePath = sanitizePath(readEnv('LIBERPAY_PIX_PATH'), '/payments/deposit');
    const statusPathTemplate = sanitizePath(
      readEnv('LIBERPAY_STATUS_PATH'),
      '/payments/transactions/{id}/status?type=deposit'
    );

    if (proxyUrl) {
      return {
        provider: 'liberpay',
        clientId,
        clientSecret,
        apiBaseUrl: validateHttpsBaseUrl(proxyUrl, false),
        pixCreatePath,
        statusPathTemplate,
        authMode,
        ...(webhookSecret ? { webhookSecret } : {}),
        proxyConfigured: true,
        ...(proxySecret ? { proxySecret } : {}),
      };
    }

    const rawBase = readEnv('LIBERPAY_API_BASE_URL') || DEFAULT_LIBERPAY_BASE;
    return {
      provider: 'liberpay',
      clientId,
      clientSecret,
      apiBaseUrl: validateHttpsBaseUrl(rawBase, !readEnv('LIBERPAY_API_BASE_URL')),
      pixCreatePath,
      statusPathTemplate,
      authMode,
      ...(webhookSecret ? { webhookSecret } : {}),
    };
  }

  const apiKey = pickFirstEnv([
    'FLUXA_API_KEY',
    'VTXPAG_API_KEY',
    'VTXPAG_SECRET_KEY',
    'FLUXA_SECRET_KEY',
    'VTXPAG_SECRET',
    'FLUXA_SECRET',
    'VTXPAG_TOKEN',
    'FLUXA_TOKEN',
  ]);
  if (!apiKey) return null;

  const rawBase =
    pickFirstEnv(['VTXPAG_BASE_URL', 'FLUXA_BASE_URL', 'VTXPAG_API_BASE_URL']) || DEFAULT_VTXPAG_BASE;
  const rawProductCode = pickFirstEnv([
    'VTXPAG_PRODUCT_CODE',
    'FLUXA_PRODUCT_CODE',
    'VTXPAG_PRODUCT',
    'FLUXA_PRODUCT',
  ]);
  const extractedProduct = rawProductCode.match(/\/c\/([A-Za-z0-9_-]{2,80})/)?.[1] ?? rawProductCode;
  const webhookSecret = pickFirstEnv(['VTXPAG_WEBHOOK_SECRET', 'FLUXA_WEBHOOK_SECRET']) || undefined;
  const rawSplits = pickFirstEnv(['VTXPAG_SPLITS_JSON', 'FLUXA_SPLITS_JSON']);
  const splits = rawSplits ? parseSplits(rawSplits) : undefined;

  return {
    provider: 'vtxpag',
    apiKey,
    apiBaseUrl: validateHttpsBaseUrl(rawBase, !pickFirstEnv(['VTXPAG_BASE_URL', 'FLUXA_BASE_URL'])),
    ...(extractedProduct ? { productCode: extractedProduct } : {}),
    ...(webhookSecret ? { webhookSecret } : {}),
    ...(splits ? { splits } : {}),
  };
}

export function getPaymentGatewayConfig(): PaymentGatewayConfig | null {
  try {
    const liber = getProviderConfig('liberpay');
    if (liber) return liber;
  } catch {
    // Fallback to VtxPag if LiberPay config URL is invalid
  }
  try {
    return getProviderConfig('vtxpag');
  } catch {
    return null;
  }
}

export function getPaymentGatewaysStatus(): PaymentGatewaysStatus {
  let liberpayCfg: LiberPayConfig | null = null;
  let vtxpagCfg: VtxPagConfig | null = null;

  try {
    const cfg = getProviderConfig('liberpay');
    if (cfg?.provider === 'liberpay') liberpayCfg = cfg;
  } catch {
    liberpayCfg = null;
  }

  try {
    const cfg = getProviderConfig('vtxpag');
    if (cfg?.provider === 'vtxpag') vtxpagCfg = cfg;
  } catch {
    vtxpagCfg = null;
  }

  const activeProvider: PaymentProvider | null = liberpayCfg
    ? 'liberpay'
    : vtxpagCfg
      ? 'vtxpag'
      : null;

  return {
    activeProvider,
    demoMode: activeProvider === null,
    providers: {
      liberpay: {
        configured: Boolean(liberpayCfg),
        apiBaseUrl: liberpayCfg?.apiBaseUrl ?? null,
        authMode: liberpayCfg?.authMode ?? null,
        pixCreatePath: liberpayCfg?.pixCreatePath ?? null,
        webhookSecretConfigured: Boolean(liberpayCfg?.webhookSecret),
        proxyConfigured: Boolean(liberpayCfg?.proxyConfigured || liberpayCfg?.proxySecret),
        supportsPix: true,
        supportsCard: false,
      },
      vtxpag: {
        configured: Boolean(vtxpagCfg),
        apiBaseUrl: vtxpagCfg?.apiBaseUrl ?? null,
        productCodeConfigured: Boolean(vtxpagCfg?.productCode),
        webhookSecretConfigured: Boolean(vtxpagCfg?.webhookSecret),
        splitsCount: vtxpagCfg?.splits?.length ?? 0,
        supportsPix: true,
        supportsCard: false,
      },
    },
  };
}
