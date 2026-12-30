import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import {
  claimInitialAdminPassword,
  getAdminAuthMode,
  revokeAdminToken,
  verifyAdminAuthHeader,
  verifyAdminPassword,
} from './server/adminAuth.js';
import { randomHex, readEnv, timingSafeEqualStrings } from './server/crypto.js';
import {
  claimDeliveryId,
  claimPaidSideEffects,
  createLiberPayPixCharge,
  fetchLiberPayStatus,
  getTrackedTransaction,
  mapLiberPayWebhookEventToStatus,
  registerGatewayTransaction,
  verifyLiberPayWebhookSignature,
  type NormalizedPixStatus,
} from './server/liberpay.js';
import {
  revisarPostagens,
  sendPedidoEtapaEmail,
  syncEmailsFromResend,
} from './server/orders/email.js';
import {
  computeAdminOrdersSummary,
  findPedidoByIdentifier,
  findPedidosByEmail,
  isSupabaseConfigured,
  listPedidosWithLogs,
  serializeAdminOrder,
  updatePedidoStatusEnvio,
  updatePedidoTrackingCode,
  upsertPedidoFromCheckout,
} from './server/orders/store.js';
import {
  EMAIL_ETAPA_VALUES,
  computeTrackingView,
  maskEmailForPublic,
  maskNameForPublic,
  normalizeTrackingCodeInput,
  statusEnvioToEtapa,
  type EmailEtapa,
  type PedidoRow,
} from './server/orders/tracking.js';
import { getPaymentGatewayConfig, getPaymentGatewaysStatus } from './server/paymentConfig.js';
import {
  generateCatalogCsvFeed,
  generateCatalogJsonFeed,
  generateMerchantXmlFeed,
  getFeedBaseUrl,
} from './server/feed.js';
import {
  createVtxPagPixCharge,
  fetchVtxPagStatus,
  mapVtxPagWebhookEventToStatus,
  verifyVtxPagSignature,
} from './server/vtxpag.js';

type RawBodyRequest = Request & { rawBody?: string };

// Server-authoritative Candy Brush catalog prices (never trust client-sent totals)
const CATALOG_KITS: Record<string, { nome: string; quantidade: number; preco: number }> = {
  'kit-1': { nome: '1 × Escova com borrifador', quantidade: 1, preco: 89.9 },
  'kit-2-rosa': { nome: 'Kit com 2 escovas rosas', quantidade: 2, preco: 129.9 },
  'kit-3': { nome: '3 × Escova com borrifador', quantidade: 3, preco: 169.9 },
};

const CATALOG_SHIPPING: Record<string, { title: string; price: number }> = {
  pac: { title: 'PAC - Correios', price: 0 },
  sedex: { title: 'Sedex - Correios', price: 14.91 },
  full: { title: 'Envio FULL', price: 20.41 },
};

const CreatePaymentBody = z.object({
  orderCode: z
    .string()
    .trim()
    .regex(/^CB-[A-Z0-9-]{4,32}$/i)
    .optional(),
  kitKey: z.enum(['kit-1', 'kit-2-rosa', 'kit-3']),
  shippingId: z.enum(['pac', 'sedex', 'full']).default('pac'),
  paymentMethod: z.enum(['pix', 'cartao']).default('pix'),
  customer: z.object({
    nome: z.string().trim().min(3).max(120),
    email: z.string().trim().email().max(160),
    cpf: z.string().trim().min(11).max(20),
    telefone: z.string().trim().min(10).max(25),
  }),
  tracking: z.record(z.string(), z.string().max(200)).optional(),
});

const AdminAuthBody = z.discriminatedUnion('action', [
  z.object({ action: z.literal('setup'), password: z.string().min(8).max(128) }),
  z.object({ action: z.literal('login'), password: z.string().min(1).max(128) }),
  z.object({ action: z.literal('logout') }),
]);

const StatusEnvioSchema = z.enum([
  'Pagamento confirmado',
  'Aguardando postagem',
  'Objeto postado no centro logístico',
  'Em trânsito',
  'Saiu para entrega',
  'Entregue',
]);

const EmailEtapaSchema = z.enum([
  'confirmacao',
  'postado_1h',
  'em_transito',
  'atualizacao_5d',
  'entregue',
]);

