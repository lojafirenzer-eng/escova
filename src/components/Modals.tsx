import { useState, useEffect, FormEvent } from 'react';
import {
  X,
  Search,
  Truck,
  CheckCircle2,
  Clock,
  Package,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Star,
  Upload,
  Mail,
  ArrowUpRight,
} from 'lucide-react';
import {
  DETALHES_PRODUTO,
  ESPECIFICACOES,
  FAQ_ITEMS,
  OFERTAS,
  OrderRecord,
  POLICIES,
  PolicyContent,
  ReviewItem,
  STORE_INFO,
  formatBRL,
} from '../data/product';
import { DualKitVisual, SafeImage } from './PaymentBadges';

/* ---------------- Menu Drawer ---------------- */
export function MenuDrawer({
  isOpen,
  onClose,
  onNavigate,
  onOpenPolicy,
  onOpenTracking,
  onCopyEmail,
}: {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (id: string) => void;
  onOpenPolicy: (policyKey: string) => void;
  onOpenTracking: () => void;
  onCopyEmail: () => void;
}) {
  if (!isOpen) return null;

  const navLinks = [
    { id: 'produto', label: 'Visão geral do produto' },
    { id: 'como-usar', label: 'Como usar' },
    { id: 'especificacoes', label: 'Especificações técnicas' },
    { id: 'detalhes', label: 'Detalhes do produto' },
    { id: 'comparativo', label: 'Comparativo' },
    { id: 'avaliacoes', label: 'Avaliações de clientes' },
    { id: 'faq', label: 'Perguntas frequentes' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="Menu de navegação">
      <div className="fixed inset-0 bg-[#1C1418]/45 backdrop-blur-[2px]" onClick={onClose} />
      <nav className="relative z-10 w-full max-w-xs bg-white h-full shadow-2xl flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100">
          <span className="font-display font-extrabold text-xl tracking-tight text-[#1C1418]">
            {STORE_INFO.marca}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#665860] hover:bg-neutral-100"
            aria-label="Fechar menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          <div className="space-y-1">
            {navLinks.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate(item.id);
                }}
                className="w-full text-left py-2.5 px-3 rounded-lg text-sm font-medium text-[#1C1418] hover:bg-[#FCF8FA] hover:text-[#963F68] transition-colors"
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="pt-4 border-t border-neutral-100 space-y-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenTracking();
              }}
              className="w-full py-3 px-4 rounded-xl bg-[#963F68] hover:bg-[#7D3155] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <Truck className="w-4 h-4" />
              Rastrear pedido
            </button>
          </div>

          <div className="pt-4 border-t border-neutral-100 space-y-2">
            <div className="text-xs font-semibold text-[#665860] px-3">Políticas</div>
            <div className="grid grid-cols-1 gap-0.5 text-sm">
              {[
                { key: 'frete', label: 'Política de frete' },
                { key: 'pagamento', label: 'Pagamento seguro' },
                { key: 'trocas', label: 'Trocas e reembolso' },
                { key: 'privacidade', label: 'Política de privacidade' },
              ].map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPolicy(p.key);
                  }}
                  className="text-left py-2 px-3 rounded-lg text-[#665860] hover:text-[#963F68] hover:bg-[#FCF8FA] transition-colors"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-neutral-100 px-3">
            <div className="text-xs font-semibold text-[#665860] mb-1.5">Atendimento</div>
            <button
              type="button"
              onClick={onCopyEmail}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#963F68] hover:underline break-all text-left"
            >
              <Mail className="w-3.5 h-3.5 shrink-0" />
              {STORE_INFO.suporte}
            </button>
          </div>
        </div>
      </nav>
    </div>
  );
}

