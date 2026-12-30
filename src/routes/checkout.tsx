import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  Check,
  Gift,
  Loader2,
  Lock,
  PackageCheck,
  RefreshCw,
  ShieldCheck,
  Star,
} from "lucide-react";
import { useEffect, useState } from "react";
import { CandyFooter, CandyHeader } from "@/components/candy/CandyChrome";
import {
  DISPATCH_ORIGIN,
  SHIPPING_METHODS,
  formatBRL,
  isValidCep,
  isValidCpf,
  isValidPhone,
  loadCart,
  readTracking,
  saveCart,
  summarize,
  type ShippingMethodId,
} from "@/lib/cart";
import { storePageHead } from "@/lib/store-page-head";

export const Route = createFileRoute("/checkout")({
  head: () => storePageHead("checkout"),
  component: CandyCheckoutPage,
});

function maskCpf(v: string): string {
  const d = v.replace(/\D/g, "").slice(0, 11);
  return d
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

function maskPhone(v: string): string {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 10) return d.replace(/(\d{2})(\d)/, "($1) $2").replace(/(\d{4})(\d)/, "$1-$2");
  return d.replace(/(\d{2})(\d)/, "($1) $2").replace(/(\d{5})(\d)/, "$1-$2");
}

function maskCep(v: string): string {
  return v.replace(/\D/g, "").slice(0, 8).replace(/(\d{5})(\d)/, "$1-$2");
}

function CandyCheckoutPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [items, setItems] = useState<Array<{ id: string; qty: number }>>([{ id: "kit-1", qty: 1 }]);
  const [coupon, setCoupon] = useState<string | null>(null);
  const [shippingMethod, setShippingMethod] = useState<ShippingMethodId>("correios-gratis");

  // Passo 1 — Identificação
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [cpf, setCpf] = useState("");
  const [phone, setPhone] = useState("");

  // Passo 2 — Entrega
  const [cep, setCep] = useState("");
  const [street, setStreet] = useState("");
  const [number, setNumber] = useState("");
  const [complement, setComplement] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [cepLoading, setCepLoading] = useState(false);

  // Passo 3 — Pagamento Pix REAL (fail-closed)
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const cart = loadCart();
    if (cart.items && cart.items.length > 0) {
      setItems(cart.items);
    }
    if (cart.coupon) setCoupon(cart.coupon);
    if (cart.cep) setCep(maskCep(cart.cep));
  }, []);

  const summary = summarize(items, { coupon, cep, method: "pix", shippingMethod });

  async function lookupCep(rawCep: string) {
    const d = rawCep.replace(/\D/g, "");
    if (d.length !== 8) return;
    setCepLoading(true);
    try {
      const res = await fetch(`https://viacep.com.br/ws/${d}/json/`);
      if (res.ok) {
        const data = (await res.json()) as {
          erro?: boolean;
          logradouro?: string;
          bairro?: string;
          localidade?: string;
          uf?: string;
        };
        if (!data.erro) {
          if (data.logradouro) setStreet(data.logradouro);
          if (data.bairro) setNeighborhood(data.bairro);
          if (data.localidade) setCity(data.localidade);
          if (data.uf) setState(data.uf);
        }
      }
    } catch {
      // preenchimento manual segue liberado
    } finally {
      setCepLoading(false);
    }
  }

  function validateStep1(): boolean {
    setFormError(null);
    if (name.trim().length < 3 || !name.trim().includes(" ")) {
      setFormError("Informe seu nome completo (nome e sobrenome).");
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError("Informe um e-mail válido.");
      return false;
    }
    if (!isValidCpf(cpf)) {
      setFormError("Informe um CPF válido.");
      return false;
    }
    if (!isValidPhone(phone)) {
      setFormError("Informe um WhatsApp/celular válido com DDD.");
      return false;
    }
    return true;
  }

  function validateStep2(): boolean {
    setFormError(null);
    if (!isValidCep(cep)) {
      setFormError("Informe um CEP válido com 8 dígitos.");
      return false;
    }
    if (street.trim().length < 2) {
      setFormError("Informe o endereço (rua/avenida).");
      return false;
    }
    if (!number.trim()) {
      setFormError("Informe o número.");
      return false;
    }
    if (neighborhood.trim().length < 2) {
      setFormError("Informe o bairro.");
      return false;
    }
    if (city.trim().length < 2 || state.trim().length !== 2) {
      setFormError("Informe cidade e estado (UF com 2 letras).");
      return false;
    }
    return true;
  }

  async function handleGeneratePix() {
    if (submitting) return;
    if (!validateStep1()) {
      setStep(1);
      return;
    }
    if (!validateStep2()) {
      setStep(2);
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    const customer = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      document: cpf.replace(/\D/g, ""),
      phone: phone.replace(/\D/g, ""),
    };
    const address = {
      zipcode: cep.replace(/\D/g, ""),
      street: street.trim(),
      number: number.trim(),
      complement: complement.trim(),
      district: neighborhood.trim(),
      city: city.trim(),
      state: state.trim().toUpperCase(),
    };

    try {
      const response = await fetch("/api/public/payment", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          method: "pix",
          shippingMethod,
          items,
          coupon: coupon || undefined,
          customer,
          address,
          tracking: readTracking(),
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        error?: string;
        code?: string;
        transaction?: string;
        amount?: number;
        pix?: string;
        pixCode?: string;
        qrImage?: string;
        qrSvg?: string;
        qrCodeBase64?: string;
        expiresAt?: string | null;
        status?: string;
        provider?: string;
        contents?: Array<{
          content_id: string;
          content_type: "product";
          content_name: string;
          price: number;
          quantity: number;
        }>;
      } | null;

      const realPixCode = (payload?.pix || payload?.pixCode || "").trim();

      if (!response.ok || !payload || !realPixCode) {
        const msg =
          payload?.error ||
          `Não foi possível gerar o Pix na gateway agora (HTTP ${response.status}). Nenhum pedido foi criado.`;
        setErrorMsg(msg);
        return;
      }

      const currentCart = loadCart();
      saveCart({
        ...currentCart,
        items,
        coupon,
        cep: address.zipcode,
        pix: {
          code: payload.code || "",
          transaction: payload.transaction || null,
          amount: Number(payload.amount ?? summary.total),
          pix: realPixCode,
          ...(payload.qrImage || payload.qrCodeBase64
            ? { qrImage: payload.qrImage || payload.qrCodeBase64 || "" }
            : {}),
          ...(payload.qrSvg ? { qrSvg: payload.qrSvg } : {}),
          expiresAt: payload.expiresAt ?? new Date(Date.now() + 30 * 60_000).toISOString(),
          status: payload.status || "PENDING",
          email: customer.email,
          ...(payload.contents ? { contents: payload.contents } : {}),
          createdAt: Date.now(),
        },
      });

      void navigate({ to: "/pix-gerado" });
    } catch {
      setErrorMsg(
        "Erro de comunicação ao tentar gerar o Pix. Verifique sua conexão ou tente novamente em instantes. Nenhum pedido foi criado.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F5F7] text-[#0F172A]">
      <CandyHeader minimal />
      <div className="w-full bg-[#963F68] px-4 py-2 text-center text-xs font-medium text-white">
        Você ganhou <strong>FRETE GRÁTIS</strong> + <strong>Brinde exclusivo</strong> hoje!
      </div>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        {formError && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{formError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          {/* COLUNA 1 — Identificação + Entrega */}
          <div className="space-y-5 lg:col-span-4">
            {/* Passo 1 */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                      step > 1
                        ? "bg-[#10B981] text-white"
                        : "bg-[#0F172A] text-white"
                    }`}
                  >
                    {step > 1 ? <Check className="h-3.5 w-3.5" /> : "1"}
                  </span>
                  <h2 className="text-base font-bold">Identificação</h2>
                </div>
                <span className="text-xs text-slate-400">1 de 3</span>
              </div>

              {step === 1 ? (
                <div className="mt-4 space-y-3.5">
                  <p className="text-xs text-slate-500">
                    Preencha seus dados para envio do pedido e do rastreio.
                  </p>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Nome completo</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Digite seu nome completo"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#963F68] focus:ring-2 focus:ring-[#963F68]/15"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">E-mail</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="seu@email.com"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#963F68] focus:ring-2 focus:ring-[#963F68]/15"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">CPF</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={cpf}
                      onChange={(e) => setCpf(maskCpf(e.target.value))}
                      placeholder="000.000.000-00"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#963F68] focus:ring-2 focus:ring-[#963F68]/15"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Celular/WhatsApp</label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      value={phone}
                      onChange={(e) => setPhone(maskPhone(e.target.value))}
                      placeholder="(00) 00000-0000"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#963F68] focus:ring-2 focus:ring-[#963F68]/15"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (validateStep1()) setStep(2);
                    }}
                    className="w-full rounded-xl bg-[#963F68] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#7f3357]"
                  >
                    Ir para Entrega
                  </button>
                </div>
              ) : (
                <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
                  <div className="truncate">
                    <p className="font-semibold text-[#0F172A]">{name}</p>
                    <p className="truncate">{email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="shrink-0 font-semibold text-[#963F68] hover:underline"
                  >
                    Editar
                  </button>
                </div>
              )}
            </section>

            {/* Passo 2 */}
            <section
              className={`rounded-2xl border p-5 shadow-xs ${
                step >= 2 ? "border-slate-200 bg-white" : "border-slate-200/70 bg-slate-50"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                      step > 2
                        ? "bg-[#10B981] text-white"
                        : step === 2
                          ? "bg-[#0F172A] text-white"
                          : "bg-slate-200 text-slate-500"
                    }`}
                  >
                    {step > 2 ? <Check className="h-3.5 w-3.5" /> : "2"}
                  </span>
                  <h2 className={`text-base font-bold ${step >= 2 ? "text-[#0F172A]" : "text-slate-400"}`}>
                    Entrega
                  </h2>
                </div>
                <span className="text-xs text-slate-400">2 de 3</span>
              </div>

              {step < 2 && (
                <p className="mt-2 text-xs text-slate-400">Preencha seus dados para continuar</p>
              )}

              {step === 2 && (
                <div className="mt-4 space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700">CEP</label>
                    <div className="relative mt-1">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={cep}
                        onChange={(e) => {
                          const m = maskCep(e.target.value);
                          setCep(m);
                          if (m.replace(/\D/g, "").length === 8) void lookupCep(m);
                        }}
                        placeholder="00000-000"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#963F68]"
                      />
                      {cepLoading && (
                        <Loader2 className="absolute right-3 top-3 h-4 w-4 animate-spin text-slate-400" />
                      )}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Endereço</label>
                    <input
                      type="text"
                      value={street}
                      onChange={(e) => setStreet(e.target.value)}
                      placeholder="Rua, avenida..."
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#963F68]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-xs font-semibold text-slate-700">Número</label>
                      <input
                        type="text"
                        value={number}
                        onChange={(e) => setNumber(e.target.value)}
                        placeholder="123"
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#963F68]"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700">Complemento</label>
                      <input
                        type="text"
                        value={complement}
                        onChange={(e) => setComplement(e.target.value)}
                        placeholder="Apto, bloco"
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#963F68]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Bairro</label>
                    <input
                      type="text"
                      value={neighborhood}
                      onChange={(e) => setNeighborhood(e.target.value)}
                      placeholder="Bairro"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#963F68]"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="col-span-2">
                      <label className="text-xs font-semibold text-slate-700">Cidade</label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Cidade"
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#963F68]"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700">UF</label>
                      <input
                        type="text"
                        maxLength={2}
                        value={state}
                        onChange={(e) => setState(e.target.value.toUpperCase())}
                        placeholder="SP"
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm uppercase outline-none focus:border-[#963F68]"
                      />
                    </div>
                  </div>

                  {/* Modalidades de frete */}
                  <div className="pt-2">
                    <p className="text-xs font-semibold text-slate-700">
                      Forma de envio (saída: {DISPATCH_ORIGIN})
                    </p>
                    <div className="mt-2 space-y-2">
                      {SHIPPING_METHODS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setShippingMethod(opt.id as ShippingMethodId)}
                          className={`flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left text-xs ${
                            shippingMethod === opt.id
                              ? "border-[#963F68] bg-[#FDF2F8]/60"
                              : "border-slate-200 bg-white"
                          }`}
                        >
                          <div>
                            <p className="font-semibold text-[#0F172A]">{opt.name}</p>
                            <p className="text-[11px] text-slate-500">{opt.eta}</p>
                          </div>
                          <span className={`font-bold ${opt.price === 0 ? "text-[#10B981]" : "text-[#0F172A]"}`}>
                            {opt.price === 0 ? "Grátis" : formatBRL(opt.price)}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (validateStep2()) setStep(3);
                    }}
                    className="w-full rounded-xl bg-[#963F68] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#7f3357]"
                  >
                    Ir para Pagamento
                  </button>
                </div>
              )}

              {step > 2 && (
                <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
                  <div>
                    <p className="font-semibold text-[#0F172A]">
                      {street}, {number}
                    </p>
                    <p>
                      {neighborhood} · {city}/{state}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="shrink-0 font-semibold text-[#963F68] hover:underline"
                  >
                    Editar
                  </button>
                </div>
              )}
            </section>
          </div>

          {/* COLUNA 2 — Pagamento Pix REAL (sem QR falso!) */}
          <div className="lg:col-span-4">
            <section
              className={`rounded-2xl border p-5 shadow-xs ${
                step === 3 ? "border-slate-200 bg-white" : "border-slate-200/70 bg-slate-50"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                      step === 3 ? "bg-[#0F172A] text-white" : "bg-slate-200 text-slate-500"
                    }`}
                  >
                    3
                  </span>
                  <h2 className={`text-base font-bold ${step === 3 ? "text-[#0F172A]" : "text-slate-400"}`}>
                    Pagamento
                  </h2>
                </div>
                <span className="text-xs text-slate-400">3 de 3</span>
              </div>

              {step < 3 ? (
                <p className="mt-2 text-xs text-slate-400">
                  Preencha os dados de entrega para continuar
                </p>
              ) : (
                <div className="mt-4 space-y-4">
                  <div className="rounded-xl border border-[#10B981]/40 bg-[#10B981]/5 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-[#0F172A]">Pix</span>
                      <span className="rounded-md bg-[#10B981]/15 px-2 py-0.5 text-[11px] font-semibold text-[#065F46]">
                        Aprovação imediata
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      Ao clicar abaixo, geramos uma cobrança Pix real diretamente na gateway de
                      pagamento. Você será direcionado para o QR Code escaneável e o código copia e
                      cola.
                    </p>
                  </div>

                  {errorMsg && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs leading-relaxed text-red-800"
                    >
                      <div className="flex items-start gap-2">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                        <div>
                          <p className="font-bold text-red-900">Não foi possível gerar o Pix</p>
                          <p className="mt-1">{errorMsg}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleGeneratePix()}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#963F68] py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#7f3357] disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Gerando cobrança Pix real...</span>
                      </>
                    ) : errorMsg ? (
                      <>
                        <RefreshCw className="h-4 w-4" />
                        <span>Tentar novamente · {formatBRL(summary.total)}</span>
                      </>
                    ) : (
                      <>
                        <Lock className="h-4 w-4" />
                        <span>Gerar Pix · {formatBRL(summary.total)}</span>
                      </>
                    )}
                  </button>

                  <p className="text-center text-[11px] text-slate-500">
                    Nenhum pedido é confirmado antes da validação real da gateway.
                  </p>
                </div>
              )}
            </section>
          </div>

          {/* COLUNA 3 — Resumo do pedido + Selos de confiança */}
          <div className="space-y-4 lg:col-span-4">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="text-sm font-bold text-[#0F172A]">
                Resumo do pedido ({summary.count || 1})
              </h2>

              <div className="mt-4 space-y-3">
                {summary.lines.map((line) => (
                  <div
                    key={line.id}
                    className="flex items-start gap-3 rounded-xl bg-slate-50 p-3"
                  >
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white">
                      <img
                        src={line.kit.image}
                        alt={line.kit.title}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#0F172A] text-[10px] font-bold text-white">
                        {line.qty}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold leading-snug text-[#0F172A]">
                        {line.kit.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">{line.kit.dose}</p>
                    </div>
                    <span className="shrink-0 text-xs font-bold text-[#0F172A]">
                      {formatBRL(line.kit.price * line.qty)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Brinde */}
              <div className="mt-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
                  <Gift className="h-4 w-4 text-[#963F68]" />
                  <span>Você ganhou um brinde</span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full w-full bg-[#10B981]" />
                </div>
                <div className="mt-3 flex items-center gap-3 rounded-xl border border-dashed border-[#10B981]/50 bg-[#10B981]/5 p-2.5">
                  <img
                    src="/assets/candybrush/pente_limpeza_brinde_1798645377830.jpg"
                    alt="Pente de limpeza brinde"
                    className="h-11 w-11 rounded-lg border border-slate-200 bg-white object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[#0F172A]">
                      Pente de limpeza para cerdas
                    </p>
                    <p className="text-[11px] text-slate-500">Único</p>
                  </div>
                  <span className="rounded-md bg-[#10B981]/15 px-2 py-0.5 text-[11px] font-semibold text-[#065F46]">
                    Brinde
                  </span>
                </div>
              </div>

              {/* Totais */}
              <div className="mt-4 space-y-2 border-t border-slate-200 pt-4 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Produtos</span>
                  <span className="font-semibold text-[#0F172A]">{formatBRL(summary.subtotal)}</span>
                </div>
                {summary.discount > 0 && (
                  <div className="flex justify-between text-[#10B981]">
                    <span>Desconto</span>
                    <span className="font-semibold">-{formatBRL(summary.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Frete</span>
                  <span className="font-semibold text-[#10B981]">
                    {(summary.shipping ?? 0) === 0 ? "Grátis" : formatBRL(summary.shipping ?? 0)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-[#0F172A]">
                  <span>Total</span>
                  <span>{formatBRL(summary.total)}</span>
                </div>
              </div>
            </section>

            {/* Confiança */}
            <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              {[
                {
                  icon: PackageCheck,
                  title: "Envio Com Código De Rastreio",
                  desc: "Acompanhe sua entrega em cada etapa até a chegada.",
                },
                {
                  icon: ShieldCheck,
                  title: "Devolução Facilitada",
                  desc: "30 dias para troca ou devolução de forma simples, rápida e segura.",
                },
                {
                  icon: Lock,
                  title: "Compra 100% Segura",
                  desc: "Seus dados protegidos durante toda a finalização da compra.",
                },
              ].map((b) => (
                <div key={b.title} className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0F172A] text-white">
                    <b.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-0.5 text-amber-400">
                      {[0, 1, 2, 3, 4].map((n) => (
                        <Star key={n} className="h-3 w-3 fill-current" />
                      ))}
                    </div>
                    <p className="mt-0.5 text-xs font-bold text-[#0F172A]">{b.title}</p>
                    <p className="text-[11px] leading-relaxed text-slate-600">{b.desc}</p>
                  </div>
                </div>
              ))}
            </section>
          </div>
        </div>
      </main>

      <CandyFooter />
    </div>
  );
}
