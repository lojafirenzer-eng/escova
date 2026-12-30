import crypto from 'node:crypto';
import { readEnv } from '../crypto.js';
import {
  computeTrackingView,
  generateSimulatedTrackingCode,
  getNextDueEmailEtapa,
  type EmailEtapa,
  type EmailLogRow,
  type PedidoRow,
  type StatusEnvio,
} from './tracking.js';

function getSupabaseConfig(): { url: string; serviceKey: string } | null {
  const url = readEnv('SUPABASE_URL');
  const serviceKey = readEnv('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return { url: parsed.origin, serviceKey };
  } catch {
    return null;
  }
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

async function supabaseFetch<T>(
  path: string,
  options: { method?: string; body?: unknown; prefer?: string } = {}
): Promise<T> {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    throw new Error('SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY não configurados.');
  }

  const res = await fetch(`${cfg.url}/rest/v1/${path}`, {
    method: options.method || 'GET',
    headers: {
      apikey: cfg.serviceKey,
      Authorization: `Bearer ${cfg.serviceKey}`,
      'content-type': 'application/json',
      accept: 'application/json',
      ...(options.prefer ? { Prefer: options.prefer } : {}),
    },
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Supabase (${res.status}): ${text.slice(0, 200)}`);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

// Seamless in-memory store fallback when Supabase env vars are not yet configured
const memoryOrders = new Map<string, PedidoRow>();
const MAX_MEMORY_ORDERS = 500;

function normalizePedidoRow(raw: Record<string, unknown>, logs: EmailLogRow[] = []): PedidoRow {
  return {
    id: String(raw.id ?? ''),
    external_order_id: String(raw.external_order_id ?? ''),
    cliente_nome: String(raw.cliente_nome ?? 'Cliente Candy Brush'),
    cliente_email: String(raw.cliente_email ?? ''),
    cliente_telefone: typeof raw.cliente_telefone === 'string' ? raw.cliente_telefone : null,
    amount: Number(raw.amount ?? 0),
    status_pagamento: raw.status_pagamento === 'Pago' ? 'Pago' : 'Pendente',
    data_pagamento: typeof raw.data_pagamento === 'string' ? raw.data_pagamento : null,
    codigo_rastreio: String(raw.codigo_rastreio ?? ''),
    codigo_rastreio_real: Boolean(raw.codigo_rastreio_real),
    status_envio: (raw.status_envio as StatusEnvio) || 'Aguardando postagem',
    status_manual: Boolean(raw.status_manual),
    updated_at: String(raw.updated_at ?? new Date().toISOString()),
    email_logs: logs,
  };
}

export async function listPedidosWithLogs(): Promise<PedidoRow[]> {
  if (!isSupabaseConfigured()) {
    return [...memoryOrders.values()].sort(
      (a, b) => Date.parse(b.data_pagamento || b.updated_at) - Date.parse(a.data_pagamento || a.updated_at)
    );
  }

  const [rawOrders, rawLogs] = await Promise.all([
    supabaseFetch<Record<string, unknown>[]>('pedidos?select=*&order=updated_at.desc&limit=500'),
    supabaseFetch<Record<string, unknown>[]>('email_logs?select=*&order=enviado_em.desc&limit=2000'),
  ]);

  const logsByPedido = new Map<string, EmailLogRow[]>();
  for (const log of rawLogs || []) {
    const pid = String(log.pedido_id ?? '');
    const list = logsByPedido.get(pid) ?? [];
    list.push({
      id: String(log.id ?? ''),
      pedido_id: pid,
      etapa: log.etapa as EmailEtapa,
      email_destino: String(log.email_destino ?? ''),
      resend_id: typeof log.resend_id === 'string' ? log.resend_id : null,
      status: log.status === 'enviado' ? 'enviado' : 'erro',
      erro_detalhe: typeof log.erro_detalhe === 'string' ? log.erro_detalhe : null,
      enviado_em: String(log.enviado_em ?? ''),
    });
    logsByPedido.set(pid, list);
  }

  return (rawOrders || []).map((row) =>
    normalizePedidoRow(row, logsByPedido.get(String(row.id ?? '')) ?? [])
  );
}

export async function findPedidoByIdentifier(identifier: string): Promise<PedidoRow | null> {
  const clean = identifier.trim();
  if (!clean) return null;
  const upper = clean.toUpperCase();

  const all = await listPedidosWithLogs();
  return (
    all.find(
      (p) =>
        p.id === clean ||
        p.external_order_id.toUpperCase() === upper ||
        p.codigo_rastreio.toUpperCase() === upper
    ) ?? null
  );
}

export async function findPedidosByEmail(email: string): Promise<PedidoRow[]> {
  const target = email.trim().toLowerCase();
  if (!target) return [];
  const all = await listPedidosWithLogs();
  return all.filter((p) => p.cliente_email.trim().toLowerCase() === target);
}

export async function upsertPedidoFromCheckout(input: {
  externalOrderId: string;
  clienteNome: string;
  clienteEmail: string;
  clienteTelefone?: string;
  amount: number;
  statusPagamento: 'Pago' | 'Pendente';
  dataPagamento?: string | null;
}): Promise<PedidoRow> {
  const existing = await findPedidoByIdentifier(input.externalOrderId);
  const nowIso = new Date().toISOString();
  const trackingCode =
    existing?.codigo_rastreio || generateSimulatedTrackingCode(input.externalOrderId);
  const isPaid = input.statusPagamento === 'Pago' || existing?.status_pagamento === 'Pago';
  const paidDate = isPaid
    ? existing?.data_pagamento || input.dataPagamento || nowIso
    : null;

  if (!isSupabaseConfigured()) {
    const id = existing?.id || crypto.randomUUID();
    const record: PedidoRow = {
      id,
      external_order_id: input.externalOrderId,
      cliente_nome: input.clienteNome || existing?.cliente_nome || 'Cliente Candy Brush',
      cliente_email: (input.clienteEmail || existing?.cliente_email || '').toLowerCase(),
      cliente_telefone: input.clienteTelefone ?? existing?.cliente_telefone ?? null,
      amount: Number(input.amount || existing?.amount || 0),
      status_pagamento: isPaid ? 'Pago' : 'Pendente',
      data_pagamento: paidDate,
      codigo_rastreio: trackingCode,
      codigo_rastreio_real: existing?.codigo_rastreio_real ?? false,
      status_envio: existing?.status_envio ?? 'Aguardando postagem',
      status_manual: existing?.status_manual ?? false,
      updated_at: nowIso,
      email_logs: existing?.email_logs ?? [],
    };
    if (memoryOrders.size >= MAX_MEMORY_ORDERS && !memoryOrders.has(id)) {
      const oldest = memoryOrders.keys().next().value;
      if (oldest) memoryOrders.delete(oldest);
    }
    memoryOrders.set(id, record);
    return record;
  }

  const body = {
    external_order_id: input.externalOrderId,
    cliente_nome: input.clienteNome || existing?.cliente_nome || 'Cliente Candy Brush',
    cliente_email: (input.clienteEmail || existing?.cliente_email || '').toLowerCase(),
    cliente_telefone: input.clienteTelefone ?? existing?.cliente_telefone ?? null,
    amount: Number((input.amount || existing?.amount || 0).toFixed(2)),
    status_pagamento: isPaid ? 'Pago' : 'Pendente',
    data_pagamento: paidDate,
    codigo_rastreio: trackingCode,
    codigo_rastreio_real: existing?.codigo_rastreio_real ?? false,
    status_envio: existing?.status_envio ?? 'Aguardando postagem',
    updated_at: nowIso,
  };

  const rows = await supabaseFetch<Record<string, unknown>[]>(
    'pedidos?on_conflict=external_order_id',
    {
      method: 'POST',
      body,
      prefer: 'resolution=merge-duplicates,return=representation',
    }
  );

  return normalizePedidoRow(rows?.[0] ?? body, existing?.email_logs ?? []);
}

export async function updatePedidoTrackingCode(
  orderId: string,
  codigoRastreio: string,
  isReal: boolean
): Promise<PedidoRow | null> {
  const existing = await findPedidoByIdentifier(orderId);
  if (!existing) return null;
  const nowIso = new Date().toISOString();

  if (!isSupabaseConfigured()) {
    const updated: PedidoRow = {
      ...existing,
      codigo_rastreio: codigoRastreio,
      codigo_rastreio_real: isReal,
      status_envio: isReal ? 'Objeto postado no centro logístico' : existing.status_envio,
      status_manual: isReal ? true : existing.status_manual,
      updated_at: nowIso,
    };
    memoryOrders.set(existing.id, updated);
    return updated;
  }

  const params = new URLSearchParams({ id: `eq.${existing.id}` });
  const rows = await supabaseFetch<Record<string, unknown>[]>(`pedidos?${params.toString()}`, {
    method: 'PATCH',
    body: {
      codigo_rastreio: codigoRastreio,
      codigo_rastreio_real: isReal,
      ...(isReal ? { status_envio: 'Objeto postado no centro logístico', status_manual: true } : {}),
      updated_at: nowIso,
    },
    prefer: 'return=representation',
  });

  return normalizePedidoRow(rows?.[0] ?? existing, existing.email_logs);
}

export async function updatePedidoStatusEnvio(
  orderId: string,
  statusEnvio: StatusEnvio | null
): Promise<PedidoRow | null> {
  const existing = await findPedidoByIdentifier(orderId);
  if (!existing) return null;
  const nowIso = new Date().toISOString();
  const nextStatus = statusEnvio ?? existing.status_envio;
  const isManual = statusEnvio !== null;

  if (!isSupabaseConfigured()) {
    const updated: PedidoRow = {
      ...existing,
      status_envio: nextStatus,
      status_manual: isManual,
      updated_at: nowIso,
    };
    memoryOrders.set(existing.id, updated);
    return updated;
  }

  const params = new URLSearchParams({ id: `eq.${existing.id}` });
  const rows = await supabaseFetch<Record<string, unknown>[]>(`pedidos?${params.toString()}`, {
    method: 'PATCH',
    body: {
      status_envio: nextStatus,
      status_manual: isManual,
      updated_at: nowIso,
    },
    prefer: 'return=representation',
  });

  return normalizePedidoRow(rows?.[0] ?? existing, existing.email_logs);
}

export async function syncPedidoAutoStatusEnvio(
  orderId: string,
  statusEnvio: StatusEnvio
): Promise<PedidoRow | null> {
  const existing = await findPedidoByIdentifier(orderId);
  if (!existing || existing.status_manual) return existing;
  const nowIso = new Date().toISOString();

  if (!isSupabaseConfigured()) {
    const updated: PedidoRow = { ...existing, status_envio: statusEnvio, updated_at: nowIso };
    memoryOrders.set(existing.id, updated);
    return updated;
  }

  const params = new URLSearchParams({ id: `eq.${existing.id}` });
  const rows = await supabaseFetch<Record<string, unknown>[]>(`pedidos?${params.toString()}`, {
    method: 'PATCH',
    body: { status_envio: statusEnvio, updated_at: nowIso },
    prefer: 'return=representation',
  });
  return normalizePedidoRow(rows?.[0] ?? existing, existing.email_logs);
}

export async function insertEmailLog(entry: {
  pedido_id: string;
  etapa: EmailEtapa;
  email_destino: string;
  resend_id: string | null;
  status: 'enviado' | 'erro';
  erro_detalhe: string | null;
  enviado_em?: string;
}): Promise<EmailLogRow> {
  const row: EmailLogRow = {
    id: crypto.randomUUID(),
    pedido_id: entry.pedido_id,
    etapa: entry.etapa,
    email_destino: entry.email_destino.toLowerCase(),
    resend_id: entry.resend_id,
    status: entry.status,
    erro_detalhe: entry.erro_detalhe,
    enviado_em: entry.enviado_em || new Date().toISOString(),
  };

  if (!isSupabaseConfigured()) {
    const existing = memoryOrders.get(entry.pedido_id);
    if (existing) {
      memoryOrders.set(existing.id, {
        ...existing,
        email_logs: [row, ...existing.email_logs],
      });
    }
    return row;
  }

  const inserted = await supabaseFetch<Record<string, unknown>[]>('email_logs', {
    method: 'POST',
    body: {
      pedido_id: row.pedido_id,
      etapa: row.etapa,
      email_destino: row.email_destino,
      resend_id: row.resend_id,
      status: row.status,
      erro_detalhe: row.erro_detalhe,
      enviado_em: row.enviado_em,
    },
    prefer: 'return=representation',
  });

  const saved = inserted?.[0];
  return {
    ...row,
    id: saved?.id ? String(saved.id) : row.id,
  };
}

export interface AdminOrdersSummary {
  totalOrders: number;
  paidOrders: number;
  awaitingPost: number;
  inTransit: number;
  delivered: number;
  emailErrors: number;
  withoutEmailSent: number;
  pendingDueEmails: number;
}

export function computeAdminOrdersSummary(pedidos: PedidoRow[], now = Date.now()): AdminOrdersSummary {
  let paidOrders = 0;
  let awaitingPost = 0;
  let inTransit = 0;
  let delivered = 0;
  let emailErrors = 0;
  let withoutEmailSent = 0;
  let pendingDueEmails = 0;

  for (const pedido of pedidos) {
    const logs = pedido.email_logs ?? [];
    const hasSentAny = logs.some((l) => l.status === 'enviado');
    const hasError = logs.some((l) => l.status === 'erro');
    if (hasError) emailErrors += 1;

    if (pedido.status_pagamento === 'Pago') {
      paidOrders += 1;
      if (!hasSentAny) withoutEmailSent += 1;
      if (getNextDueEmailEtapa(pedido, now) !== null) pendingDueEmails += 1;
      const view = computeTrackingView(pedido, now);
      if (
        view.statusEnvio === 'Pagamento confirmado' ||
        view.statusEnvio === 'Aguardando postagem'
      ) {
        awaitingPost += 1;
      } else if (
        view.statusEnvio === 'Objeto postado no centro logístico' ||
        view.statusEnvio === 'Em trânsito' ||
        view.statusEnvio === 'Saiu para entrega'
      ) {
        inTransit += 1;
      } else if (view.statusEnvio === 'Entregue') {
        delivered += 1;
      }
    }
  }

  return {
    totalOrders: pedidos.length,
    paidOrders,
    awaitingPost,
    inTransit,
    delivered,
    emailErrors,
    withoutEmailSent,
    pendingDueEmails,
  };
}

export function serializeAdminOrder(pedido: PedidoRow, now = Date.now()) {
  const tracking = computeTrackingView(pedido, now);
  const logs = pedido.email_logs ?? [];
  return {
    ...pedido,
    tracking,
    hasSentAny: logs.some((l) => l.status === 'enviado'),
    hasEmailError: logs.some((l) => l.status === 'erro'),
    latestEmailError: [...logs].reverse().find((l) => l.status === 'erro')?.erro_detalhe ?? null,
    nextDueEtapa: getNextDueEmailEtapa(pedido, now),
  };
}