/* ---------------- Search Modal ---------------- */
export function SearchModal({
  isOpen,
  onClose,
  reviews,
  onNavigate,
  onOpenPolicy,
}: {
  isOpen: boolean;
  onClose: () => void;
  reviews: ReviewItem[];
  onNavigate: (id: string) => void;
  onOpenPolicy: (key: string) => void;
}) {
  const [query, setQuery] = useState('');

  if (!isOpen) return null;

  const q = query.trim().toLowerCase();

  const entries = [
    ...OFERTAS.map((k) => ({
      title: k.nome,
      snippet: `${formatBRL(k.preco)} · ${k.descricao ?? 'Frete grátis incluso'}`,
      group: 'Oferta',
      action: () => onNavigate('produto'),
    })),
    ...ESPECIFICACOES.map((s) => ({
      title: s.label,
      snippet: s.valor,
      group: 'Especificação',
      action: () => onNavigate('especificacoes'),
    })),
    ...DETALHES_PRODUTO.map((d) => ({
      title: d.pergunta,
      snippet: d.resposta,
      group: 'Detalhe',
      action: () => onNavigate('detalhes'),
    })),
    ...FAQ_ITEMS.map((f) => ({
      title: f.pergunta,
      snippet: f.resposta,
      group: 'Dúvida',
      action: () => onNavigate('faq'),
    })),
    ...reviews.map((r) => ({
      title: r.nome,
      snippet: r.texto,
      group: 'Avaliação',
      action: () => onNavigate('avaliacoes'),
    })),
    ...Object.values(POLICIES).map((p) => ({
      title: p.title,
      snippet: p.paragraphs[0],
      group: 'Política',
      action: () => onOpenPolicy(p.id),
    })),
  ];

  const results = q
    ? entries.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.snippet.toLowerCase().includes(q) ||
          e.group.toLowerCase().includes(q)
      )
    : entries.slice(0, 6);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4" role="dialog" aria-modal="true" aria-label="Buscar na loja">
      <div className="fixed inset-0 bg-[#1C1418]/45 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative z-10 w-full max-w-xl bg-white rounded-2xl shadow-2xl overflow-hidden border border-neutral-200">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-neutral-100">
          <Search className="w-4 h-4 text-[#963F68] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar dúvidas, kits, reservatório, frete..."
            className="flex-1 text-sm text-[#1C1418] placeholder:text-neutral-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#665860] hover:bg-neutral-100"
            aria-label="Fechar busca"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto divide-y divide-neutral-100">
          {results.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#665860]">
              Nenhum resultado encontrado para "{query}".
            </div>
          ) : (
            results.slice(0, 8).map((item, idx) => (
              <button
                key={`${item.title}-${idx}`}
                type="button"
                onClick={() => {
                  onClose();
                  item.action();
                }}
                className="w-full text-left px-4 py-3.5 hover:bg-[#FCF8FA] transition-colors flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-medium text-[#963F68] mb-0.5">{item.group}</div>
                  <div className="text-sm font-semibold text-[#1C1418] truncate">{item.title}</div>
                  <div className="text-xs text-[#665860] line-clamp-2 mt-0.5">{item.snippet}</div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-neutral-400 shrink-0 mt-1" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- Order Tracking Modal ---------------- */
interface ServerTrackedOrder {
  orderCode: string;
  trackingCode: string;
  isRealTrackingCode: boolean;
  carrier: string;
  deliveryEstimate: string;
  paymentStatus: 'Pago' | 'Pendente';
  statusEnvio: string;
  badgeLabel: string;
  stepperIndex: number;
  amount: number;
  maskedName: string;
  maskedEmail: string;
  paidAtFormatted: string | null;
  events: Array<{
    id: string;
    title: string;
    description: string;
    location: string;
    formattedDateTime: string;
    isCurrent: boolean;
  }>;
}

export function TrackOrderModal({
  isOpen,
  onClose,
  orders,
  initialCode = '',
}: {
  isOpen: boolean;
  onClose: () => void;
  orders: OrderRecord[];
  initialCode?: string;
}) {
  const [searchInput, setSearchInput] = useState(initialCode);
  const [matchedOrder, setMatchedOrder] = useState<OrderRecord | null>(null);
  const [serverOrder, setServerOrder] = useState<ServerTrackedOrder | null>(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const performLookup = async (rawTerm: string) => {
    const clean = rawTerm.trim();
    if (!clean) return;
    setLoading(true);
    setSearched(true);
    setServerOrder(null);
    setMatchedOrder(null);

    try {
      const res = await fetch(`/api/rastreio?codigo=${encodeURIComponent(clean)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.ok && Array.isArray(data.orders) && data.orders.length > 0) {
          setServerOrder(data.orders[0]);
          setLoading(false);
          return;
        }
      }
    } catch {
      // Fallback to localStorage demo orders if backend unreachable
    }

    const lower = clean.toLowerCase();
    const digits = clean.replace(/\D/g, '');
    const found = orders.find(
      (o) =>
        o.codigo.toLowerCase() === lower ||
        o.cliente.email.toLowerCase() === lower ||
        (digits.length >= 11 && o.cliente.cpf.replace(/\D/g, '') === digits)
    );
    setMatchedOrder(found ?? null);
    setLoading(false);
  };

  useEffect(() => {
    if (!isOpen) return;
    if (initialCode) {
      setSearchInput(initialCode);
      performLookup(initialCode);
    } else if (orders.length > 0 && !searched) {
      setSearchInput(orders[0].codigo);
      performLookup(orders[0].codigo);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialCode]);

  if (!isOpen) return null;

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    performLookup(searchInput);
  };

  const timeline = [
    { label: 'Pedido recebido', desc: 'Aguardando confirmação', icon: Clock },
    { label: 'Pagamento confirmado', desc: 'Pedido validado com sucesso', icon: CheckCircle2 },
    { label: 'Em separação', desc: 'Conferindo seu kit rosa', icon: Package },
    { label: 'Em transporte', desc: 'Saiu para entrega', icon: Truck },
    { label: 'Entregue', desc: 'Encomenda finalizada', icon: MapPin },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Rastrear pedido">
      <div className="fixed inset-0 bg-[#1C1418]/45 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100">
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-[#963F68]" />
            <h3 className="font-display font-bold text-lg text-[#1C1418]">Rastrear pedido</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#665860] hover:bg-neutral-100"
            aria-label="Fechar rastreamento"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Código (ex: CB-2026-1234), rastreio ou e-mail"
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#963F68]"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2.5 rounded-xl bg-[#963F68] hover:bg-[#7D3155] disabled:opacity-60 text-white text-sm font-semibold shrink-0 transition-colors"
            >
              {loading ? '...' : 'Buscar'}
            </button>
          </form>

          {serverOrder ? (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#FCF8FA] border border-[#EEDAE3] p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-[#665860]">Pedido {serverOrder.orderCode}</div>
                  <div className="font-display font-bold text-lg text-[#963F68] tabular-nums">
                    {serverOrder.trackingCode}
                  </div>
                  <div className="text-xs text-[#665860] mt-0.5">
                    {serverOrder.maskedName} · {serverOrder.maskedEmail}
                  </div>
                </div>
                <div className="text-right text-xs text-[#665860]">
                  <span className="inline-block rounded-full bg-[#963F68]/10 text-[#963F68] font-semibold px-2.5 py-0.5">
                    {serverOrder.badgeLabel}
                  </span>
                  <div className="mt-1 font-semibold tabular-nums text-[#1C1418]">
                    {formatBRL(serverOrder.amount)}
                  </div>
                </div>
              </div>

              <div className="space-y-3 pl-1">
                {serverOrder.events.map((ev) => (
                  <div key={ev.id} className="flex items-start gap-3">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                        ev.isCurrent
                          ? 'bg-[#963F68] text-white'
                          : 'bg-[#F3E5EC] text-[#963F68]'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#1C1418]">{ev.title}</div>
                      <div className="text-xs text-[#665860]">{ev.description}</div>
                      <div className="text-[11px] text-[#8E7D86] mt-0.5">
                        {ev.location} · {ev.formattedDateTime}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="text-xs text-[#665860] pt-3 border-t border-neutral-100 flex justify-between gap-2">
                <span>{serverOrder.carrier}</span>
                <span>Prazo: {serverOrder.deliveryEstimate}</span>
              </div>
            </div>
          ) : matchedOrder ? (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#FCF8FA] border border-[#EEDAE3] p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-[#665860]">Pedido localizado</div>
                  <div className="font-display font-bold text-lg text-[#963F68] tabular-nums">
                    {matchedOrder.codigo}
                  </div>
                  <div className="text-xs text-[#665860] mt-0.5">
                    {matchedOrder.kit.nome} · {formatBRL(matchedOrder.total)}
                  </div>
                </div>
                <div className="text-right text-xs text-[#665860]">
                  <div>{matchedOrder.criadoEm}</div>
                  <div className="font-semibold text-[#1D7A4C] mt-0.5">
                    {matchedOrder.freteNome || 'Frete grátis'}
                  </div>
                </div>
              </div>

              <div className="space-y-3 pl-1">
                {timeline.map((step, index) => {
                  const Icon = step.icon;
                  const done = index <= matchedOrder.statusEtapa;
                  const current = index === matchedOrder.statusEtapa;
                  return (
                    <div key={step.label} className="flex items-start gap-3">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                          done ? 'bg-[#963F68] text-white' : 'bg-neutral-100 text-neutral-400'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="pt-0.5">
                        <div
                          className={`text-sm font-semibold ${
                            done ? 'text-[#1C1418]' : 'text-neutral-400'
                          }`}
                        >
                          {step.label}
                          {current && (
                            <span className="ml-2 text-xs font-medium text-[#963F68]">Atual</span>
                          )}
                        </div>
                        <div className="text-xs text-[#665860]">{step.desc}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="text-xs text-[#665860] pt-3 border-t border-neutral-100">
                Destino: {matchedOrder.endereco.cidade}/{matchedOrder.endereco.estado} · CEP{' '}
                {matchedOrder.endereco.cep}
              </div>
            </div>
          ) : (
            <div className="text-center py-6 space-y-2">
              <Package className="w-8 h-8 text-neutral-300 mx-auto" />
              <p className="text-sm font-medium text-[#1C1418]">
                {searched
                  ? 'Nenhum pedido encontrado com esse dado.'
                  : 'Informe seu código, rastreio ou e-mail para consultar o status.'}
              </p>
              <p className="text-xs text-[#665860] max-w-xs mx-auto">
                Dúvidas sobre sua entrega? Escreva para{' '}
                <span className="text-[#963F68] font-medium">{STORE_INFO.suporte}</span>.
              </p>
              {orders.length > 0 && (
                <div className="pt-3 flex flex-wrap justify-center gap-2">
                  {orders.slice(0, 3).map((o) => (
                    <button
                      key={o.codigo}
                      type="button"
                      onClick={() => {
                        setSearchInput(o.codigo);
                        performLookup(o.codigo);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#FCF8FA] border border-[#EEDAE3] text-xs font-semibold text-[#963F68]"
                    >
                      {o.codigo}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- Policy Modal ---------------- */
export function PolicyModal({
  policy,
  onClose,
}: {
  policy: PolicyContent | null;
  onClose: () => void;
}) {
  if (!policy) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={policy.title}>
      <div className="fixed inset-0 bg-[#1C1418]/45 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100">
          <h3 className="font-display font-bold text-lg text-[#1C1418]">{policy.title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#665860] hover:bg-neutral-100"
            aria-label="Fechar janela"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-sm text-[#4B3F46] leading-relaxed">
          {policy.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          {policy.bullets && (
            <ul className="space-y-2 pt-2 border-t border-neutral-100">
              {policy.bullets.map((b, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#963F68] shrink-0 mt-0.5" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-neutral-100 bg-[#FCF8FA] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#963F68] hover:bg-[#7D3155] text-white text-xs font-semibold transition-colors"
          >
            Entendi
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Lightbox Modal ---------------- */
export function LightboxModal({
  isOpen,
  items,
  index,
  onChangeIndex,
  onClose,
}: {
  isOpen: boolean;
  items: { src: string; alt: string; caption: string; isDualKit?: boolean }[];
  index: number;
  onChangeIndex: (i: number) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onChangeIndex((index + 1) % items.length);
      if (e.key === 'ArrowLeft') onChangeIndex((index - 1 + items.length) % items.length);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, index, items.length, onChangeIndex, onClose]);

  if (!isOpen || !items[index]) return null;
  const current = items[index];

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#140B10]/92 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Visualizador de imagem"
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25 transition-colors"
        aria-label="Fechar imagem"
      >
        <X className="w-5 h-5" />
      </button>

      <div className="relative w-full max-w-2xl aspect-square rounded-2xl overflow-hidden bg-black/20">
        {current.isDualKit ? (
          <DualKitVisual className="w-full h-full" />
        ) : (
          <SafeImage
            src={current.src}
            alt={current.alt}
            className="w-full h-full object-contain bg-[#1C1418]"
          />
        )}

        {items.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => onChangeIndex((index - 1 + items.length) % items.length)}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 text-[#1C1418] flex items-center justify-center shadow hover:bg-white"
              aria-label="Imagem anterior"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => onChangeIndex((index + 1) % items.length)}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 text-[#1C1418] flex items-center justify-center shadow hover:bg-white"
              aria-label="Próxima imagem"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      <div className="mt-4 max-w-xl text-center text-white/90 text-sm">
        <p>{current.caption}</p>
        <p className="text-xs text-white/60 mt-1 tabular-nums">
          {index + 1} / {items.length}
        </p>
      </div>
    </div>
  );
}

/* ---------------- Write Review Modal ---------------- */
export function WriteReviewModal({
  isOpen,
  onClose,
  onSubmit,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (review: ReviewItem) => void;
}) {
  const [nota, setNota] = useState(5);
  const [nome, setNome] = useState('');
  const [cidade, setCidade] = useState('');
  const [texto, setTexto] = useState('');
  const [foto, setFoto] = useState<string | undefined>(undefined);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleFileChange = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (nome.trim().length < 2 || texto.trim().length < 10) {
      setError('Preencha seu nome e um comentário com pelo menos 10 caracteres.');
      return;
    }

    onSubmit({
      id: `rev-${Date.now()}`,
      nome: nome.trim(),
      cidade: cidade.trim() || 'Brasil',
      texto: texto.trim(),
      nota,
      data: 'agora mesmo',
      verificado: true,
      foto,
      fotoLegenda: foto ? `Foto enviada por ${nome.trim()}.` : undefined,
      uteis: 0,
    });

    setNome('');
    setCidade('');
    setTexto('');
    setNota(5);
    setFoto(undefined);
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Avaliar produto">
      <div className="fixed inset-0 bg-[#1C1418]/45 backdrop-blur-[2px]" onClick={onClose} />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100">
          <h3 className="font-display font-bold text-lg text-[#1C1418]">Escrever avaliação</h3>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#665860] hover:bg-neutral-100"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#665860] mb-1.5">Sua nota</label>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setNota(value)}
                  className="p-1"
                  aria-label={`Dar nota ${value}`}
                >
                  <Star
                    className={`w-6 h-6 transition-colors ${
                      value <= nota
                        ? 'fill-[#F5A623] text-[#F5A623]'
                        : 'fill-neutral-100 text-neutral-300'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#665860] mb-1">Seu nome</label>
              <input
                type="text"
                value={nome}
                onChange={(e) => {
                  setNome(e.target.value);
                  setError('');
                }}
                placeholder="Ana Clara"
                className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:border-[#963F68]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#665860] mb-1">Cidade / UF</label>
              <input
                type="text"
                value={cidade}
                onChange={(e) => setCidade(e.target.value)}
                placeholder="Campinas, SP"
                className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:border-[#963F68]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#665860] mb-1">Seu depoimento</label>
            <textarea
              rows={3}
              value={texto}
              onChange={(e) => {
                setTexto(e.target.value);
                setError('');
              }}
              placeholder="Conte como foi usar a escova com borrifador no seu cabelo..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:border-[#963F68] resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#665860] mb-1">
              Foto (opcional)
            </label>
            <label className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-dashed border-neutral-300 text-xs font-medium text-[#665860] hover:border-[#963F68] hover:text-[#963F68] cursor-pointer transition-colors">
              <Upload className="w-4 h-4" />
              {foto ? 'Trocar foto selecionada' : 'Enviar foto do produto'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFileChange(e.target.files?.[0])}
              />
            </label>
            {foto && (
              <div className="mt-2 w-16 h-16 rounded-lg overflow-hidden border border-neutral-200">
                <img src={foto} alt="Prévia" className="w-full h-full object-cover" />
              </div>
            )}
          </div>

          {error && <p className="text-xs text-red-600">{error}</p>}

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-[#963F68] hover:bg-[#7D3155] text-white text-sm font-semibold transition-colors"
          >
            Publicar avaliação
          </button>
        </div>
      </form>
    </div>
  );
}
