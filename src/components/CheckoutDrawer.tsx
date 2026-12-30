import { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Check,
  Copy,
  Truck,
  CreditCard,
  QrCode,
  Loader2,
  PackageCheck,
  ArrowLeft,
  Star,
  Gift,
  Pencil,
  Package,
  Award,
  Zap,
} from 'lucide-react';
import {
  CHECKOUT_INSTALLMENTS,
  IMAGES,
  OFERTAS,
  OfferKit,
  OrderRecord,
  SHIPPING_METHODS,
  STORE_INFO,
  formatBRL,
  generateOrderCode,
  generatePixCode,
  maskCEP,
  maskCPF,
  maskCardNumber,
  maskExpiry,
  maskPhone,
} from '../data/product';
import { SafeImage } from './PaymentBadges';

interface CheckoutDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  selectedKit: OfferKit;
  onSelectKit: (kit: OfferKit) => void;
  onOrderCreated: (order: OrderRecord) => void;
  onOpenTracking: (code: string) => void;
  onNotify: (msg: string) => void;
}

function FakeQRCode({ seed }: { seed: string }) {
  const size = 21;
  const cells: boolean[][] = [];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }

  for (let r = 0; r < size; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 7 && c < 7;
      const inTopRight = r < 7 && c >= size - 7;
      const inBottomLeft = r >= size - 7 && c < 7;

      if (inTopLeft || inTopRight || inBottomLeft) {
        const lr = inBottomLeft ? r - (size - 7) : r;
        const lc = inTopRight ? c - (size - 7) : c;
        const isBorder = lr === 0 || lr === 6 || lc === 0 || lc === 6;
        const isCenter = lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4;
        row.push(isBorder || isCenter);
      } else {
        hash = (hash * 1664525 + 1013904223) >>> 0;
        row.push((hash & 3) !== 0 && (r + c + (hash & 1)) % 2 === 0);
      }
    }
    cells.push(row);
  }

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="w-40 h-40 rounded-lg border border-neutral-200 bg-white p-2"
      aria-label="Código QR Pix"
    >
      {cells.map((row, r) =>
        row.map((filled, c) =>
          filled ? (
            <rect
              key={`${r}-${c}`}
              x={c}
              y={r}
              width="1"
              height="1"
              fill="#1C1418"
            />
          ) : null
        )
      )}
    </svg>
  );
}

function CheckoutFooterPaymentIcons() {
  return (
    <ul
      aria-label="Formas de pagamento"
      className="flex flex-wrap items-center justify-center gap-2 mt-2"
    >
      {/* Visa */}
      <li className="h-6 w-[38px] rounded bg-[#1434CB] flex items-center justify-center text-[10px] font-extrabold italic tracking-tight text-white shadow-sm">
        VISA
      </li>
      {/* Mastercard */}
      <li
        className="h-6 w-[38px] rounded bg-[#1F242D] flex items-center justify-center shadow-sm"
        aria-label="Mastercard"
      >
        <svg className="w-6 h-4" viewBox="0 0 32 20" fill="none">
          <circle cx="12" cy="10" r="7.5" fill="#EB001B" />
          <circle cx="20" cy="10" r="7.5" fill="#F79E1B" fillOpacity="0.92" />
        </svg>
      </li>
      {/* Elo */}
      <li className="h-6 w-[38px] rounded bg-white flex items-center justify-center gap-0.5 text-[10px] font-bold text-[#1A1A1A] shadow-sm">
        <span className="w-1.5 h-1.5 rounded-full bg-[#EF4123]" />
        <span className="w-1.5 h-1.5 rounded-full bg-[#FDB913]" />
        <span>elo</span>
      </li>
      {/* Amex */}
      <li className="h-6 w-[38px] rounded bg-[#006FCF] flex items-center justify-center text-[8px] font-extrabold leading-none text-center text-white shadow-sm">
        AM
        <br />
        EX
      </li>
      {/* Diners */}
      <li
        className="h-6 w-[38px] rounded bg-white flex items-center justify-center shadow-sm"
        aria-label="Diners Club"
      >
        <span className="w-4 h-4 rounded-full border-2 border-[#0079BE] flex items-center justify-center">
          <span className="w-1 h-2.5 bg-[#0079BE] rounded-full" />
        </span>
      </li>
      {/* Discover */}
      <li className="h-6 w-[38px] rounded bg-gradient-to-br from-white via-white to-[#FF6000] flex items-center justify-center text-[6px] font-extrabold tracking-tight text-[#1A1A1A] shadow-sm">
        DISCOVER
      </li>
      {/* Pix */}
      <li className="h-6 w-[38px] rounded bg-white flex items-center justify-center gap-0.5 text-[9px] font-bold text-[#1A1A1A] shadow-sm">
        <svg className="w-3 h-3 text-[#32BCAD]" viewBox="0 0 24 24" fill="currentColor">
          <path d="M17.34 14.34l-3.68-3.68a2.34 2.34 0 00-3.32 0l-3.68 3.68a.8.8 0 01-1.13 0L3.3 12.11a.8.8 0 010-1.13l2.23-2.23a.8.8 0 011.13 0l3.68 3.68a2.34 2.34 0 003.32 0l3.68-3.68a.8.8 0 011.13 0l2.23 2.23a.8.8 0 010 1.13l-2.23 2.23a.8.8 0 01-1.13 0z" />
        </svg>
        pix
      </li>
    </ul>
  );
}

