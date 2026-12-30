import { sha256Hex } from '../crypto.js';

export const BRAZIL_TIMEZONE = 'America/Sao_Paulo';
export const DEFAULT_CARRIER = 'Correios Sedex / Loggi';
export const DEFAULT_DELIVERY_ESTIMATE = '5 a 15 dias úteis';

export type StatusEnvio =
  | 'Pagamento confirmado'
  | 'Aguardando postagem'
  | 'Objeto postado no centro logístico'
  | 'Em trânsito'
  | 'Saiu para entrega'
  | 'Entregue';

export const STATUS_ENVIO_VALUES: readonly StatusEnvio[] = [
  'Pagamento confirmado',
  'Aguardando postagem',
  'Objeto postado no centro logístico',
  'Em trânsito',
  'Saiu para entrega',
  'Entregue',
] as const;

export type EmailEtapa =
  | 'confirmacao'
  | 'postado_1h'
  | 'em_transito'
  | 'atualizacao_5d'
  | 'entregue';

export const EMAIL_ETAPA_VALUES: readonly EmailEtapa[] = [
  'confirmacao',
  'postado_1h',
  'em_transito',
  'atualizacao_5d',
  'entregue',
] as const;

export const EMAIL_ETAPA_LABELS: Record<EmailEtapa, string> = {
  confirmacao: 'Confirmação',
  postado_1h: 'Postado (1h)',
  em_transito: 'Em trânsito',
  atualizacao_5d: 'Atualização 5 dias',
  entregue: 'Entregue',
};

export interface EmailLogRow {
  id: string;
  pedido_id: string;
  etapa: EmailEtapa;
  email_destino: string;
  resend_id: string | null;
  status: 'enviado' | 'erro';
  erro_detalhe: string | null;
  enviado_em: string;
}

export interface PedidoRow {
  id: string;
  external_order_id: string;
  cliente_nome: string;
  cliente_email: string;
  cliente_telefone: string | null;
  amount: number;
  status_pagamento: 'Pago' | 'Pendente';
  data_pagamento: string | null;
  codigo_rastreio: string;
  codigo_rastreio_real: boolean;
  status_envio: StatusEnvio;
  status_manual?: boolean;
  updated_at: string;
  email_logs: EmailLogRow[];
}

export interface TrackingTimelineEvent {
  id: string;
  status: StatusEnvio;
  title: string;
  description: string;
  location: string;
  timestamp: number;
  formattedDateTime: string;
  isCurrent: boolean;
}

export interface ComputedTrackingView {
  trackingCode: string;
  isRealTrackingCode: boolean;
  carrier: string;
  deliveryEstimate: string;
  statusEnvio: StatusEnvio;
  badgeLabel: string;
  stepperIndex: 0 | 1 | 2 | 3;
  isManualOverride: boolean;
  paidAtFormatted: string | null;
  events: TrackingTimelineEvent[];
}

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

export const TRACKING_OFFSETS_MS = {
  preparing: 5 * 60 * 1000,
  posted: 1 * HOUR_MS,
  inTransitInitial: 2 * DAY_MS,
  inTransitDay5: 7 * DAY_MS,
  inTransitDay10: 12 * DAY_MS,
  outForDelivery: 13 * DAY_MS,
  delivered: 14 * DAY_MS,
} as const;

