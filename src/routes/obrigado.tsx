import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, PackageCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { CandyFooter, CandyHeader } from "@/components/candy/CandyChrome";
import { readLastOrder } from "@/lib/last-order";
import { storePageHead } from "@/lib/store-page-head";

export const Route = createFileRoute("/obrigado")({
  head: () => storePageHead("obrigado"),
  component: ObrigadoPage,
});

function ObrigadoPage() {
  const [orderCode, setOrderCode] = useState<string>("");

  useEffect(() => {
    const last = readLastOrder();
    if (last?.code) setOrderCode(last.code);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFBFD] text-[#0F172A]">
      <CandyHeader />
      <main className="mx-auto w-full max-w-lg flex-1 px-4 py-16 text-center sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#10B981]/15 text-[#10B981]">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="mt-5 text-2xl font-bold tracking-tight">Pedido confirmado!</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Seu pagamento foi confirmado com sucesso. Já iniciamos a preparação da sua{" "}
            <strong>Candy Brush</strong> para despacho.
          </p>
          {orderCode && (
            <div className="mt-5 rounded-xl border border-dashed border-[#963F68] bg-[#FDF2F8] px-4 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                Referência do pedido
              </p>
              <p className="mt-1 font-mono text-lg font-bold text-[#963F68]">{orderCode}</p>
            </div>
          )}
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              to="/rastreio"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#963F68] px-6 py-3 text-sm font-semibold text-white hover:bg-[#7f3357]"
            >
              <PackageCheck className="h-4 w-4" />
              <span>Acompanhar envio</span>
            </Link>
            <Link
              to="/"
              className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Voltar à loja
            </Link>
          </div>
        </div>
      </main>
      <CandyFooter />
    </div>
  );
}