function StepBadge({
  number,
  active,
  completed,
}: {
  number: number;
  active: boolean;
  completed: boolean;
}) {
  return (
    <span
      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-colors ${
        completed
          ? 'bg-[#10B981] text-white'
          : active
            ? 'bg-[#0F172A] text-white'
            : 'bg-[#E5E7EB] text-[#9CA3AF]'
      }`}
    >
      {completed ? <Check className="w-3.5 h-3.5" /> : number}
    </span>
  );
}

function FiveStars() {
  return (
    <div className="flex items-center gap-0.5 mb-0.5" aria-label="5 de 5 estrelas">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
      ))}
    </div>
  );
}

export function CheckoutDrawer({
  isOpen,
  onClose,
  selectedKit,
  onSelectKit,
  onOrderCreated,
  onOpenTracking,
  onNotify,
}: CheckoutDrawerProps) {
  // Active step: 1 = Identificação, 2 = Entrega, 3 = Pagamento, 4 = Confirmado
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [paymentMethod, setPaymentMethod] = useState<'pix' | 'cartao'>('pix');
  const [shippingId, setShippingId] = useState<string>(SHIPPING_METHODS[0].id);
  const [submitting, setSubmitting] = useState(false);
  const [cepLoading, setCepLoading] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<OrderRecord | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Step 1: Identificação
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [cpf, setCpf] = useState('');
  const [telefone, setTelefone] = useState('');

  // Step 2: Entrega
  const [cep, setCep] = useState('');
  const [rua, setRua] = useState('');
  const [numero, setNumero] = useState('');
  const [complemento, setComplemento] = useState('');
  const [bairro, setBairro] = useState('');
  const [cidade, setCidade] = useState('');
  const [estado, setEstado] = useState('');

  // Step 3: Card form
  const [cardNumber, setCardNumber] = useState('');
  const [cardName, setCardName] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [parcelas, setParcelas] = useState(1);

  const [previewOrderCode, setPreviewOrderCode] = useState(() => generateOrderCode());
  const [realPixCode, setRealPixCode] = useState<string | null>(null);
  const [gatewayTxId, setGatewayTxId] = useState<string | null>(null);
  const [gatewayProvider, setGatewayProvider] = useState<string>('demo');
  const [isDemoMode, setIsDemoMode] = useState(true);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [pollingPix, setPollingPix] = useState(false);

  useEffect(() => {
    if (isOpen) {
      window.scrollTo({ top: 0, behavior: 'auto' });
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    fetch('/api/public/payment')
      .then((r) => r.json())
      .then((data) => {
        if (typeof data.demoMode === 'boolean') setIsDemoMode(data.demoMode);
        if (data.activeProvider) setGatewayProvider(data.activeProvider);
      })
      .catch(() => {});
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !pollingPix || !gatewayTxId || step !== 3 || isDemoMode) return;
    let active = true;
    const timer = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/public/payment-status?id=${encodeURIComponent(gatewayTxId)}`);
        if (!res.ok || !active) return;
        const data = await res.json();
        if (data.status === 'PAID' && active) {
          window.clearInterval(timer);
          const code = data.orderCode || previewOrderCode;
          const selectedShip =
            SHIPPING_METHODS.find((m) => m.id === shippingId) ?? SHIPPING_METHODS[0];
          const prodTot = selectedKit.preco;
          const freteVal = selectedShip.priceRaw;
          const descPix = prodTot * 0.05;
          const order: OrderRecord = {
            codigo: code,
            criadoEm: new Date().toLocaleDateString('pt-BR', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            }),
            statusEtapa: 1,
            kit: selectedKit,
            adicionalExtra: false,
            pagamento: 'pix',
            subtotal: prodTot,
            descontoPix: descPix,
            total: Math.max(0, prodTot + freteVal - descPix),
            freteNome: selectedShip.title,
            freteValor: freteVal,
            cliente: { nome: nome.trim(), email: email.trim(), telefone, cpf },
            endereco: {
              cep,
              rua: rua.trim(),
              numero: numero.trim(),
              complemento: complemento.trim(),
              bairro: bairro.trim(),
              cidade: cidade.trim(),
              estado: estado.trim().toUpperCase(),
            },
          };
          onOrderCreated(order);
          setCreatedOrder(order);
          setSubmitting(false);
          setPollingPix(false);
          setStep(4);
          onNotify(`Pedido ${code} confirmado!`);
        }
      } catch {
        // Keep polling quietly
      }
    }, 4000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, pollingPix, gatewayTxId, step, isDemoMode]);

  if (!isOpen) return null;

  const selectedShipping =
    SHIPPING_METHODS.find((m) => m.id === shippingId) ?? SHIPPING_METHODS[0];

  const produtosTotal = selectedKit.preco;
  const freteValor = selectedShipping.priceRaw;
  const subtotalComFrete = produtosTotal + freteValor;
  const descontoPix =
    step === 3 && paymentMethod === 'pix' ? produtosTotal * 0.05 : 0;
  const totalFinal = Math.max(0, subtotalComFrete - descontoPix);

  // Reference 5x installment matching exact checkout config (17% factor -> R$ 89,90 = 5x R$ 21,04)
  const fiveXValue = (subtotalComFrete * (1 + CHECKOUT_INSTALLMENTS[4].tax / 100)) / 5;
  const pixPayload = realPixCode || generatePixCode(previewOrderCode, totalFinal);

  const finalizeOrderState = (code: string) => {
    const order: OrderRecord = {
      codigo: code,
      criadoEm: new Date().toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      statusEtapa: 1,
      kit: selectedKit,
      adicionalExtra: false,
      pagamento: paymentMethod,
      parcelas: paymentMethod === 'cartao' ? parcelas : undefined,
      subtotal: produtosTotal,
      descontoPix,
      total: totalFinal,
      freteNome: selectedShipping.title,
      freteValor,
      cliente: {
        nome: nome.trim(),
        email: email.trim(),
        telefone,
        cpf,
      },
      endereco: {
        cep,
        rua: rua.trim(),
        numero: numero.trim(),
        complemento: complemento.trim(),
        bairro: bairro.trim(),
        cidade: cidade.trim(),
        estado: estado.trim().toUpperCase(),
      },
    };
    onOrderCreated(order);
    setCreatedOrder(order);
    setSubmitting(false);
    setPollingPix(false);
    setStep(4);
    onNotify(`Pedido ${code} confirmado!`);
  };

  const detectCardBrand = (num: string): string => {
    const clean = num.replace(/\D/g, '');
    if (clean.startsWith('4')) return 'VISA';
    if (/^5[1-5]/.test(clean)) return 'Mastercard';
    if (/^3[47]/.test(clean)) return 'AMEX';
    if (/^(636368|438935|504175|451416|636297)/.test(clean)) return 'Elo';
    if (/^(606282|3841)/.test(clean)) return 'Hiper';
    return '';
  };

  const handleCepChange = async (value: string) => {
    const masked = maskCEP(value);
    setCep(masked);
    setErrors((prev) => ({ ...prev, cep: '' }));

    const digits = masked.replace(/\D/g, '');
    if (digits.length === 8) {
      setCepLoading(true);
      try {
        const res = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
        if (res.ok) {
          const data = await res.json();
          if (!data.erro) {
            setRua(data.logradouro || '');
            setBairro(data.bairro || '');
            setCidade(data.localidade || '');
            setEstado(data.uf || '');
            setErrors((prev) => ({
              ...prev,
              rua: '',
              bairro: '',
              cidade: '',
              estado: '',
            }));
          }
        }
      } catch {
        // Silent fallback: manual address input stays enabled
      } finally {
        setCepLoading(false);
      }
    }
  };

  const validateStep1 = (): boolean => {
    const next: Record<string, string> = {};
    if (nome.trim().length < 3) next.nome = 'Informe seu nome completo.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      next.email = 'Informe um e-mail válido.';
    if (cpf.replace(/\D/g, '').length < 11)
      next.cpf = 'Informe um CPF com 11 dígitos.';
    if (telefone.replace(/\D/g, '').length < 10)
      next.telefone = 'Informe um celular/WhatsApp válido.';

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const validateStep2 = (): boolean => {
    const next: Record<string, string> = {};
    if (cep.replace(/\D/g, '').length < 8) next.cep = 'Informe um CEP válido.';
    if (rua.trim().length < 2) next.rua = 'Informe a rua ou avenida.';
    if (numero.trim().length < 1) next.numero = 'Informe o número.';
    if (bairro.trim().length < 2) next.bairro = 'Informe o bairro.';
    if (cidade.trim().length < 2) next.cidade = 'Informe a cidade.';
    if (estado.trim().length < 2) next.estado = 'UF obrigatória.';

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const validateStep3 = (): boolean => {
    if (paymentMethod !== 'cartao') return true;
    const next: Record<string, string> = {};
    if (cardNumber.replace(/\D/g, '').length < 13)
      next.cardNumber = 'Número do cartão inválido.';
    if (cardName.trim().length < 3)
      next.cardName = 'Informe o nome impresso no cartão.';
    if (cardExpiry.replace(/\D/g, '').length < 4)
      next.cardExpiry = 'Validade inválida (MM/AA).';
    if (cardCvv.replace(/\D/g, '').length < 3) next.cardCvv = 'CVV inválido.';

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleGoToDelivery = () => {
    if (validateStep1()) setStep(2);
  };

  const handleGoToPayment = () => {
    if (validateStep2()) setStep(3);
  };

  const handleFinalizeOrder = async () => {
    if (!validateStep3()) return;
    setPaymentError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/public/payment', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          orderCode: previewOrderCode,
          kitKey: selectedKit.chave,
          shippingId: selectedShipping.id,
          paymentMethod,
          customer: {
            nome: nome.trim(),
            email: email.trim(),
            cpf,
            telefone,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPaymentError(data.error || 'Não foi possível iniciar o pagamento.');
        setSubmitting(false);
        return;
      }

      if (data.provider) setGatewayProvider(data.provider);
      setIsDemoMode(Boolean(data.demoMode));

      if (paymentMethod === 'pix' && !data.demoMode && data.pixCode) {
        setRealPixCode(data.pixCode);
        setGatewayTxId(data.transactionId);
        setPollingPix(true);
        setSubmitting(false);
        onNotify('QR Code Pix gerado! Aguardando pagamento...');
        return;
      }

      // Demo mode or card confirmation
      finalizeOrderState(data.orderCode || previewOrderCode);
    } catch {
      // Offline/local fallback
      finalizeOrderState(previewOrderCode);
    }
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    onNotify(`${label} copiado!`);
  };

  const resetAndClose = () => {
    setPollingPix(false);
    setPaymentError(null);
    if (step === 4) {
      setStep(1);
      setCreatedOrder(null);
      setRealPixCode(null);
      setGatewayTxId(null);
      setPreviewOrderCode(generateOrderCode());
    }
    onClose();
  };

  const cardBrand = detectCardBrand(cardNumber);

  return (
    <div
      className="fixed inset-0 z-50 bg-white overflow-y-auto flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label="Finalizar Compra | Candy Brush"
    >
      {/* Top Checkout Header */}
      <header className="bg-white border-b border-neutral-100 shrink-0">
        <div className="mx-auto max-w-[81.5rem] px-4 py-4 lg:py-5 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
          {/* Left: Back to store */}
          <div className="flex items-center">
            <button
              type="button"
              onClick={resetAndClose}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#6B7280] hover:text-[#963F68] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Voltar</span>
            </button>
          </div>

          {/* Center: Brand Logo (rounded C square + Candy Brush) */}
          <button
            type="button"
            onClick={resetAndClose}
            className="flex items-center gap-2.5 focus-visible:outline-none"
            aria-label="Candy Brush — voltar para a loja"
          >
            <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#963F68] text-white font-display font-extrabold text-xl sm:text-2xl flex items-center justify-center shadow-sm">
              C
            </span>
            <span className="font-display font-bold text-lg sm:text-xl text-[#963F68] tracking-tight whitespace-nowrap">
              Candy Brush
            </span>
          </button>

          {/* Right: 100% Secure Badge */}
          <div className="flex justify-end">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-[18px] h-[18px] lg:w-5 lg:h-5 text-[#6B7280] shrink-0" />
              <span className="flex flex-col whitespace-nowrap text-[9px] lg:text-[11px] uppercase leading-[11px] lg:leading-[14px] tracking-[0.03em] text-[#333333]">
                <b className="font-bold">Pagamento</b>
                <span className="font-normal">100% seguro</span>
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Plum Notice Bar */}
      <div className="w-full bg-[#963F68] text-white shrink-0">
        <div className="mx-auto max-w-7xl px-4 py-2.5 md:py-3 text-[12px] md:text-[13px] text-center">
          <p>
            🚚 <strong>Você ganhou FRETE GRÁTIS</strong> + <u>Brinde exclusivo</u> hoje!
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 w-full bg-[#FFFFFF]">
        <div className="mx-auto max-w-[74rem] px-4 py-6 lg:py-10">
          {step === 4 && createdOrder ? (
            /* Confirmation View */
            <div className="max-w-lg mx-auto rounded-lg border border-[#E2E8F0] bg-white p-6 sm:p-8 text-center space-y-5">
              <div className="w-16 h-16 rounded-full bg-[#ECFDF5] text-[#10B981] flex items-center justify-center mx-auto">
                <PackageCheck className="w-8 h-8" />
              </div>

              <div className="space-y-1.5">
                <h2 className="font-display text-2xl font-bold text-[#0F172A]">
                  Pedido confirmado!
                </h2>
                <p className="text-sm text-[#475569]">
                  Obrigado, <strong className="text-[#0F172A]">{createdOrder.cliente.nome.split(' ')[0]}</strong>. Enviamos a confirmação para{' '}
                  <span className="font-medium text-[#0F172A]">{createdOrder.cliente.email}</span>.
                </p>
              </div>

              <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-4 flex items-center justify-between gap-3">
                <div className="text-left">
                  <div className="text-xs text-[#64748B]">Código do pedido</div>
                  <div className="font-display font-bold text-xl text-[#963F68] tabular-nums">
                    {createdOrder.codigo}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(createdOrder.codigo, 'Código do pedido')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#E2E8F0] text-xs font-semibold text-[#0F172A] hover:border-[#963F68] transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copiar
                </button>
              </div>

              <div className="rounded-lg border border-[#E2E8F0] divide-y divide-[#F1F5F9] text-left text-sm">
                <div className="p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-[#0F172A]">
                      {createdOrder.kit.nome}
                    </div>
                    <div className="text-xs text-[#64748B]">
                      {createdOrder.freteNome} · + Pente de limpeza (Brinde)
                    </div>
                  </div>
                  <span className="font-semibold tabular-nums">
                    {formatBRL(createdOrder.subtotal)}
                  </span>
                </div>
                {createdOrder.freteValor ? (
                  <div className="p-3.5 flex items-center justify-between text-[#475569]">
                    <span>Frete</span>
                    <span className="tabular-nums font-medium">
                      {formatBRL(createdOrder.freteValor)}
                    </span>
                  </div>
                ) : (
                  <div className="p-3.5 flex items-center justify-between text-[#10B981]">
                    <span>Frete</span>
                    <span className="font-semibold">Grátis</span>
                  </div>
                )}
                {createdOrder.descontoPix > 0 && (
                  <div className="p-3.5 flex items-center justify-between text-[#10B981]">
                    <span>Desconto Pix (5%)</span>
                    <span className="font-semibold tabular-nums">
                      -{formatBRL(createdOrder.descontoPix)}
                    </span>
                  </div>
                )}
                <div className="p-3.5 flex items-center justify-between bg-[#F8FAFC]">
                  <span className="font-bold text-[#0F172A]">Total</span>
                  <span className="font-display font-bold text-lg text-[#963F68] tabular-nums">
                    {formatBRL(createdOrder.total)}
                  </span>
                </div>
                <div className="p-3.5 text-xs text-[#64748B] space-y-1">
                  <div className="font-semibold text-[#0F172A]">Entrega</div>
                  <div>
                    {createdOrder.endereco.rua}, {createdOrder.endereco.numero}
                    {createdOrder.endereco.complemento
                      ? ` - ${createdOrder.endereco.complemento}`
                      : ''}
                  </div>
                  <div>
                    {createdOrder.endereco.bairro} · {createdOrder.endereco.cidade}/
                    {createdOrder.endereco.estado} · CEP {createdOrder.endereco.cep}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const code = createdOrder.codigo;
                    resetAndClose();
                    onOpenTracking(code);
                  }}
                  className="w-full py-3.5 px-4 rounded-lg bg-[#963F68] hover:bg-[#7D3155] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <Truck className="w-4 h-4" />
                  Rastrear meu pedido
                </button>
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="w-full py-3 px-4 rounded-lg border border-[#E2E8F0] text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
                >
                  Voltar para a loja
                </button>
              </div>
            </div>
          ) : (
            /* Exact 3-Column Checkout Grid */
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
              {/* COLUMN 1: Step 1 (Identificação) + Step 2 (Entrega) */}
              <div className="space-y-4">
                {/* Step 1 Card */}
                <section className="rounded-lg border border-[#E2E8F0] bg-white p-5">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2.5">
                      <StepBadge number={1} active={step === 1} completed={step > 1} />
                      <h2 className="text-[16px] font-semibold text-[#0F172A]">
                        Identificação
                      </h2>
                    </div>
                    <span className="text-xs text-[#64748B]">1 de 3</span>
                  </div>

                  {step === 1 ? (
                    <div className="mt-1 space-y-3.5">
                      <p className="text-[13px] text-[#475569] mb-3">
                        Preencha seus dados para envio do pedido.
                      </p>

                      <div>
                        <label className="block text-[13px] font-medium text-[#0F172A] mb-1">
                          Nome completo
                        </label>
                        <input
                          type="text"
                          value={nome}
                          onChange={(e) => {
                            setNome(e.target.value);
                            setErrors((p) => ({ ...p, nome: '' }));
                          }}
                          placeholder="Digite seu nome completo"
                          className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#963F68] focus:ring-2 focus:ring-[#963F68]/15"
                        />
                        {errors.nome && (
                          <p className="text-xs text-red-600 mt-1">{errors.nome}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-[13px] font-medium text-[#0F172A] mb-1">
                          E-mail
                        </label>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            setErrors((p) => ({ ...p, email: '' }));
                          }}
                          placeholder="Digite seu e-mail"
                          className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#963F68] focus:ring-2 focus:ring-[#963F68]/15"
                        />
                        {errors.email && (
                          <p className="text-xs text-red-600 mt-1">{errors.email}</p>
                        )}
                      </div>

                      <div className="max-w-[230px]">
                        <label className="block text-[13px] font-medium text-[#0F172A] mb-1">
                          CPF
                        </label>
                        <input
                          type="text"
                          value={cpf}
                          onChange={(e) => {
                            setCpf(maskCPF(e.target.value));
                            setErrors((p) => ({ ...p, cpf: '' }));
                          }}
                          placeholder="000.000.000-00"
                          className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm tabular-nums text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#963F68] focus:ring-2 focus:ring-[#963F68]/15"
                        />
                        {errors.cpf && (
                          <p className="text-xs text-red-600 mt-1">{errors.cpf}</p>
                        )}
                      </div>

                      <div className="max-w-[230px]">
                        <label className="block text-[13px] font-medium text-[#0F172A] mb-1">
                          Celular/WhatsApp
                        </label>
                        <input
                          type="tel"
                          value={telefone}
                          onChange={(e) => {
                            setTelefone(maskPhone(e.target.value));
                            setErrors((p) => ({ ...p, telefone: '' }));
                          }}
                          placeholder="(00) 00000-0000"
                          className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm tabular-nums text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#963F68] focus:ring-2 focus:ring-[#963F68]/15"
                        />
                        {errors.telefone && (
                          <p className="text-xs text-red-600 mt-1">{errors.telefone}</p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={handleGoToDelivery}
                        className="w-full mt-2 py-3 px-4 rounded-lg bg-[#963F68] hover:bg-[#7D3155] text-white text-sm font-semibold transition-colors"
                      >
                        Ir para Entrega
                      </button>
                    </div>
                  ) : (
                    <div className="mt-3 pt-3 border-t border-[#F1F5F9] flex items-start justify-between gap-3 text-xs text-[#475569]">
                      <div className="space-y-0.5">
                        <div className="font-semibold text-[#0F172A]">{nome}</div>
                        <div>{email}</div>
                        <div className="tabular-nums">
                          {cpf} · {telefone}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="inline-flex items-center gap-1 text-[#963F68] font-semibold hover:underline shrink-0"
                      >
                        <Pencil className="w-3 h-3" />
                        Editar
                      </button>
                    </div>
                  )}
                </section>

                {/* Step 2 Card (Entrega) */}
                <section
                  className={`rounded-lg border p-5 transition-colors ${
                    step >= 2
                      ? 'border-[#E2E8F0] bg-white'
                      : 'border-[#F1F5F9] bg-[#F8FAFC]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2.5">
                      <StepBadge number={2} active={step === 2} completed={step > 2} />
                      <h2
                        className={`text-[16px] font-semibold ${
                          step >= 2 ? 'text-[#0F172A]' : 'text-[#9CA3AF]'
                        }`}
                      >
                        Entrega
                      </h2>
                    </div>
                    <span className="text-xs text-[#64748B]">2 de 3</span>
                  </div>

                  {step < 2 && (
                    <p className="text-[13px] text-[#64748B] mt-1">
                      Preencha seus dados para continuar
                    </p>
                  )}

                  {step === 2 && (
                    <div className="mt-3 space-y-3.5">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[13px] font-medium text-[#0F172A] mb-1">
                            CEP
                          </label>
                          <div className="relative">
                            <input
                              type="text"
                              value={cep}
                              onChange={(e) => handleCepChange(e.target.value)}
                              placeholder="00000-000"
                              className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm tabular-nums focus:outline-none focus:border-[#963F68] focus:ring-2 focus:ring-[#963F68]/15"
                            />
                            {cepLoading && (
                              <Loader2 className="w-4 h-4 animate-spin text-[#963F68] absolute right-3 top-3" />
                            )}
                          </div>
                          {errors.cep && (
                            <p className="text-xs text-red-600 mt-1">{errors.cep}</p>
                          )}
                        </div>
                        <div>
                          <label className="block text-[13px] font-medium text-[#0F172A] mb-1">
                            Número
                          </label>
                          <input
                            type="text"
                            value={numero}
                            onChange={(e) => {
                              setNumero(e.target.value);
                              setErrors((p) => ({ ...p, numero: '' }));
                            }}
                            placeholder="123"
                            className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#963F68] focus:ring-2 focus:ring-[#963F68]/15"
                          />
                          {errors.numero && (
                            <p className="text-xs text-red-600 mt-1">{errors.numero}</p>
                          )}
                        </div>
                      </div>

                      <div>
                        <label className="block text-[13px] font-medium text-[#0F172A] mb-1">
                          Endereço
                        </label>
                        <input
                          type="text"
                          value={rua}
                          onChange={(e) => {
                            setRua(e.target.value);
                            setErrors((p) => ({ ...p, rua: '' }));
                          }}
                          placeholder="Rua, Avenida..."
                          className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#963F68] focus:ring-2 focus:ring-[#963F68]/15"
                        />
                        {errors.rua && (
                          <p className="text-xs text-red-600 mt-1">{errors.rua}</p>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[13px] font-medium text-[#0F172A] mb-1">
                            Bairro
                          </label>
                          <input
                            type="text"
                            value={bairro}
                            onChange={(e) => {
                              setBairro(e.target.value);
                              setErrors((p) => ({ ...p, bairro: '' }));
                            }}
                            placeholder="Bairro"
                            className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#963F68] focus:ring-2 focus:ring-[#963F68]/15"
                          />
                          {errors.bairro && (
                            <p className="text-xs text-red-600 mt-1">{errors.bairro}</p>
                          )}
                        </div>
                        <div>
                          <label className="block text-[13px] font-medium text-[#0F172A] mb-1">
                            Complemento
                          </label>
                          <input
                            type="text"
                            value={complemento}
                            onChange={(e) => setComplemento(e.target.value)}
                            placeholder="Apto, bloco..."
                            className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#963F68] focus:ring-2 focus:ring-[#963F68]/15"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        <div className="col-span-2">
                          <label className="block text-[13px] font-medium text-[#0F172A] mb-1">
                            Cidade
                          </label>
                          <input
                            type="text"
                            value={cidade}
                            onChange={(e) => {
                              setCidade(e.target.value);
                              setErrors((p) => ({ ...p, cidade: '' }));
                            }}
                            placeholder="Cidade"
                            className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#963F68] focus:ring-2 focus:ring-[#963F68]/15"
                          />
                          {errors.cidade && (
                            <p className="text-xs text-red-600 mt-1">{errors.cidade}</p>
                          )}
                        </div>
                        <div>
                          <label className="block text-[13px] font-medium text-[#0F172A] mb-1">
                            UF
                          </label>
                          <input
                            type="text"
                            maxLength={2}
                            value={estado}
                            onChange={(e) => {
                              setEstado(e.target.value.toUpperCase());
                              setErrors((p) => ({ ...p, estado: '' }));
                            }}
                            placeholder="SP"
                            className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm uppercase focus:outline-none focus:border-[#963F68] focus:ring-2 focus:ring-[#963F68]/15"
                          />
                          {errors.estado && (
                            <p className="text-xs text-red-600 mt-1">{errors.estado}</p>
                          )}
                        </div>
                      </div>

                      {/* Exact Shipping Options from HTML config */}
                      <div className="pt-2 space-y-2">
                        <div className="text-[13px] font-semibold text-[#0F172A]">
                          Escolha o frete
                        </div>
                        {SHIPPING_METHODS.map((method) => {
                          const isSelected = shippingId === method.id;
                          return (
                            <button
                              key={method.id}
                              type="button"
                              onClick={() => setShippingId(method.id)}
                              className={`w-full text-left rounded-lg border p-3 flex items-center justify-between gap-2 transition-all ${
                                isSelected
                                  ? 'border-2 border-[#2B6FFF] bg-[#F5F8FF]'
                                  : 'border-[#E2E8F0] hover:border-[#CBD5E1] bg-white'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                  className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                                    isSelected
                                      ? 'border-[#2B6FFF]'
                                      : 'border-[#CBD5E1]'
                                  }`}
                                >
                                  {isSelected && (
                                    <span className="w-2 h-2 rounded-full bg-[#2B6FFF]" />
                                  )}
                                </span>
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-[#0F172A] flex items-center gap-1.5">
                                    {method.id === 'full' && (
                                      <Zap className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                                    )}
                                    <span className="truncate">{method.title}</span>
                                  </div>
                                  <div className="text-[11px] text-[#64748B]">
                                    {method.turnaround}
                                  </div>
                                </div>
                              </div>
                              <span
                                className={`text-xs font-bold tabular-nums shrink-0 ${
                                  method.priceRaw === 0
                                    ? 'text-[#10B981]'
                                    : 'text-[#0F172A]'
                                }`}
                              >
                                {method.priceRaw === 0
                                  ? 'Grátis'
                                  : formatBRL(method.priceRaw)}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={handleGoToPayment}
                        className="w-full mt-2 py-3 px-4 rounded-lg bg-[#963F68] hover:bg-[#7D3155] text-white text-sm font-semibold transition-colors"
                      >
                        Ir para Pagamento
                      </button>
                    </div>
                  )}

                  {step > 2 && (
                    <div className="mt-3 pt-3 border-t border-[#F1F5F9] flex items-start justify-between gap-3 text-xs text-[#475569]">
                      <div className="space-y-0.5">
                        <div className="font-semibold text-[#0F172A]">
                          {rua}, {numero}
                          {complemento ? ` - ${complemento}` : ''}
                        </div>
                        <div>
                          {bairro} · {cidade}/{estado} · {cep}
                        </div>
                        <div className="text-[#963F68] font-medium">
                          {selectedShipping.title} ({selectedShipping.priceRaw === 0 ? 'Grátis' : formatBRL(selectedShipping.priceRaw)})
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="inline-flex items-center gap-1 text-[#963F68] font-semibold hover:underline shrink-0"
                      >
                        <Pencil className="w-3 h-3" />
                        Editar
                      </button>
                    </div>
                  )}
                </section>
              </div>

              {/* COLUMN 2: Step 3 (Pagamento) */}
              <div>
                <section
                  className={`rounded-lg border p-5 transition-colors ${
                    step === 3
                      ? 'border-[#E2E8F0] bg-white'
                      : 'border-[#F1F5F9] bg-[#F8FAFC]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2.5">
                      <StepBadge number={3} active={step === 3} completed={false} />
                      <h2
                        className={`text-[16px] font-semibold ${
                          step === 3 ? 'text-[#0F172A]' : 'text-[#9CA3AF]'
                        }`}
                      >
                        Pagamento
                      </h2>
                    </div>
                    <span className="text-xs text-[#64748B]">3 de 3</span>
                  </div>

                  {step < 3 ? (
                    <p className="text-[13px] text-[#64748B] mt-1">
                      Preencha os dados de entrega para continuar
                    </p>
                  ) : (
                    <div className="mt-3 space-y-4">
                      {/* Method Selection: Pix first + Cartão de crédito */}
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('pix')}
                          className={`p-3 rounded-lg border text-center transition-all flex flex-col items-center gap-1 ${
                            paymentMethod === 'pix'
                              ? 'border-2 border-[#963F68] bg-[#FCF8FA] text-[#963F68]'
                              : 'border-[#E2E8F0] text-[#475569] hover:border-[#CBD5E1]'
                          }`}
                        >
                          <QrCode className="w-5 h-5" />
                          <span className="text-xs font-bold">Pix</span>
                          <span className="text-[10px] text-[#10B981] font-semibold">
                            5% de desconto
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('cartao')}
                          className={`p-3 rounded-lg border text-center transition-all flex flex-col items-center gap-1 ${
                            paymentMethod === 'cartao'
                              ? 'border-2 border-[#963F68] bg-[#FCF8FA] text-[#963F68]'
                              : 'border-[#E2E8F0] text-[#475569] hover:border-[#CBD5E1]'
                          }`}
                        >
                          <CreditCard className="w-5 h-5" />
                          <span className="text-xs font-bold">Cartão de crédito</span>
                          <span className="text-[10px] text-[#64748B]">até 5x</span>
                        </button>
                      </div>

                      {paymentMethod === 'pix' ? (
                        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 flex flex-col items-center text-center space-y-3">
                          <FakeQRCode seed={pixPayload} />
                          <div className="space-y-1">
                            <div className="text-sm font-semibold text-[#0F172A]">
                              Aprovação imediata via Pix
                            </div>
                            <p className="text-xs text-[#475569]">
                              Economize{' '}
                              <strong className="text-[#10B981] tabular-nums">
                                {formatBRL(descontoPix)}
                              </strong>{' '}
                              neste pedido.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopy(pixPayload, 'Código Pix')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:border-[#963F68] transition-colors"
                          >
                            <Copy className="w-3.5 h-3.5 text-[#963F68]" />
                            Copiar código Pix
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <div>
                            <label className="block text-[13px] font-medium text-[#0F172A] mb-1">
                              Número do cartão
                            </label>
                            <div className="relative">
                              <input
                                type="text"
                                value={cardNumber}
                                onChange={(e) => {
                                  setCardNumber(maskCardNumber(e.target.value));
                                  setErrors((p) => ({ ...p, cardNumber: '' }));
                                }}
                                placeholder="0000 0000 0000 0000"
                                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm tabular-nums focus:outline-none focus:border-[#963F68]"
                              />
                              {cardBrand && (
                                <span className="absolute right-3 top-2.5 text-xs font-bold text-[#963F68]">
                                  {cardBrand}
                                </span>
                              )}
                            </div>
                            {errors.cardNumber && (
                              <p className="text-xs text-red-600 mt-1">{errors.cardNumber}</p>
                            )}
                          </div>

                          <div>
                            <label className="block text-[13px] font-medium text-[#0F172A] mb-1">
                              Nome impresso no cartão
                            </label>
                            <input
                              type="text"
                              value={cardName}
                              onChange={(e) => {
                                setCardName(e.target.value.toUpperCase());
                                setErrors((p) => ({ ...p, cardName: '' }));
                              }}
                              placeholder="MARIA S SILVA"
                              className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm uppercase focus:outline-none focus:border-[#963F68]"
                            />
                            {errors.cardName && (
                              <p className="text-xs text-red-600 mt-1">{errors.cardName}</p>
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[13px] font-medium text-[#0F172A] mb-1">
                                Validade
                              </label>
                              <input
                                type="text"
                                value={cardExpiry}
                                onChange={(e) => {
                                  setCardExpiry(maskExpiry(e.target.value));
                                  setErrors((p) => ({ ...p, cardExpiry: '' }));
                                }}
                                placeholder="MM/AA"
                                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm tabular-nums focus:outline-none focus:border-[#963F68]"
                              />
                              {errors.cardExpiry && (
                                <p className="text-xs text-red-600 mt-1">{errors.cardExpiry}</p>
                              )}
                            </div>
                            <div>
                              <label className="block text-[13px] font-medium text-[#0F172A] mb-1">
                                CVV
                              </label>
                              <input
                                type="text"
                                maxLength={4}
                                value={cardCvv}
                                onChange={(e) => {
                                  setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4));
                                  setErrors((p) => ({ ...p, cardCvv: '' }));
                                }}
                                placeholder="123"
                                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm tabular-nums focus:outline-none focus:border-[#963F68]"
                              />
                              {errors.cardCvv && (
                                <p className="text-xs text-red-600 mt-1">{errors.cardCvv}</p>
                              )}
                            </div>
                          </div>

                          <div>
                            <label className="block text-[13px] font-medium text-[#0F172A] mb-1">
                              Parcelas
                            </label>
                            <select
                              value={parcelas}
                              onChange={(e) => setParcelas(Number(e.target.value))}
                              className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm bg-white focus:outline-none focus:border-[#963F68]"
                            >
                              {CHECKOUT_INSTALLMENTS.map(({ key, tax }) => {
                                const val = (subtotalComFrete * (1 + tax / 100)) / key;
                                return (
                                  <option key={key} value={key}>
                                    {key}x de {formatBRL(val)}
                                  </option>
                                );
                              })}
                            </select>
                          </div>
                        </div>
                      )}

                      {paymentError && (
                        <p className="text-xs font-medium text-red-600 text-center bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                          {paymentError}
                        </p>
                      )}

                      {pollingPix && (
                        <div className="text-xs font-medium text-[#963F68] text-center bg-[#FCF8FA] border border-[#EEDAE3] rounded-lg px-3 py-2 flex items-center justify-center gap-2">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Aguardando confirmação automática do Pix...
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleFinalizeOrder}
                        className="w-full py-3.5 px-4 rounded-lg bg-[#963F68] hover:bg-[#7D3155] disabled:opacity-70 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Processando...
                          </>
                        ) : (
                          <span>
                            {pollingPix ? 'Gerar novo Pix' : 'Finalizar Compra'}
                          </span>
                        )}
                      </button>

                      <p className="text-[11px] text-[#64748B] text-center leading-relaxed">
                        {isDemoMode
                          ? 'Simulação demonstrativa: nenhum valor real será cobrado.'
                          : `Pagamento processado com segurança via ${gatewayProvider.toUpperCase()}.`}
                      </p>
                    </div>
                  )}
                </section>
              </div>

              {/* COLUMN 3: Resumo do pedido + 3 Trust Cards */}
              <div className="space-y-4">
                {/* Summary Card */}
                <section className="rounded-lg border border-[#E2E8F0] bg-white p-5 space-y-4">
                  <h2 className="text-[15px] font-bold text-[#0F172A]">
                    Resumo do pedido ({selectedKit.quantidade})
                  </h2>

                  {/* Main Product Box */}
                  <div className="rounded-lg bg-[#F4F5F7] p-3 flex items-start gap-3">
                    <div className="relative shrink-0">
                      <div className="w-12 h-12 rounded-md overflow-hidden bg-white border border-neutral-200">
                        <SafeImage
                          src={IMAGES.principal}
                          alt="Escova desembaraçadora rosa com borrifador integrado"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#334155] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                        {selectedKit.quantidade}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-medium text-[#0F172A] leading-snug">
                          Escova desembaraçadora rosa com borrifador integrado
                        </p>
                        <span className="text-xs font-semibold text-[#0F172A] tabular-nums shrink-0">
                          {formatBRL(selectedKit.preco)}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#64748B] mt-0.5">
                        {selectedKit.quantidade}{' '}
                        {selectedKit.quantidade === 1 ? 'unidade' : 'unidades'}
                      </div>
                    </div>
                  </div>

                  {/* Subtle Kit Quick Switcher */}
                  <div className="grid grid-cols-3 gap-1.5">
                    {OFERTAS.map((kit) => (
                      <button
                        key={kit.chave}
                        type="button"
                        onClick={() => onSelectKit(kit)}
                        className={`py-1.5 px-2 rounded-md text-[11px] font-semibold transition-colors tabular-nums ${
                          selectedKit.chave === kit.chave
                            ? 'bg-[#963F68] text-white'
                            : 'bg-[#F8FAFC] border border-[#E2E8F0] text-[#475569] hover:border-[#963F68]'
                        }`}
                      >
                        {kit.quantidade} un.
                      </button>
                    ))}
                  </div>

                  {/* Free Gift Bar & Dashed Card */}
                  <div className="space-y-2.5 pt-1">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
                      <Gift className="w-3.5 h-3.5 text-[#EF4444]" />
                      <span>Você ganhou um brinde</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#10B981]" />
                    <div className="rounded-lg border border-dashed border-[#6EE7B7] bg-[#F8FFFC] p-3 flex items-center gap-3">
                      <div className="w-11 h-11 rounded-md overflow-hidden bg-white border border-neutral-100 shrink-0">
                        <SafeImage
                          src={IMAGES.penteBrinde}
                          alt="Pente de limpeza para escova Candy Brush"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-[#0F172A] truncate">
                            Pente de limpeza para escova...
                          </span>
                          <span className="rounded bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] text-[10px] font-semibold px-2 py-0.5 shrink-0">
                            Brinde
                          </span>
                        </div>
                        <div className="text-[11px] text-[#64748B] mt-0.5">Único</div>
                      </div>
                    </div>
                  </div>

                  {/* Totals */}
                  <div className="space-y-2 pt-2 border-t border-[#F1F5F9] text-sm">
                    <div className="flex items-center justify-between text-[#475569]">
                      <span>Produtos</span>
                      <span className="font-medium text-[#0F172A] tabular-nums">
                        {formatBRL(produtosTotal)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[#475569]">
                      <span>Frete</span>
                      <span
                        className={`font-semibold tabular-nums ${
                          freteValor === 0 ? 'text-[#10B981]' : 'text-[#0F172A]'
                        }`}
                      >
                        {freteValor === 0 ? 'Grátis' : formatBRL(freteValor)}
                      </span>
                    </div>
                    {descontoPix > 0 && (
                      <div className="flex items-center justify-between text-[#10B981]">
                        <span>Desconto Pix (5%)</span>
                        <span className="font-semibold tabular-nums">
                          -{formatBRL(descontoPix)}
                        </span>
                      </div>
                    )}
                    <div className="flex items-start justify-between pt-2 border-t border-[#F1F5F9]">
                      <span className="font-bold text-[#0F172A]">Total</span>
                      <div className="text-right">
                        <div className="font-bold text-[#0F172A] tabular-nums">
                          {formatBRL(totalFinal)}
                        </div>
                        <div className="text-[11px] text-[#64748B] tabular-nums">
                          ou 5x de {formatBRL(fiveXValue)}
                        </div>
                      </div>
                    </div>
                  </div>
                </section>

                {/* 3 Trust Cards Matching Screenshot */}
                <section className="rounded-lg border border-[#E2E8F0] bg-white p-5 space-y-5">
                  <div className="flex items-start gap-3.5">
                    <div className="w-12 h-12 rounded-full bg-[#0A0A0A] text-white flex flex-col items-center justify-center shrink-0">
                      <Truck className="w-5 h-5" />
                      <span className="text-[7px] font-bold leading-none mt-0.5">
                        Correios
                      </span>
                    </div>
                    <div>
                      <FiveStars />
                      <h3 className="text-xs font-bold text-[#0F172A]">
                        Envio Com Código De Rastreio
                      </h3>
                      <p className="text-xs text-[#475569] leading-relaxed mt-0.5">
                        Acompanhe sua entrega em cada etapa até a chegada.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="w-12 h-12 rounded-full border-2 border-[#0F172A] bg-white text-[#0F172A] flex items-center justify-center shrink-0">
                      <Package className="w-6 h-6" />
                    </div>
                    <div>
                      <FiveStars />
                      <h3 className="text-xs font-bold text-[#0F172A]">
                        Devolução Facilitada
                      </h3>
                      <p className="text-xs text-[#475569] leading-relaxed mt-0.5">
                        30 dias para troca ou devolução de forma simples, rápida e segura.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#FCD34D] via-[#B45309] to-[#1C1917] text-white flex flex-col items-center justify-center shrink-0 border-2 border-[#FDE68A]">
                      <Award className="w-4 h-4" />
                      <span className="text-[8px] font-extrabold leading-none">100%</span>
                    </div>
                    <div>
                      <FiveStars />
                      <h3 className="text-xs font-bold text-[#0F172A]">
                        Compra 100% Segura
                      </h3>
                      <p className="text-xs text-[#475569] leading-relaxed mt-0.5">
                        Seus dados protegidos durante toda a finalização da compra.
                      </p>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Plum Checkout Footer */}
      <footer className="shrink-0 bg-[#963F68] text-white px-5 py-8 lg:py-10 mt-6">
        <div className="mx-auto max-w-[560px] flex flex-col items-center text-center">
          <p className="text-[11px] font-medium uppercase leading-4 tracking-wide">
            Formas de pagamento
          </p>
          <CheckoutFooterPaymentIcons />

          <div className="mt-5 flex items-center gap-2 text-left">
            <ShieldCheck className="w-5 h-5 shrink-0" />
            <span className="text-[11px] uppercase leading-[13px]">
              <b className="font-semibold">Pagamento</b>
              <br />
              100% seguro
            </span>
          </div>

          <hr className="mt-5 w-full border-0 border-t border-white/15" />

          <div className="flex flex-col gap-1 text-xs leading-[18px] mt-5">
            <p className="font-medium">© 2026 Candy Brush</p>
            <p>{STORE_INFO.suporte}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
