import { readEnv } from '../crypto.js';
import {
  insertEmailLog,
  listPedidosWithLogs,
  syncPedidoAutoStatusEnvio,
} from './store.js';
import {
  DEFAULT_CARRIER,
  DEFAULT_DELIVERY_ESTIMATE,
  EMAIL_ETAPA_LABELS,
  computeTrackingView,
  formatDateTimeBrasilia,
  getNextDueEmailEtapa,
  type EmailEtapa,
  type PedidoRow,
} from './tracking.js';

const SUPPORT_EMAIL = 'candybrush@centralclientebrasil.com';
const VALID_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const esc = (s: string) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c
  );

const brl = (v: number) =>
  Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

function getSiteOrigin(): string {
  const envUrl = readEnv('APP_URL');
  if (envUrl && /^https?:\/\//i.test(envUrl)) return envUrl.replace(/\/+$/, '');
  return 'https://candybrushbrasil.shop';
}

function getFromEmail(): string {
  return readEnv('EMAIL_FROM') || 'Candy Brush <vendas@candybrushbrasil.shop>';
}

function renderEmailShell(opts: {
  greeting: string;
  leadHtml: string;
  boxLabel: string;
  boxCode: string;
  boxSubtext?: string;
  ctaLabel: string;
  ctaUrl: string;
  footnote: string;
}): string {
  const siteUrl = getSiteOrigin();
  return `<!doctype html>
<html lang="pt-BR">
<body style="margin:0;padding:24px 12px;background:#fcf8fa;font-family:Arial,Helvetica,sans-serif;color:#1c1418">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;border:1px solid #f0dbe5;overflow:hidden">
    <div style="padding:20px 28px;text-align:center;background:#963F68;color:#ffffff">
      <a href="${esc(siteUrl)}" style="text-decoration:none;color:#ffffff;font-size:20px;font-weight:700;letter-spacing:-0.01em">Candy Brush</a>
    </div>
    <div style="padding:28px">
      <h1 style="margin:0 0 12px;font-size:22px;color:#963F68">${opts.greeting}</h1>
      <div style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#3b2d34">${opts.leadHtml}</div>
      <div style="margin:0 0 22px;padding:18px;border:2px dashed #963F68;border-radius:12px;background:#fcf8fa;text-align:center">
        <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#6e5a64;margin-bottom:6px">${esc(opts.boxLabel)}</div>
        <div style="font-size:24px;font-weight:800;letter-spacing:0.06em;color:#963F68;font-family:'Courier New',monospace">${esc(opts.boxCode)}</div>
        ${opts.boxSubtext ? `<div style="margin-top:6px;font-size:12px;color:#6e5a64">${opts.boxSubtext}</div>` : ''}
      </div>
      <div style="text-align:center;margin:0 0 20px">
        <a href="${esc(opts.ctaUrl)}" style="display:inline-block;background:#963F68;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:13px 28px;border-radius:9999px">${esc(opts.ctaLabel)}</a>
      </div>
      <p style="margin:18px 0 0;font-size:12px;line-height:1.55;color:#6e5a64">${esc(opts.footnote)}</p>
    </div>
    <div style="padding:16px 28px;background:#fcf8fa;border-top:1px solid #f0dbe5;text-align:center;font-size:12px;color:#6e5a64">
      Dúvidas? Escreva para <a href="mailto:${esc(SUPPORT_EMAIL)}" style="color:#963F68;font-weight:700;text-decoration:none">${esc(SUPPORT_EMAIL)}</a>.
    </div>
  </div>
</body>
</html>`;
}

export function buildPedidoStageEmail(pedido: PedidoRow, etapa: EmailEtapa) {
  const siteUrl = getSiteOrigin();
  const first = esc((pedido.cliente_nome || '').trim().split(/\s+/)[0] || '');
  const trackingUrl = `${siteUrl}/?rastreio=${encodeURIComponent(pedido.codigo_rastreio)}`;

  const subjects: Record<EmailEtapa, string> = {
    confirmacao: `Pedido ${pedido.external_order_id} confirmado · Candy Brush`,
    postado_1h: `Pedido ${pedido.external_order_id} postado · Código de rastreio Candy Brush`,
    em_transito: `Seu pedido Candy Brush está em trânsito`,
    atualizacao_5d: `Atualização da sua entrega · Pedido ${pedido.external_order_id}`,
    entregue: `Pedido ${pedido.external_order_id} entregue · Candy Brush`,
  };

  const leads: Record<EmailEtapa, string> = {
    confirmacao: `Seu pagamento de <strong>${brl(pedido.amount)}</strong> foi confirmado com sucesso e já estamos preparando a sua Candy Brush.`,
    postado_1h: `Sua encomenda foi postada via <strong>${DEFAULT_CARRIER}</strong>. Use o código abaixo para acompanhar cada etapa até a chegada.`,
    em_transito: `Seu pedido está em transferência para a unidade mais próxima do seu endereço. Previsão: ${DEFAULT_DELIVERY_ESTIMATE}.`,
    atualizacao_5d: `Sua entrega continua avançando dentro do prazo previsto. Você pode consultar as movimentações atualizadas abaixo.`,
    entregue: `Seu pedido foi entregue com sucesso! Esperamos que você aproveite a sua Candy Brush no dia a dia.`,
  };

  const boxLabel = etapa === 'confirmacao' ? 'REFERÊNCIA DO PEDIDO' : 'CÓDIGO DE RASTREIO';
  const boxCode = etapa === 'confirmacao' ? pedido.external_order_id : pedido.codigo_rastreio;
  const html = renderEmailShell({
    greeting: first ? `Olá, ${first}!` : 'Olá!',
    leadHtml: leads[etapa],
    boxLabel,
    boxCode,
    boxSubtext: `Etapa atual: <strong>${esc(EMAIL_ETAPA_LABELS[etapa])}</strong>`,
    ctaLabel: 'Acompanhar pedido',
    ctaUrl: trackingUrl,
    footnote: `Enviado via ${DEFAULT_CARRIER}. Acompanhamento disponível diretamente na loja oficial Candy Brush.`,
  });

  const text = `${subjects[etapa]}\n\nPedido: ${pedido.external_order_id}\nRastreio: ${pedido.codigo_rastreio}\nValor: ${brl(pedido.amount)}\nAcompanhar: ${trackingUrl}\n\nDúvidas: ${SUPPORT_EMAIL}`;

  return { subject: subjects[etapa], html, text };
}

export async function sendResendEmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
  idempotencyKey?: string;
}): Promise<{ ok: boolean; resendId: string | null; statusCode: number; errorMessage: string | null }> {
  const key = readEnv('RESEND_API_KEY');
  if (!key) {
    return {
      ok: false,
      resendId: null,
      statusCode: 0,
      errorMessage: 'RESEND_API_KEY não configurada nas variáveis de ambiente.',
    };
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'content-type': 'application/json',
        ...(params.idempotencyKey ? { 'Idempotency-Key': params.idempotencyKey } : {}),
      },
      body: JSON.stringify({
        from: getFromEmail(),
        to: [params.to],
        subject: params.subject,
        html: params.html,
        text: params.text,
      }),
    });

    const rawText = await res.text().catch(() => '');
    let parsed: Record<string, unknown> = {};
    try {
      parsed = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : {};
    } catch {
      parsed = {};
    }

    if (res.ok) {
      return {
        ok: true,
        resendId: typeof parsed.id === 'string' ? parsed.id : null,
        statusCode: res.status,
        errorMessage: null,
      };
    }

    const msg =
      typeof parsed.message === 'string'
        ? parsed.message
        : typeof parsed.error === 'string'
          ? parsed.error
          : rawText.slice(0, 180) || `HTTP ${res.status}`;
    return {
      ok: false,
      resendId: null,
      statusCode: res.status,
      errorMessage: `Resend (${res.status}): ${msg}`,
    };
  } catch (err) {
    return {
      ok: false,
      resendId: null,
      statusCode: 0,
      errorMessage: err instanceof Error ? err.message : 'Erro de rede ao enviar e-mail.',
    };
  }
}

