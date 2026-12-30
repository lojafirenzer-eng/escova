import { createFileRoute, Link } from "@tanstack/react-router";
import { PackageCheck, Search } from "lucide-react";
import { CandyFooter, CandyHeader } from "@/components/candy/CandyChrome";
import { COMPANY_INFO } from "@/lib/company";
import { storePageHead } from "@/lib/store-page-head";

export const Route = createFileRoute("/meu-pedido")({
  head: () => storePageHead("meu-pedido"),
  component: MeuPedidoPage,
});

function MeuPedidoPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FBFBFD] text-[#0F172A]">
      <CandyHeader />
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-14 text-center sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#963F68]/10 text-[#963F68]">
            <PackageCheck className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight">Consultar meu pedido</h1>
          <p className="mt-2 text-sm text-slate-600">
            Use nossa página de rastreio para verificar a confirmação de pagamento e o andamento do
            envio pelo código de rastreio ou e-mail.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              to="/rastreio"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#963F68] px-6 py-3 text-sm font-semibold text-white hover:bg-[#7f3357]"
            >
              <Search className="h-4 w-4" />
              <span>Ir para Rastreio</span>
            </Link>
            <a
              href={`mailto:${COMPANY_INFO.supportEmail}`}
              className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Falar com o suporte
            </a>
          </div>
        </div>
      </main>
      <CandyFooter />
    </div>
  );
}
