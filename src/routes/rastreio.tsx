import { createFileRoute } from "@tanstack/react-router";
import { AlertCircle, CheckCircle2, Loader2, MapPin, Package, Search, Truck } from "lucide-react";
import { useEffect, useState } from "react";
import { CandyFooter, CandyHeader } from "@/components/candy/CandyChrome";
import { storePageHead } from "@/lib/store-page-head";

export const Route = createFileRoute("/rastreio")({
  head: () => storePageHead("rastreio"),
  component: RastreioPage,
});

type TimelineStep = {
  key?: string;
  label?: string;
  title?: string;
  description?: string;
  location?: string;
  timestamp?: number;
  dateFormatted?: string;
  reached?: boolean;
};

type TrackingPayload = {
  external_order_id?: string;
  tracking_code?: string | null;
  status_envio?: string;
  status_pagamento?: string;
  carrier?: string;
  estimated_delivery?: string;
  timeline?: TimelineStep[];
  events?: TimelineStep[];
  cliente_nome_mascarado?: string;
  error?: string;
};

function RastreioPage() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TrackingPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function search(rawCode: string) {
    const code = rawCode.trim();
    if (!code) {
      setError("Informe seu código de rastreio (ex.: CB...), número do pedido ou e-mail.");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch(`/api/rastreio?codigo=${encodeURIComponent(code)}`);
      const data = (await res.json().catch(() => null)) as TrackingPayload | null;
      if (!res.ok || !data || data.error) {
        setError(data?.error || "Pedido não encontrado. Verifique o código ou e-mail informado.");
        return;
      }
      setResult(data);
    } catch {
      setError("Não foi possível consultar o rastreio agora. Tente novamente em instantes.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const q = params.get("codigo") || params.get("q") || params.get("pedido") || "";
      if (q) {
        setQuery(q);
        void search(q);
      }
    } catch {
      // ignore
    }
  }, []);

  const steps = (result?.timeline || result?.events || []).filter((s) => s.reached !== false);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFBFD] text-[#0F172A]">
      <CandyHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-12 sm:px-6">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#963F68]">
            Acompanhamento de Pedido
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Rastrear pedido Candy Brush</h1>
          <p className="mt-2 text-sm text-slate-600">
            Digite seu código de rastreio, número do pedido ou e-mail usado na compra.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void search(query);
          }}
          className="mt-8 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ex.: CB12345678BR ou seu@email.com"
              className="w-full rounded-xl border border-slate-300 py-3 pl-10 pr-4 text-sm outline-none focus:border-[#963F68] focus:ring-2 focus:ring-[#963F68]/15"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#963F68] px-6 py-3 text-sm font-semibold text-white hover:bg-[#7f3357] disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Truck className="h-4 w-4" />}
            <span>Consultar</span>
          </button>
        </form>

        {error && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Pedido {result.external_order_id || "—"}
                </p>
                <h2 className="mt-1 text-lg font-bold text-[#0F172A]">
                  {result.status_envio || result.status_pagamento || "Em processamento"}
                </h2>
                {result.cliente_nome_mascarado && (
                  <p className="mt-0.5 text-xs text-slate-500">
                    Destinatário: {result.cliente_nome_mascarado}
                  </p>
                )}
              </div>
              {result.tracking_code && (
                <div className="rounded-lg border border-dashed border-[#963F68] bg-[#FDF2F8] px-3 py-2 text-right">
                  <p className="text-[10px] font-semibold uppercase text-slate-500">
                    Código de rastreio
                  </p>
                  <p className="font-mono text-sm font-bold text-[#963F68]">{result.tracking_code}</p>
                </div>
              )}
            </div>

            {steps.length > 0 ? (
              <ol className="mt-6 space-y-5">
                {steps.map((s, idx) => (
                  <li key={`${s.key ?? s.label ?? idx}`} className="flex gap-3.5">
                    <div className="flex flex-col items-center">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                          idx === steps.length - 1
                            ? "bg-[#10B981] text-white"
                            : "bg-[#963F68]/15 text-[#963F68]"
                        }`}
                      >
                        {idx === steps.length - 1 ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <Package className="h-3.5 w-3.5" />
                        )}
                      </span>
                      {idx < steps.length - 1 && <span className="mt-1 w-px flex-1 bg-slate-200" />}
                    </div>
                    <div className="pb-1">
                      <p className="text-sm font-semibold text-[#0F172A]">
                        {s.title || s.label || "Atualização"}
                      </p>
                      {s.description && (
                        <p className="mt-0.5 text-xs text-slate-600">{s.description}</p>
                      )}
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                        {s.dateFormatted && <span>{s.dateFormatted}</span>}
                        {s.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {s.location}
                          </span>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-5 text-sm text-slate-600">
                Seu pedido está em preparação no centro logístico. Novas movimentações aparecerão
                aqui automaticamente.
              </p>
            )}
          </section>
        )}
      </main>
      <CandyFooter />
    </div>
  );
}