export function formatDateTimeBrasilia(input: string | number | null | undefined): string {
  if (input === null || input === undefined || input === '') return '—';
  const ms = typeof input === 'number' ? input : Date.parse(input);
  if (!Number.isFinite(ms)) return '—';
  try {
    const parts = new Intl.DateTimeFormat('pt-BR', {
      timeZone: BRAZIL_TIMEZONE,
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(new Date(ms));
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
    return `${get('day')}/${get('month')}/${get('year')} às ${get('hour')}:${get('minute')}`;
  } catch {
    return new Date(ms).toISOString();
  }
}

export function generateSimulatedTrackingCode(seedKey: string): string {
  const normalized = String(seedKey || 'CANDYBRUSH').trim().toUpperCase();
  const hex = sha256Hex(`candybrush-correios-v1:${normalized}`);
  let digits = '';
  for (let i = 0; i < hex.length && digits.length < 8; i++) {
    const code = Number.parseInt(hex[i]!, 16);
    digits += String(code % 10);
  }
  return `CB${digits.padEnd(8, '0').slice(0, 8)}BR`;
}

export function normalizeTrackingCodeInput(raw: string): string | null {
  const clean = String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!/^[A-Z0-9-]{6,32}$/.test(clean)) return null;
  return clean;
}

export function statusToBadgeLabel(status: StatusEnvio): string {
  switch (status) {
    case 'Pagamento confirmado':
      return 'Confirmado';
    case 'Aguardando postagem':
      return 'Em separação';
    case 'Objeto postado no centro logístico':
      return 'Postado';
    case 'Em trânsito':
      return 'Em trânsito';
    case 'Saiu para entrega':
      return 'Saiu para entrega';
    case 'Entregue':
      return 'Entregue';
  }
}

export function statusToStepperIndex(status: StatusEnvio): 0 | 1 | 2 | 3 {
  switch (status) {
    case 'Pagamento confirmado':
    case 'Aguardando postagem':
      return 0;
    case 'Objeto postado no centro logístico':
      return 1;
    case 'Em trânsito':
    case 'Saiu para entrega':
      return 2;
    case 'Entregue':
      return 3;
  }
}

export function statusEnvioToEtapa(status: StatusEnvio): EmailEtapa {
  switch (status) {
    case 'Pagamento confirmado':
    case 'Aguardando postagem':
      return 'confirmacao';
    case 'Objeto postado no centro logístico':
      return 'postado_1h';
    case 'Em trânsito':
      return 'em_transito';
    case 'Saiu para entrega':
      return 'atualizacao_5d';
    case 'Entregue':
      return 'entregue';
  }
}

export function computeTrackingView(pedido: PedidoRow, now = Date.now()): ComputedTrackingView {
  const trackingCode =
    pedido.codigo_rastreio || generateSimulatedTrackingCode(pedido.external_order_id);
  const isRealTrackingCode = Boolean(pedido.codigo_rastreio_real);
  const parsedPaidMs = pedido.data_pagamento ? Date.parse(pedido.data_pagamento) : NaN;
  const parsedUpdatedMs = pedido.updated_at ? Date.parse(pedido.updated_at) : now;
  const baseTime = Number.isFinite(parsedPaidMs)
    ? parsedPaidMs
    : Number.isFinite(parsedUpdatedMs)
      ? parsedUpdatedMs
      : now;
  const elapsed = Math.max(0, now - baseTime);

  let autoStatus: StatusEnvio = 'Aguardando postagem';
  if (elapsed >= TRACKING_OFFSETS_MS.posted) autoStatus = 'Objeto postado no centro logístico';
  if (elapsed >= TRACKING_OFFSETS_MS.inTransitInitial) autoStatus = 'Em trânsito';
  if (elapsed >= TRACKING_OFFSETS_MS.outForDelivery) autoStatus = 'Saiu para entrega';
  if (elapsed >= TRACKING_OFFSETS_MS.delivered) autoStatus = 'Entregue';

  const isManualOverride = Boolean(pedido.status_manual);
  const effectiveStatus: StatusEnvio = isManualOverride ? pedido.status_envio : autoStatus;
  const effectiveIdx = STATUS_ENVIO_VALUES.indexOf(effectiveStatus);
  const manualAt = Number.isFinite(parsedUpdatedMs) ? parsedUpdatedMs : now;

  const rawEvents: Array<{
    id: string;
    status: StatusEnvio;
    title: string;
    description: string;
    location: string;
    timestamp: number;
  }> = [
    {
      id: 'pagamento_confirmado',
      status: 'Pagamento confirmado',
      title: 'Pagamento confirmado',
      description: 'Pedido aprovado e registrado com sucesso na Candy Brush.',
      location: 'São Paulo - SP',
      timestamp: baseTime,
    },
    {
      id: 'aguardando_postagem',
      status: 'Aguardando postagem',
      title: 'Aguardando postagem / Em preparação',
      description: 'Sua escova foi separada, conferida e aguarda coleta logística.',
      location: 'Centro de Distribuição Candy Brush · São Paulo - SP',
      timestamp: Math.min(now, baseTime + TRACKING_OFFSETS_MS.preparing),
    },
  ];

  if (effectiveStatus === 'Pagamento confirmado') {
    rawEvents.splice(1);
  }

  if (effectiveIdx >= STATUS_ENVIO_VALUES.indexOf('Objeto postado no centro logístico')) {
    rawEvents.push({
      id: 'postado',
      status: 'Objeto postado no centro logístico',
      title: 'Objeto postado no centro logístico',
      description: `Etiqueta ${trackingCode} gerada e encomenda despachada via ${DEFAULT_CARRIER}.`,
      location: 'Centro Logístico · São Paulo - SP',
      timestamp:
        isManualOverride && elapsed < TRACKING_OFFSETS_MS.posted
          ? manualAt
          : baseTime + TRACKING_OFFSETS_MS.posted,
    });
  }

  if (effectiveIdx >= STATUS_ENVIO_VALUES.indexOf('Em trânsito')) {
    rawEvents.push({
      id: 'em_transito_1',
      status: 'Em trânsito',
      title: 'Pedido a caminho · Em trânsito',
      description: 'Objeto em transferência para a unidade mais próxima do endereço de entrega.',
      location: 'Unidade de Tratamento · São Paulo - SP',
      timestamp:
        isManualOverride && elapsed < TRACKING_OFFSETS_MS.inTransitInitial
          ? manualAt
          : baseTime + TRACKING_OFFSETS_MS.inTransitInitial,
    });

    if (
      elapsed >= TRACKING_OFFSETS_MS.inTransitDay5 ||
      effectiveIdx >= STATUS_ENVIO_VALUES.indexOf('Saiu para entrega')
    ) {
      rawEvents.push({
        id: 'em_transito_5d',
        status: 'Em trânsito',
        title: 'Em trânsito para sua região',
        description: `Encomenda encaminhada em rota de transferência regional via ${DEFAULT_CARRIER}.`,
        location: 'Unidade de Transferência Regional',
        timestamp:
          elapsed >= TRACKING_OFFSETS_MS.inTransitDay5
            ? baseTime + TRACKING_OFFSETS_MS.inTransitDay5
            : manualAt,
      });
    }

    if (
      elapsed >= TRACKING_OFFSETS_MS.inTransitDay10 ||
      effectiveIdx >= STATUS_ENVIO_VALUES.indexOf('Saiu para entrega')
    ) {
      rawEvents.push({
        id: 'em_transito_10d',
        status: 'Em trânsito',
        title: 'Em rota de transferência local',
        description: 'Objeto recebido na unidade distribuidora próxima ao endereço de destino.',
        location: 'Unidade de Distribuição Local',
        timestamp:
          elapsed >= TRACKING_OFFSETS_MS.inTransitDay10
            ? baseTime + TRACKING_OFFSETS_MS.inTransitDay10
            : manualAt,
      });
    }
  }

  if (effectiveIdx >= STATUS_ENVIO_VALUES.indexOf('Saiu para entrega')) {
    rawEvents.push({
      id: 'saiu_para_entrega',
      status: 'Saiu para entrega',
      title: 'Objeto saiu para entrega ao destinatário',
      description: 'Acompanhe: o entregador está a caminho do endereço cadastrado.',
      location: 'Em rota de entrega',
      timestamp:
        isManualOverride && elapsed < TRACKING_OFFSETS_MS.outForDelivery
          ? manualAt
          : baseTime + TRACKING_OFFSETS_MS.outForDelivery,
    });
  }

  if (effectiveIdx >= STATUS_ENVIO_VALUES.indexOf('Entregue')) {
    rawEvents.push({
      id: 'entregue',
      status: 'Entregue',
      title: 'Objeto entregue ao destinatário',
      description: 'Entrega concluída com sucesso. Aproveite sua Candy Brush!',
      location: 'Entregue no endereço cadastrado',
      timestamp:
        isManualOverride && elapsed < TRACKING_OFFSETS_MS.delivered
          ? manualAt
          : baseTime + TRACKING_OFFSETS_MS.delivered,
    });
  }

  const newestFirst: TrackingTimelineEvent[] = [...rawEvents].reverse().map((ev, idx) => ({
    ...ev,
    formattedDateTime: formatDateTimeBrasilia(ev.timestamp),
    isCurrent: idx === 0,
  }));

  return {
    trackingCode,
    isRealTrackingCode,
    carrier: DEFAULT_CARRIER,
    deliveryEstimate: DEFAULT_DELIVERY_ESTIMATE,
    statusEnvio: effectiveStatus,
    badgeLabel: statusToBadgeLabel(effectiveStatus),
    stepperIndex: statusToStepperIndex(effectiveStatus),
    isManualOverride,
    paidAtFormatted: pedido.data_pagamento ? formatDateTimeBrasilia(pedido.data_pagamento) : null,
    events: newestFirst,
  };
}

export function getNextDueEmailEtapa(pedido: PedidoRow, now = Date.now()): EmailEtapa | null {
  if (pedido.status_pagamento !== 'Pago') return null;
  if (!pedido.cliente_email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(pedido.cliente_email)) return null;

  const sentSet = new Set(
    (pedido.email_logs ?? []).filter((l) => l.status === 'enviado').map((l) => l.etapa)
  );
  const paidMs = pedido.data_pagamento ? Date.parse(pedido.data_pagamento) : NaN;
  const elapsed = Number.isFinite(paidMs) ? Math.max(0, now - paidMs) : 0;

  if (!sentSet.has('confirmacao')) return 'confirmacao';
  if (elapsed >= TRACKING_OFFSETS_MS.posted && !sentSet.has('postado_1h')) return 'postado_1h';
  if (elapsed >= TRACKING_OFFSETS_MS.inTransitInitial && !sentSet.has('em_transito')) {
    return 'em_transito';
  }
  if (elapsed >= TRACKING_OFFSETS_MS.inTransitDay5 && !sentSet.has('atualizacao_5d')) {
    return 'atualizacao_5d';
  }
  if (elapsed >= TRACKING_OFFSETS_MS.delivered && !sentSet.has('entregue')) {
    return 'entregue';
  }
  return null;
}

export function maskEmailForPublic(email: string): string {
  const [local, domain] = String(email || '').split('@');
  if (!local || !domain) return '';
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

export function maskNameForPublic(name: string): string {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return 'Cliente Candy Brush';
  if (parts.length === 1) return parts[0]!;
  return `${parts[0]} ${parts[parts.length - 1]![0]?.toUpperCase() ?? ''}.`;
}