const AdminPatchBody = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('tracking_code'),
    orderId: z.string().trim().min(2).max(100),
    codigoRastreioReal: z.string().trim().max(40).nullable(),
  }),
  z.object({
    action: z.literal('status'),
    orderId: z.string().trim().min(2).max(100),
    statusEnvio: StatusEnvioSchema.nullable(),
  }),
]);

const AdminPostarBody = z.object({
  orderId: z.string().trim().min(2).max(100),
  codigoRastreioReal: z.string().trim().min(6).max(40),
});

const AdminSendEmailBody = z.union([
  z.object({ batch: z.literal(true) }),
  z.object({
    batch: z.literal(false).optional(),
    orderId: z.string().trim().min(2).max(100),
    etapa: z.union([EmailEtapaSchema, z.literal('atual')]),
  }),
]);

function generateOrderCode(): string {
  const num = 1000 + Math.floor(Math.random() * 9000);
  return `CB-2026-${num}`;
}

function serializePublicOrder(pedido: PedidoRow, now = Date.now()) {
  const tracking = computeTrackingView(pedido, now);
  return {
    orderCode: pedido.external_order_id,
    trackingCode: tracking.trackingCode,
    isRealTrackingCode: tracking.isRealTrackingCode,
    carrier: tracking.carrier,
    deliveryEstimate: tracking.deliveryEstimate,
    paymentStatus: pedido.status_pagamento,
    statusEnvio: tracking.statusEnvio,
    badgeLabel: tracking.badgeLabel,
    stepperIndex: tracking.stepperIndex,
    amount: pedido.amount,
    maskedName: maskNameForPublic(pedido.cliente_nome),
    maskedEmail: maskEmailForPublic(pedido.cliente_email),
    paidAtFormatted: tracking.paidAtFormatted,
    events: tracking.events,
  };
}

async function syncPaidOrderAndNotify(params: {
  orderCode: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  amount: number;
  txId: string;
}) {
  const pedido = await upsertPedidoFromCheckout({
    externalOrderId: params.orderCode,
    clienteNome: params.customerName,
    clienteEmail: params.customerEmail,
    clienteTelefone: params.customerPhone,
    amount: params.amount,
    statusPagamento: 'Pago',
    dataPagamento: new Date().toISOString(),
  });

  if (claimPaidSideEffects(params.txId) && readEnv('RESEND_API_KEY')) {
    await sendPedidoEtapaEmail(pedido, 'confirmacao', { trigger: 'auto' }).catch(() => {});
  }

  return pedido;
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!verifyAdminAuthHeader(req.headers.authorization)) {
    res.status(401).json({ error: 'Não autorizado.' });
    return;
  }
  next();
}

