import { FormEvent, useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Loader2,
  LogOut,
  Mail,
  Package,
  RefreshCw,
  Send,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { formatBRL } from '../data/product';

type AdminAuthMode = 'env_configured' | 'setup_required' | 'password_configured';

interface AdminOrderItem {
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
  status_envio: string;
  hasSentAny: boolean;
  hasEmailError: boolean;
  latestEmailError: string | null;
  nextDueEtapa: string | null;
  tracking: {
    trackingCode: string;
    isRealTrackingCode: boolean;
    badgeLabel: string;
    statusEnvio: string;
    paidAtFormatted: string | null;
  };
  email_logs: Array<{
    id: string;
    etapa: string;
    status: 'enviado' | 'erro';
    enviado_em: string;
  }>;
}

interface AdminSummary {
  totalOrders: number;
  paidOrders: number;
  awaitingPost: number;
  inTransit: number;
  delivered: number;
  emailErrors: number;
  pendingDueEmails: number;
}

interface GatewayStatus {
  activeProvider: string | null;
  demoMode: boolean;
  providers: {
    liberpay: { configured: boolean; webhookSecretConfigured: boolean };
    vtxpag: { configured: boolean; webhookSecretConfigured: boolean };
  };
}

const STATUS_OPTIONS = [
  'Pagamento confirmado',
  'Aguardando postagem',
  'Objeto postado no centro logístico',
  'Em trânsito',
  'Saiu para entrega',
  'Entregue',
];

export function AdminPage({ onBackToStore }: { onBackToStore: () => void }) {
  // Keep admin token strictly in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<AdminAuthMode | null>(null);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [loading, setLoading] = useState(false);

  const [orders, setOrders] = useState<AdminOrderItem[]>([]);
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [gateway, setGateway] = useState<GatewayStatus | null>(null);
  const [supabaseConfigured, setSupabaseConfigured] = useState(false);
  const [resendConfigured, setResendConfigured] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [trackingInputs, setTrackingInputs] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch('/api/admin/auth')
      .then((r) => r.json())
      .then((data) => setAuthMode(data.mode))
      .catch(() => setAuthMode('setup_required'));
  }, []);

  const authHeaders = (bearer: string) => ({
    Authorization: `Bearer ${bearer}`,
    'content-type': 'application/json',
  });

  const loadOrders = async (bearer: string) => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/pedidos', { headers: authHeaders(bearer) });
      if (res.status === 401) {
        setToken(null);
        return;
      }
      const data = await res.json();
      if (data.ok) {
        setOrders(data.orders || []);
        setSummary(data.summary || null);
        setGateway(data.gateway || null);
        setSupabaseConfigured(Boolean(data.supabaseConfigured));
        setResendConfigured(Boolean(data.resendConfigured));
      }
    } catch {
      setNotice('Erro ao carregar pedidos.');
    } finally {
      setLoading(false);
    }
  };

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setLoading(true);
    try {
      const action = authMode === 'setup_required' ? 'setup' : 'login';
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.token) {
        setAuthError(data.error || 'Falha na autenticação.');
        return;
      }
      setToken(data.token);
      setPassword('');
      setAuthMode(action === 'setup' ? 'password_configured' : authMode);
      await loadOrders(data.token);
    } catch {
      setAuthError('Não foi possível conectar ao servidor.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    if (token) {
      await fetch('/api/admin/auth', {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({ action: 'logout' }),
      }).catch(() => {});
    }
    setToken(null);
    setOrders([]);
  };

  const handleReviewAll = async () => {
    if (!token) return;
    setBusyAction('review');
    setNotice(null);
    try {
      const res = await fetch('/api/admin/revisar-postagens', {
        method: 'POST',
        headers: authHeaders(token),
      });
      const data = await res.json();
      if (data.orders) setOrders(data.orders);
      if (data.summary) setSummary(data.summary);
      setNotice(
        `Revisão concluída: ${data.statusUpdatedCount ?? 0} status atualizados, ${data.sentCount ?? 0} e-mails enviados, ${data.errorCount ?? 0} erros.`
      );
    } catch {
      setNotice('Erro ao revisar postagens.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSyncResend = async () => {
    if (!token) return;
    setBusyAction('sync');
    setNotice(null);
    try {
      const res = await fetch('/api/admin/sincronizar-resend', {
        method: 'POST',
        headers: authHeaders(token),
      });
      const data = await res.json();
      if (data.orders) setOrders(data.orders);
      if (data.summary) setSummary(data.summary);
      setNotice(
        data.ok
          ? `Resend sincronizado: ${data.insertedLogs ?? 0} novos registros importados.`
          : data.errorMessage || 'Não foi possível sincronizar o Resend.'
      );
    } catch {
      setNotice('Erro ao sincronizar com o Resend.');
    } finally {
      setBusyAction(null);
    }
  };

  const handlePostTracking = async (orderId: string) => {
    if (!token) return;
    const code = (trackingInputs[orderId] || '').trim();
    if (code.length < 6) {
      setNotice('Informe um código de rastreio com pelo menos 6 caracteres.');
      return;
    }
    setBusyAction(`post-${orderId}`);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/postar', {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({ orderId, codigoRastreioReal: code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice(data.error || 'Erro ao salvar código de rastreio.');
        return;
      }
      setNotice(
        `Rastreio ${data.trackingCodeSaved} salvo. ${
          data.emailOutcome?.ok
            ? 'E-mail de postagem enviado!'
            : data.emailOutcome?.errorMessage || 'E-mail não enviado.'
        }`
      );
      await loadOrders(token);
    } finally {
      setBusyAction(null);
    }
  };

  const handleStatusChange = async (orderId: string, statusEnvio: string) => {
    if (!token) return;
    setBusyAction(`status-${orderId}`);
    try {
      const res = await fetch('/api/admin/pedidos', {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify({ action: 'status', orderId, statusEnvio }),
      });
      if (res.ok) {
        setNotice('Status de envio atualizado.');
        await loadOrders(token);
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleSendStageEmail = async (orderId: string, etapa: string) => {
    if (!token) return;
    setBusyAction(`email-${orderId}`);
    try {
      const res = await fetch('/api/admin/enviar-email', {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({ orderId, etapa }),
      });
      const data = await res.json();
      setNotice(
        data.ok
          ? 'E-mail enviado com sucesso via Resend.'
          : data.emailOutcome?.errorMessage || 'Falha ao enviar e-mail.'
      );
      await loadOrders(token);
    } finally {
      setBusyAction(null);
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen bg-[#FCF8FA] flex flex-col items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white border border-[#EEDAE3] rounded-2xl p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#665860] hover:text-[#963F68]"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar para a loja
            </button>
            <ShieldCheck className="w-5 h-5 text-[#963F68]" />
          </div>

          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold text-[#1C1418]">
              Painel Candy Brush
            </h1>
            <p className="text-sm text-[#665860]">
              {authMode === 'setup_required'
                ? 'Primeiro acesso: defina uma senha de administrador (mínimo 8 caracteres). Você também pode definir ADMIN_PASSWORD nas variáveis de ambiente.'
                : 'Entre com sua senha de administrador para gerenciar pedidos, rastreio e e-mails.'}
            </p>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#1C1418] mb-1.5">
                {authMode === 'setup_required' ? 'Nova senha de administrador' : 'Senha'}
              </label>
              <input
                type="password"
                required
                minLength={authMode === 'setup_required' ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Digite sua senha"
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#963F68]"
              />
            </div>

            {authError && (
              <p className="text-xs font-medium text-red-600">{authError}</p>
            )}

            <button
              type="submit"
              disabled={loading || authMode === null}
              className="w-full py-3 px-4 rounded-xl bg-[#963F68] hover:bg-[#7D3155] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {authMode === 'setup_required' ? 'Criar senha e acessar' : 'Entrar no painel'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FCF8FA] text-[#1C1418]">
      <header className="bg-white border-b border-[#EEDAE3] sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#665860] hover:text-[#963F68]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Loja</span>
            </button>
            <span className="text-neutral-300">|</span>
            <span className="font-display font-bold text-lg text-[#963F68]">
              Candy Brush Admin
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadOrders(token)}
              disabled={loading}
              className="px-3 py-1.5 rounded-lg border border-neutral-200 bg-white text-xs font-semibold hover:border-[#963F68] inline-flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Atualizar
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-lg border border-neutral-200 bg-white text-xs font-semibold text-[#665860] hover:text-red-600 inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Integration Status Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl bg-white border border-[#EEDAE3] p-4 flex items-start gap-3">
            <CreditCard className="w-5 h-5 text-[#963F68] shrink-0 mt-0.5" />
            <div className="text-xs space-y-0.5">
              <div className="font-bold text-sm">Gateway Pix</div>
              <div className="text-[#665860]">
                {gateway?.activeProvider
                  ? `Ativa: ${gateway.activeProvider.toUpperCase()}`
                  : 'Modo demonstrativo (configure LIBERPAY_CLIENT_ID e LIBERPAY_CLIENT_SECRET)'}
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-white border border-[#EEDAE3] p-4 flex items-start gap-3">
            <Package className="w-5 h-5 text-[#963F68] shrink-0 mt-0.5" />
            <div className="text-xs space-y-0.5">
              <div className="font-bold text-sm">Persistência de Pedidos</div>
              <div className="text-[#665860]">
                {supabaseConfigured
                  ? 'Conectado ao Supabase (pedidos e email_logs)'
                  : 'Armazenamento em memória (configure SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY)'}
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-white border border-[#EEDAE3] p-4 flex items-start gap-3">
            <Mail className="w-5 h-5 text-[#963F68] shrink-0 mt-0.5" />
            <div className="text-xs space-y-0.5">
              <div className="font-bold text-sm">E-mails Automáticos</div>
              <div className="text-[#665860]">
                {resendConfigured
                  ? 'Resend ativo (5 etapas de rastreio)'
                  : 'Aguardando RESEND_API_KEY nas variáveis de ambiente'}
              </div>
            </div>
          </div>
        </div>

        {/* Scheduled Feed Shortcut */}
        <div className="rounded-xl bg-white border border-[#EEDAE3] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs space-y-0.5 min-w-0">
            <div className="font-bold text-sm text-[#1C1418]">
              Feed programado de catálogo (20 produtos)
            </div>
            <div className="font-mono text-[11px] text-[#963F68] break-all">
              https://candybrush.croca.site/feed.xml
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href="/feed.xml"
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-lg border border-[#EEDAE3] hover:border-[#963F68] text-xs font-semibold"
            >
              XML
            </a>
            <a
              href="/feed.csv"
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-lg border border-[#EEDAE3] hover:border-[#963F68] text-xs font-semibold"
            >
              CSV
            </a>
            <a
              href="/feed.json"
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-lg border border-[#EEDAE3] hover:border-[#963F68] text-xs font-semibold"
            >
              JSON
            </a>
            <a
              href="/catalogo"
              className="px-3 py-1.5 rounded-lg bg-[#963F68] text-white text-xs font-semibold hover:bg-[#7D3155]"
            >
              Ver catálogo
            </a>
          </div>
        </div>

        {/* Summary Counters */}
        {summary && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {[
              { label: 'Total pedidos', val: summary.totalOrders },
              { label: 'Pagos', val: summary.paidOrders },
              { label: 'Aguardando postagem', val: summary.awaitingPost },
              { label: 'Em trânsito', val: summary.inTransit },
              { label: 'Entregues', val: summary.delivered },
            ].map((item) => (
              <div key={item.label} className="rounded-xl bg-white border border-[#EEDAE3] p-4">
                <div className="text-xs text-[#665860]">{item.label}</div>
                <div className="font-display text-2xl font-bold text-[#963F68] tabular-nums mt-1">
                  {item.val}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Batch Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={handleReviewAll}
            className="px-4 py-2.5 rounded-xl bg-[#963F68] hover:bg-[#7D3155] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-2"
          >
            {busyAction === 'review' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Truck className="w-3.5 h-3.5" />
            )}
            Revisar postagens e disparar e-mails
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={handleSyncResend}
            className="px-4 py-2.5 rounded-xl bg-white border border-[#EEDAE3] hover:border-[#963F68] text-xs font-semibold inline-flex items-center gap-2"
          >
            {busyAction === 'sync' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Mail className="w-3.5 h-3.5 text-[#963F68]" />
            )}
            Sincronizar Resend
          </button>

          {notice && (
            <div className="text-xs font-medium text-[#1D7A4C] inline-flex items-center gap-1.5 bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg px-3 py-2">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              {notice}
            </div>
          )}
        </div>

        {/* Orders Table */}
        <div className="rounded-2xl bg-white border border-[#EEDAE3] overflow-hidden">
          {orders.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Package className="w-8 h-8 text-neutral-300 mx-auto" />
              <div className="text-sm font-semibold">Nenhum pedido registrado ainda</div>
              <p className="text-xs text-[#665860]">
                Assim que um pedido for feito no checkout, ele aparecerá aqui para acompanhamento e envio.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FCF8FA] border-b border-[#EEDAE3] text-[#665860] uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3 px-4">Pedido</th>
                    <th className="py-3 px-4">Cliente</th>
                    <th className="py-3 px-4">Valor</th>
                    <th className="py-3 px-4">Pagamento</th>
                    <th className="py-3 px-4">Rastreio</th>
                    <th className="py-3 px-4">Status de envio</th>
                    <th className="py-3 px-4">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {orders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#FCF8FA]/60">
                      <td className="py-3.5 px-4 font-semibold tabular-nums whitespace-nowrap">
                        <div>{order.external_order_id}</div>
                        <div className="text-[11px] font-normal text-[#665860]">
                          {order.tracking.paidAtFormatted || '—'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold">{order.cliente_nome}</div>
                        <div className="text-[#665860]">{order.cliente_email}</div>
                      </td>
                      <td className="py-3.5 px-4 font-semibold tabular-nums whitespace-nowrap">
                        {formatBRL(order.amount)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            order.status_pagamento === 'Pago'
                              ? 'bg-[#ECFDF5] text-[#059669]'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {order.status_pagamento}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 min-w-[210px]">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={trackingInputs[order.id] ?? order.codigo_rastreio}
                            onChange={(e) =>
                              setTrackingInputs((prev) => ({
                                ...prev,
                                [order.id]: e.target.value.toUpperCase(),
                              }))
                            }
                            className="w-32 px-2 py-1 rounded border border-neutral-300 text-xs tabular-nums focus:outline-none focus:border-[#963F68]"
                          />
                          <button
                            type="button"
                            disabled={busyAction === `post-${order.id}`}
                            onClick={() => handlePostTracking(order.id)}
                            className="px-2 py-1 rounded bg-[#963F68] text-white font-semibold hover:bg-[#7D3155] whitespace-nowrap"
                            title="Salvar código real e disparar e-mail de postagem"
                          >
                            Postar
                          </button>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          value={order.tracking.statusEnvio}
                          onChange={(e) => handleStatusChange(order.id, e.target.value)}
                          disabled={busyAction === `status-${order.id}`}
                          className="px-2 py-1 rounded border border-neutral-300 bg-white text-xs focus:outline-none focus:border-[#963F68]"
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          disabled={busyAction === `email-${order.id}`}
                          onClick={() => handleSendStageEmail(order.id, 'atual')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#EEDAE3] hover:border-[#963F68] text-[#963F68] font-semibold"
                        >
                          <Send className="w-3 h-3" />
                          Enviar e-mail
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