export interface SendPedidoEmailOutcome {
  ok: boolean;
  pedidoId: string;
  externalOrderId: string;
  etapa: EmailEtapa;
  resendId: string | null;
  errorMessage: string | null;
}

export async function sendPedidoEtapaEmail(
  pedido: PedidoRow,
  etapa: EmailEtapa,
  opts?: { trigger?: 'auto' | 'manual' | 'cron' | 'batch' }
): Promise<SendPedidoEmailOutcome> {
  if (!VALID_EMAIL_RE.test(pedido.cliente_email || '')) {
    return {
      ok: false,
      pedidoId: pedido.id,
      externalOrderId: pedido.external_order_id,
      etapa,
      resendId: null,
      errorMessage: 'Pedido sem e-mail válido.',
    };
  }

  const content = buildPedidoStageEmail(pedido, etapa);
  const result = await sendResendEmail({
    to: pedido.cliente_email,
    subject: content.subject,
    html: content.html,
    text: content.text,
    idempotencyKey:
      opts?.trigger === 'manual' ? undefined : `cb-${pedido.external_order_id}-${etapa}`,
  });

  await insertEmailLog({
    pedido_id: pedido.id,
    etapa,
    email_destino: pedido.cliente_email,
    resend_id: result.resendId,
    status: result.ok ? 'enviado' : 'erro',
    erro_detalhe: result.errorMessage,
  });

  return {
    ok: result.ok,
    pedidoId: pedido.id,
    externalOrderId: pedido.external_order_id,
    etapa,
    resendId: result.resendId,
    errorMessage: result.errorMessage,
  };
}

