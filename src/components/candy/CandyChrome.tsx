import { Link } from "@tanstack/react-router";
import { ShieldCheck, Package, Lock } from "lucide-react";
import type { ReactNode } from "react";
import { COMPANY_INFO } from "@/lib/company";

export function CandyLogo({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-base font-extrabold ${
          inverted ? "bg-white text-[#963F68]" : "bg-[#963F68] text-white"
        }`}
      >
        C
      </span>
      <span
        className={`text-lg font-bold tracking-tight ${
          inverted ? "text-white" : "text-[#0F172A]"
        }`}
      >
        Candy Brush
      </span>
    </span>
  );
}

export function CandyHeader({ minimal = false }: { minimal?: boolean }) {
  return (
    <>
      {!minimal && (
        <div className="w-full bg-[#963F68] px-4 py-2 text-center text-xs font-medium tracking-wide text-white">
          Envio para todo o Brasil · Troca simples em até 30 dias
        </div>
      )}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="hover:opacity-90 transition-opacity">
            <CandyLogo />
          </Link>

          {minimal ? (
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <ShieldCheck className="h-4 w-4 text-[#10B981]" />
              <span className="leading-tight">
                PAGAMENTO
                <br className="sm:hidden" /> 100% SEGURO
              </span>
            </div>
          ) : (
            <nav className="flex items-center gap-4 sm:gap-7 text-sm font-medium text-slate-700">
              <Link to="/" className="hidden sm:inline hover:text-[#963F68] transition-colors">
                Produto
              </Link>
              <Link to="/catalogo" className="hover:text-[#963F68] transition-colors">
                Catálogo
              </Link>
              <Link to="/rastreio" className="inline-flex items-center gap-1.5 hover:text-[#963F68] transition-colors">
                <Package className="h-4 w-4" />
                <span>Rastrear</span>
              </Link>
              <Link
                to="/checkout"
                className="rounded-full bg-[#963F68] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#7f3357] transition-colors"
              >
                Comprar
              </Link>
            </nav>
          )}
        </div>
      </header>
    </>
  );
}

export function CandyFooter() {
  return (
    <footer className="mt-16 bg-[#963F68] text-white">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col items-center justify-between gap-6 border-b border-white/20 pb-8 md:flex-row">
          <CandyLogo inverted />
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs sm:text-sm text-white/90">
            <Link to="/rastreio" className="hover:text-white underline-offset-4 hover:underline">
              Rastreio
            </Link>
            <Link to="/meu-pedido" className="hover:text-white underline-offset-4 hover:underline">
              Meu pedido
            </Link>
            <Link to="/catalogo" className="hover:text-white underline-offset-4 hover:underline">
              Catálogo
            </Link>
            <Link to="/garantia" className="hover:text-white underline-offset-4 hover:underline">
              Trocas e devoluções
            </Link>
            <Link to="/perguntas-frequentes" className="hover:text-white underline-offset-4 hover:underline">
              Dúvidas
            </Link>
            <Link to="/politica-de-privacidade" className="hover:text-white underline-offset-4 hover:underline">
              Privacidade
            </Link>
            <Link to="/termos-e-condicoes" className="hover:text-white underline-offset-4 hover:underline">
              Termos
            </Link>
            <Link to="/contato" className="hover:text-white underline-offset-4 hover:underline">
              Contato
            </Link>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-center justify-between gap-4 text-center text-xs text-white/80 sm:flex-row sm:text-left">
          <div>
            <p className="font-medium text-white">© {new Date().getFullYear()} Candy Brush</p>
            <p className="mt-0.5">{COMPANY_INFO.supportEmail}</p>
          </div>
          <div className="flex items-center gap-2 text-white/90">
            <Lock className="h-3.5 w-3.5 text-[#10B981]" />
            <span>Ambiente protegido · Pagamento via Pix com verificação real</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function CandyPageShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-[#FBFBFD] text-[#0F172A]">
      <CandyHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight text-[#0F172A]">{title}</h1>
        {subtitle && <p className="mt-2 text-base text-slate-600">{subtitle}</p>}
        <div className="mt-8 space-y-5 text-sm leading-relaxed text-slate-700">{children}</div>
      </main>
      <CandyFooter />
    </div>
  );
}