function getShopOrigin(req: Request): string {
  const envUrl = readEnv('APP_URL');
  if (envUrl && /^https?:\/\//i.test(envUrl)) return envUrl.replace(/\/+$/, '');
  const proto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol || 'https';
  const host = (req.headers['x-forwarded-host'] as string)?.split(',')[0]?.trim() || req.headers.host || 'candybrushbrasil.shop';
  return `${proto}://${host}`;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Capture rawBody for HMAC webhook signature verification
  app.use(
    express.json({
      limit: '1mb',
      verify: (req: RawBodyRequest, _res, buf) => {
        req.rawBody = buf.toString('utf8');
      },
    })
  );

  // Basic health check
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      supabaseConfigured: isSupabaseConfigured(),
      resendConfigured: Boolean(readEnv('RESEND_API_KEY')),
      gateway: getPaymentGatewaysStatus().activeProvider,
      feedBaseUrl: getFeedBaseUrl(),
    });
  });

  // -------------------------------------------------------------------------
  // SCHEDULED PRODUCT CATALOG FEED ROUTES (Google Merchant / Meta / TikTok)
  // -------------------------------------------------------------------------
  const sendXmlFeed = (_req: Request, res: Response) => {
    const xml = generateMerchantXmlFeed(getFeedBaseUrl());
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.send(xml);
  };
  app.get('/feed.xml', sendXmlFeed);
  app.get('/api/feed.xml', sendXmlFeed);
  app.get('/catalog.xml', sendXmlFeed);
  app.get('/google-merchant.xml', sendXmlFeed);

  const sendCsvFeed = (_req: Request, res: Response) => {
    const csv = generateCatalogCsvFeed(getFeedBaseUrl());
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'inline; filename="candy-brush-feed.csv"');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.send(csv);
  };
  app.get('/feed.csv', sendCsvFeed);
  app.get('/api/feed.csv', sendCsvFeed);

  const sendJsonFeed = (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json(generateCatalogJsonFeed(getFeedBaseUrl()));
  };
  app.get('/feed.json', sendJsonFeed);
  app.get('/api/feed.json', sendJsonFeed);

  // -------------------------------------------------------------------------
  // PUBLIC PAYMENT GATEWAY ROUTES (LiberPay primary, VtxPag fallback)
  // -------------------------------------------------------------------------
  app.get('/api/public/payment', (_req, res) => {
    res.setHeader('cache-control', 'no-store');
    res.json(getPaymentGatewaysStatus());
  });

  app.post('/api/public/payment', async (req, res) => {
    res.setHeader('cache-control', 'no-store');
    const parsed = CreatePaymentBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Dados do pedido inválidos. Confira nome, e-mail, CPF e WhatsApp.' });
      return;
    }

    const { kitKey, shippingId, paymentMethod, customer, tracking } = parsed.data;
    const kit = CATALOG_KITS[kitKey]!;
    const shipping = CATALOG_SHIPPING[shippingId]!;
    const pixDiscount = paymentMethod === 'pix' ? Number((kit.preco * 0.05).toFixed(2)) : 0;
    const totalAmount = Number(Math.max(0, kit.preco + shipping.price - pixDiscount).toFixed(2));
    const orderCode = parsed.data.orderCode || generateOrderCode();
    const items = [{ name: kit.nome, quantity: 1, price: kit.preco }];

    const gateway = getPaymentGatewayConfig();

    // If no gateway credentials are configured, store order in demo mode cleanly
    if (!gateway || paymentMethod !== 'pix') {
      const demoTxId = `demo_${randomHex(8)}`;
      const isInstantDemoConfirm = paymentMethod === 'cartao';
      const pedido = await upsertPedidoFromCheckout({
        externalOrderId: orderCode,
        clienteNome: customer.nome,
        clienteEmail: customer.email,
        clienteTelefone: customer.telefone,
        amount: totalAmount,
        statusPagamento: isInstantDemoConfirm ? 'Pago' : 'Pendente',
        dataPagamento: isInstantDemoConfirm ? new Date().toISOString() : null,
      });

      registerGatewayTransaction(demoTxId, {
        status: isInstantDemoConfirm ? 'PAID' : 'PENDING',
        provider: 'demo',
        orderCode: pedido.external_order_id,
        email: customer.email,
        name: customer.nome,
        phone: customer.telefone,
        amount: totalAmount,
        items,
        createdAt: Date.now(),
      });

      if (isInstantDemoConfirm && readEnv('RESEND_API_KEY')) {
        await sendPedidoEtapaEmail(pedido, 'confirmacao', { trigger: 'auto' }).catch(() => {});
      }

      res.json({
        ok: true,
        demoMode: true,
        provider: 'demo',
        orderCode: pedido.external_order_id,
        trackingCode: pedido.codigo_rastreio,
        transactionId: demoTxId,
        amount: totalAmount,
        status: isInstantDemoConfirm ? 'PAID' : 'PENDING',
        pixCode: null,
        expiresAt: null,
      });
      return;
    }

    try {
      const chargeInput = {
        orderCode,
        amountBrl: totalAmount,
        customer: {
          name: customer.nome,
          email: customer.email,
          phone: customer.telefone,
          document: customer.cpf,
        },
        items,
        shopOrigin: getShopOrigin(req),
        tracking,
      };

      const tx =
        gateway.provider === 'liberpay'
          ? await createLiberPayPixCharge(gateway, chargeInput)
          : await createVtxPagPixCharge(gateway, chargeInput);

      const pedido = await upsertPedidoFromCheckout({
        externalOrderId: orderCode,
        clienteNome: customer.nome,
        clienteEmail: customer.email,
        clienteTelefone: customer.telefone,
        amount: totalAmount,
        statusPagamento: tx.status === 'PAID' ? 'Pago' : 'Pendente',
        dataPagamento: tx.status === 'PAID' ? new Date().toISOString() : null,
      });

      registerGatewayTransaction(tx.transactionId, {
        status: tx.status,
        provider: gateway.provider,
        orderCode: pedido.external_order_id,
        email: customer.email,
        name: customer.nome,
        phone: customer.telefone,
        amount: totalAmount,
        items,
        pixCode: tx.pixCode,
        createdAt: Date.now(),
      });

      res.json({
        ok: true,
        demoMode: false,
        provider: gateway.provider,
        orderCode: pedido.external_order_id,
        trackingCode: pedido.codigo_rastreio,
        transactionId: tx.transactionId,
        amount: totalAmount,
        status: tx.status,
        pixCode: tx.pixCode,
        expiresAt: tx.expiresAt,
      });
    } catch (err) {
      res.status(502).json({
        error:
          err instanceof Error
            ? err.message
            : 'Não foi possível gerar o Pix na gateway de pagamento.',
      });
    }
  });

  app.get('/api/public/payment-status', async (req, res) => {
    res.setHeader('cache-control', 'no-store');
    const id = typeof req.query.id === 'string' ? req.query.id.trim() : '';
    if (!/^[A-Za-z0-9_-]{4,120}$/.test(id)) {
      res.status(400).json({ error: 'Identificador inválido.' });
      return;
    }

    const tracked = getTrackedTransaction(id);
    if (tracked?.provider === 'demo') {
      res.json({ status: tracked.status, provider: 'demo', orderCode: tracked.orderCode });
      return;
    }

    if (tracked && tracked.status !== 'PENDING') {
      res.json({ status: tracked.status, provider: tracked.provider, orderCode: tracked.orderCode });
      return;
    }

    const gateway = getPaymentGatewayConfig();
    if (!gateway) {
      res.json({ status: tracked?.status ?? 'PENDING', provider: 'demo' });
      return;
    }

    const result =
      gateway.provider === 'liberpay'
        ? await fetchLiberPayStatus(gateway, id)
        : await fetchVtxPagStatus(gateway, id);

    if (!result.ok) {
      res.json({ status: tracked?.status ?? 'PENDING', provider: gateway.provider });
      return;
    }

    if (tracked) {
      registerGatewayTransaction(id, { ...tracked, status: result.status });
    }

    if (result.status === 'PAID' && tracked) {
      await syncPaidOrderAndNotify({
        orderCode: tracked.orderCode,
        customerName: tracked.name,
        customerEmail: tracked.email,
        customerPhone: tracked.phone,
        amount: tracked.amount,
        txId: id,
      });
    }

    res.json({
      status: result.status,
      provider: gateway.provider,
      orderCode: tracked?.orderCode ?? null,
    });
  });

  // LiberPay Webhook
  app.post('/api/public/liberpay-webhook', async (req: RawBodyRequest, res) => {
    const rawBody = req.rawBody ?? '';
    const webhookSecret = readEnv('LIBERPAY_WEBHOOK_SECRET') || '';
    const sigHeader =
      (req.headers['x-liberpay-signature'] as string) ||
      (req.headers['x-signature'] as string) ||
      (req.headers['x-hub-signature-256'] as string) ||
      null;
    const tsHeader =
      (req.headers['x-liberpay-timestamp'] as string) ||
      (req.headers['x-timestamp'] as string) ||
      null;

    if (webhookSecret && !verifyLiberPayWebhookSignature(sigHeader, tsHeader, rawBody, webhookSecret)) {
      res.status(401).send('invalid signature');
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const payload =
      (body.data as Record<string, unknown>) ||
      (body.transaction as Record<string, unknown>) ||
      (body.qrCodeResponse as Record<string, unknown>) ||
      body;
    const eventType = String(req.headers['x-liberpay-event'] || body.event || body.type || '').slice(0, 80);
    const mapped = mapLiberPayWebhookEventToStatus(eventType, payload?.status ?? payload?.transactionStatus);
    const txId = String(
      payload?.transactionId || payload?.transaction_id || payload?.id || body.transactionId || body.id || ''
    ).trim();

    if (!mapped || !/^[A-Za-z0-9_-]{4,120}$/.test(txId)) {
      res.status(webhookSecret ? 200 : 400).send('ok');
      return;
    }

    const gateway = getPaymentGatewayConfig();
    let authoritativeStatus: NormalizedPixStatus = mapped;

    // Fail-closed: always verify directly with LiberPay if webhook secret isn't set or status is PAID
    if (!webhookSecret) {
      if (!gateway || gateway.provider !== 'liberpay') {
        res.status(401).send('unverified webhook');
        return;
      }
      const check = await fetchLiberPayStatus(gateway, txId);
      if (!check.ok || check.status !== mapped) {
        res.status(401).send('unverified webhook');
        return;
      }
      authoritativeStatus = check.status;
    } else if (mapped === 'PAID' && gateway?.provider === 'liberpay') {
      const check = await fetchLiberPayStatus(gateway, txId);
      if (check.ok && check.status !== 'PAID') {
        res.status(200).send('ok');
        return;
      }
    }

    const deliveryId = String(req.headers['x-liberpay-delivery-id'] || req.headers['x-delivery-id'] || '');
    if (!claimDeliveryId(deliveryId || null)) {
      res.status(200).send('ok');
      return;
    }

    const tracked = getTrackedTransaction(txId);
    const payer = (payload?.payer as Record<string, unknown>) || (payload?.customer as Record<string, unknown>);
    const orderCode = tracked?.orderCode || String(payload?.external_id || txId).slice(0, 40);
    const email = tracked?.email || String(payer?.email || '');
    const name = tracked?.name || String(payer?.name || 'Cliente Candy Brush');
    const phone = tracked?.phone || String(payer?.phone || '');
    const amount = tracked?.amount ?? Number(payload?.amount || 0);

    registerGatewayTransaction(txId, {
      status: authoritativeStatus,
      provider: 'liberpay',
      orderCode,
      email,
      name,
      phone,
      amount,
      items: tracked?.items ?? [],
      createdAt: tracked?.createdAt ?? Date.now(),
    });

    if (authoritativeStatus === 'PAID') {
      await syncPaidOrderAndNotify({
        orderCode,
        customerName: name,
        customerEmail: email,
        customerPhone: phone,
        amount,
        txId,
      });
    }

    res.status(200).send('ok');
  });

  // VtxPag Webhook
  app.post('/api/public/vtxpag-webhook', async (req: RawBodyRequest, res) => {
    const secret = readEnv('VTXPAG_WEBHOOK_SECRET') || readEnv('FLUXA_WEBHOOK_SECRET') || '';
    const rawBody = req.rawBody ?? '';
    if (
      !secret ||
      !verifyVtxPagSignature(
        (req.headers['x-vtxpag-signature'] as string) || null,
        (req.headers['x-vtxpag-timestamp'] as string) || null,
        rawBody,
        secret
      )
    ) {
      res.status(401).send('invalid signature');
      return;
    }

    const deliveryId = String(req.headers['x-vtxpag-delivery'] || '');
    if (!claimDeliveryId(deliveryId || null)) {
      res.status(200).send('ok');
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const payload = (body.data as Record<string, unknown>) || (body.transaction as Record<string, unknown>) || body;
    const eventType = String(req.headers['x-vtxpag-event'] || body.event || body.type || '');
    const mapped = mapVtxPagWebhookEventToStatus(eventType, payload?.status);
    const txId = String(payload?.id || payload?.transaction_id || '').trim();
    if (!mapped || !/^[A-Za-z0-9_-]{4,120}$/.test(txId)) {
      res.status(200).send('ok');
      return;
    }

    const tracked = getTrackedTransaction(txId);
    const cust = payload?.customer as Record<string, unknown> | undefined;
    const orderCode = tracked?.orderCode || String(payload?.external_id || txId).slice(0, 40);
    const email = tracked?.email || String(cust?.email || '');
    const name = tracked?.name || String(cust?.name || 'Cliente Candy Brush');
    const phone = tracked?.phone || String(cust?.phone || '');
    const amount = tracked?.amount ?? Number(payload?.amount_cents || 0) / 100;

    registerGatewayTransaction(txId, {
      status: mapped,
      provider: 'vtxpag',
      orderCode,
      email,
      name,
      phone,
      amount,
      items: tracked?.items ?? [],
      createdAt: tracked?.createdAt ?? Date.now(),
    });

    if (mapped === 'PAID') {
      await syncPaidOrderAndNotify({
        orderCode,
        customerName: name,
        customerEmail: email,
        customerPhone: phone,
        amount,
        txId,
      });
    }

    res.status(200).send('ok');
  });

  // -------------------------------------------------------------------------
  // PUBLIC ORDER TRACKING (/api/rastreio & /api/rastreio/atualizar cron)
  // -------------------------------------------------------------------------
  app.get('/api/rastreio', async (req, res) => {
    res.setHeader('cache-control', 'no-store');
    const rawQuery = String(req.query.codigo || req.query.q || req.query.email || '').trim();
    if (rawQuery.length < 3) {
      res.status(400).json({ error: 'Informe um código de pedido, rastreio ou e-mail válido.' });
      return;
    }

    try {
      const orders = rawQuery.includes('@')
        ? await findPedidosByEmail(rawQuery)
        : (() => [])();

      if (rawQuery.includes('@')) {
        if (orders.length === 0) {
          res.status(404).json({ error: 'Nenhum pedido encontrado para este e-mail.' });
          return;
        }
        res.json({ ok: true, orders: orders.map((p) => serializePublicOrder(p)) });
        return;
      }

      const single = await findPedidoByIdentifier(rawQuery);
      if (!single) {
        res.status(404).json({ error: 'Pedido não encontrado. Confira o código informado.' });
        return;
      }

      res.json({ ok: true, orders: [serializePublicOrder(single)] });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Erro ao consultar rastreamento.',
      });
    }
  });

  const handleCronAtualizar = async (req: Request, res: Response) => {
    const cronSecret = readEnv('CRON_SECRET') || '';
    const authHeader = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
    if (!cronSecret || !timingSafeEqualStrings(authHeader, cronSecret)) {
      res.status(401).json({ error: 'Token CRON_SECRET inválido ou não configurado.' });
      return;
    }
    try {
      const result = await revisarPostagens(Date.now(), 'cron');
      res.json({ ok: true, ...result });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao processar rastreios.' });
    }
  };
  app.get('/api/rastreio/atualizar', handleCronAtualizar);
  app.post('/api/rastreio/atualizar', handleCronAtualizar);

  // -------------------------------------------------------------------------
  // ADMIN AUTH & MANAGEMENT ROUTES
  // -------------------------------------------------------------------------
  app.get('/api/admin/auth', (req, res) => {
    res.setHeader('cache-control', 'no-store');
    res.json({
      mode: getAdminAuthMode(),
      authenticated: verifyAdminAuthHeader(req.headers.authorization),
    });
  });

  app.post('/api/admin/auth', (req, res) => {
    res.setHeader('cache-control', 'no-store');
    const parsed = AdminAuthBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Requisição inválida.' });
      return;
    }
    if (parsed.data.action === 'logout') {
      revokeAdminToken(req.headers.authorization);
      res.json({ ok: true });
      return;
    }
    if (parsed.data.action === 'setup') {
      const outcome = claimInitialAdminPassword(parsed.data.password);
      if (!outcome.ok) {
        res.status(outcome.status).json({ error: outcome.error });
        return;
      }
      res.json({ ok: true, token: outcome.token, expiresAt: outcome.expiresAt });
      return;
    }
    const outcome = verifyAdminPassword(parsed.data.password);
    if (!outcome.ok) {
      res.status(outcome.status).json({ error: outcome.error });
      return;
    }
    res.json({ ok: true, token: outcome.token, expiresAt: outcome.expiresAt });
  });

  app.get('/api/admin/pedidos', requireAdmin, async (_req, res) => {
    try {
      const now = Date.now();
      const orders = await listPedidosWithLogs();
      res.json({
        ok: true,
        supabaseConfigured: isSupabaseConfigured(),
        resendConfigured: Boolean(readEnv('RESEND_API_KEY')),
        gateway: getPaymentGatewaysStatus(),
        summary: computeAdminOrdersSummary(orders, now),
        orders: orders.map((p) => serializeAdminOrder(p, now)),
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao listar pedidos.' });
    }
  });

  app.patch('/api/admin/pedidos', requireAdmin, async (req, res) => {
    const parsed = AdminPatchBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Dados inválidos.' });
      return;
    }
    try {
      let updated: PedidoRow | null = null;
      if (parsed.data.action === 'tracking_code') {
        const raw = parsed.data.codigoRastreioReal;
        if (raw) {
          const normalized = normalizeTrackingCodeInput(raw);
          if (!normalized) {
            res.status(400).json({ error: 'Formato de código de rastreio inválido.' });
            return;
          }
          updated = await updatePedidoTrackingCode(parsed.data.orderId, normalized, true);
        }
      } else if (parsed.data.action === 'status') {
        updated = await updatePedidoStatusEnvio(parsed.data.orderId, parsed.data.statusEnvio);
      }

      if (!updated) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const now = Date.now();
      const orders = await listPedidosWithLogs();
      res.json({
        ok: true,
        order: serializeAdminOrder(updated, now),
        summary: computeAdminOrdersSummary(orders, now),
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao atualizar pedido.' });
    }
  });

  app.post('/api/admin/postar', requireAdmin, async (req, res) => {
    const parsed = AdminPostarBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Informe um código de rastreio válido.' });
      return;
    }
    const normalized = normalizeTrackingCodeInput(parsed.data.codigoRastreioReal);
    if (!normalized) {
      res.status(400).json({ error: 'Use letras e números sem espaços no código de rastreio.' });
      return;
    }
    try {
      const updated = await updatePedidoTrackingCode(parsed.data.orderId, normalized, true);
      if (!updated) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const emailOutcome = await sendPedidoEtapaEmail(updated, 'postado_1h', { trigger: 'manual' });
      const refreshed = (await findPedidoByIdentifier(updated.id)) ?? updated;
      const now = Date.now();
      const orders = await listPedidosWithLogs();
      res.json({
        ok: true,
        trackingCodeSaved: refreshed.codigo_rastreio,
        emailOutcome,
        order: serializeAdminOrder(refreshed, now),
        summary: computeAdminOrdersSummary(orders, now),
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao registrar postagem.' });
    }
  });

  app.post('/api/admin/enviar-email', requireAdmin, async (req, res) => {
    const parsed = AdminSendEmailBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Confira o pedido e a etapa de e-mail.' });
      return;
    }
    try {
      const now = Date.now();
      if ('batch' in parsed.data && parsed.data.batch === true) {
        const result = await revisarPostagens(now, 'batch');
        const orders = await listPedidosWithLogs();
        res.json({
          ok: result.errorCount === 0,
          ...result,
          summary: computeAdminOrdersSummary(orders, now),
          orders: orders.map((p) => serializeAdminOrder(p, now)),
        });
        return;
      }

      const data = parsed.data as { orderId: string; etapa: EmailEtapa | 'atual' };
      const pedido = await findPedidoByIdentifier(data.orderId);
      if (!pedido) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const etapa: EmailEtapa =
        data.etapa === 'atual'
          ? statusEnvioToEtapa(computeTrackingView(pedido, now).statusEnvio)
          : EMAIL_ETAPA_VALUES.includes(data.etapa)
            ? data.etapa
            : 'confirmacao';
      const emailOutcome = await sendPedidoEtapaEmail(pedido, etapa, { trigger: 'manual' });
      const refreshed = (await findPedidoByIdentifier(pedido.id)) ?? pedido;
      const orders = await listPedidosWithLogs();
      res.json({
        ok: emailOutcome.ok,
        emailOutcome,
        order: serializeAdminOrder(refreshed, now),
        summary: computeAdminOrdersSummary(orders, now),
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao enviar e-mail.' });
    }
  });

  app.post('/api/admin/revisar-postagens', requireAdmin, async (_req, res) => {
    try {
      const now = Date.now();
      const result = await revisarPostagens(now, 'batch');
      const orders = await listPedidosWithLogs();
      res.json({
        ok: result.errorCount === 0,
        ...result,
        summary: computeAdminOrdersSummary(orders, now),
        orders: orders.map((p) => serializeAdminOrder(p, now)),
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao revisar postagens.' });
    }
  });

  app.post('/api/admin/sincronizar-resend', requireAdmin, async (_req, res) => {
    try {
      const now = Date.now();
      const result = await syncEmailsFromResend();
      const orders = await listPedidosWithLogs();
      res.json({
        ...result,
        summary: computeAdminOrdersSummary(orders, now),
        orders: orders.map((p) => serializeAdminOrder(p, now)),
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao sincronizar Resend.' });
    }
  });

  // -------------------------------------------------------------------------
  // VITE DEV MIDDLEWARE / PRODUCTION STATIC SERVING
  // -------------------------------------------------------------------------
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api).*/, (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build não encontrado.');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Candy Brush server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Candy Brush server:', err);
  process.exit(1);
});