export async function revisarPostagens(now = Date.now(), trigger: 'cron' | 'batch' = 'batch') {
  const pedidos = await listPedidosWithLogs();
  const paidOrders = pedidos.filter((p) => p.status_pagamento === 'Pago');
  const results: SendPedidoEmailOutcome[] = [];
  let statusUpdatedCount = 0;
  let dueEmails = 0;
  let sentCount = 0;
  let errorCount = 0;
  let upToDateCount = 0;

  for (const pedido of paidOrders) {
    let working = pedido;
    const view = computeTrackingView(working, now);
    let statusChanged = false;

    if (!working.status_manual && working.status_envio !== view.statusEnvio) {
      const updated = await syncPedidoAutoStatusEnvio(working.id, view.statusEnvio);
      statusUpdatedCount += 1;
      statusChanged = true;
      working = updated ?? { ...working, status_envio: view.statusEnvio };
    }

    const dueEtapa = getNextDueEmailEtapa(working, now);
    if (!dueEtapa) {
      if (!statusChanged) upToDateCount += 1;
      continue;
    }

    dueEmails += 1;
    const outcome = await sendPedidoEtapaEmail(working, dueEtapa, { trigger });
    results.push(outcome);
    if (outcome.ok) sentCount += 1;
    else errorCount += 1;
  }

  return {
    checkedAtBrasilia: formatDateTimeBrasilia(now),
    checkedOrders: paidOrders.length,
    statusUpdatedCount,
    dueEmails,
    sentCount,
    errorCount,
    upToDateCount,
    results,
  };
}

export async function syncEmailsFromResend() {
  const key = readEnv('RESEND_API_KEY');
  if (!key) {
    return {
      ok: false,
      totalResendChecked: 0,
      insertedLogs: 0,
      errorMessage: 'RESEND_API_KEY não configurada nas variáveis de ambiente.',
    };
  }

  try {
    const res = await fetch('https://api.resend.com/emails?limit=100', {
      headers: { Authorization: `Bearer ${key}`, accept: 'application/json' },
    });
    const json = (await res.json().catch(() => ({}))) as { data?: Array<Record<string, unknown>> };
    if (!res.ok) {
      return {
        ok: false,
        totalResendChecked: 0,
        insertedLogs: 0,
        errorMessage: `Resend (${res.status})`,
      };
    }

    const emails = Array.isArray(json.data) ? json.data : [];
    const pedidos = await listPedidosWithLogs();
    const existingResendIds = new Set<string>();
    for (const p of pedidos) {
      for (const l of p.email_logs) {
        if (l.resend_id) existingResendIds.add(l.resend_id);
      }
    }

    let insertedLogs = 0;
    for (const mail of emails) {
      const id = String(mail.id ?? '');
      if (!id || existingResendIds.has(id)) continue;
      const subject = String(mail.subject ?? '');
      const toList = Array.isArray(mail.to) ? mail.to.map(String) : [];
      const matched = pedidos.find(
        (p) =>
          subject.toUpperCase().includes(p.external_order_id.toUpperCase()) ||
          toList.some((addr) => addr.toLowerCase() === p.cliente_email.toLowerCase())
      );
      if (!matched) continue;
      const etapa: EmailEtapa = /entregue/i.test(subject)
        ? 'entregue'
        : /atualiza|entrega/i.test(subject)
          ? 'atualizacao_5d'
          : /tr[âa]nsito/i.test(subject)
            ? 'em_transito'
            : /postado|rastreio/i.test(subject)
              ? 'postado_1h'
              : 'confirmacao';
      await insertEmailLog({
        pedido_id: matched.id,
        etapa,
        email_destino: matched.cliente_email,
        resend_id: id,
        status: 'enviado',
        erro_detalhe: null,
        enviado_em: typeof mail.created_at === 'string' ? mail.created_at : undefined,
      });
      existingResendIds.add(id);
      insertedLogs += 1;
    }

    return { ok: true, totalResendChecked: emails.length, insertedLogs, errorMessage: null };
  } catch (err) {
    return {
      ok: false,
      totalResendChecked: 0,
      insertedLogs: 0,
      errorMessage: err instanceof Error ? err.message : 'Erro ao consultar Resend.',
    };
  }
}
