import { createFileRoute, Link } from "@tanstack/react-router";
import { CandyFooter, CandyHeader } from "@/components/candy/CandyChrome";

export const Route = createFileRoute("/$")({
  component: CatchAllNotFound,
});

function CatchAllNotFound() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FBFBFD] text-[#0F172A]">
      <CandyHeader />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-20 text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-[#963F68]">404</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">Página não encontrada</h1>
        <p className="mt-2 text-sm text-slate-600">
          O endereço acessado não existe na loja oficial Candy Brush.
        </p>
        <Link
          to="/"
          className="mt-6 rounded-full bg-[#963F68] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#7f3357]"
        >
          Voltar para a Candy Brush
        </Link>
      </main>
      <CandyFooter />
    </div>
  );
}
