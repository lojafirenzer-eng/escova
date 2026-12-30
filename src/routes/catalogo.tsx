import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { CandyFooter, CandyHeader } from "@/components/candy/CandyChrome";
import { CATALOG_PRODUCTS, type CatalogCreativeType } from "@/data/catalog";
import { formatBRL, loadCart, saveCart } from "@/lib/cart";
import { storePageHead } from "@/lib/store-page-head";

export const Route = createFileRoute("/catalogo")({
  head: () => storePageHead("catalogo"),
  component: CatalogoPage,
});

const FILTERS: Array<"Todos" | CatalogCreativeType> = [
  "Todos",
  "Produto",
  "Arte Oficial",
  "Criativo Real",
  "Kit",
  "Acessório",
];

function CatalogoPage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<"Todos" | CatalogCreativeType>("Todos");

  const items =
    filter === "Todos"
      ? CATALOG_PRODUCTS
      : CATALOG_PRODUCTS.filter((p) => p.creativeType === filter);

  function buyKit(kitKey: string) {
    const existing = loadCart();
    saveCart({ ...existing, items: [{ id: kitKey, qty: 1 }], pix: null });
    void navigate({ to: "/checkout" });
  }

  return (
    <div className="min-h-screen bg-[#FBFBFD] text-[#0F172A]">
      <CandyHeader />
      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#963F68]">
              Catálogo Oficial
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight">20 produtos e criativos</h1>
            <p className="mt-2 text-sm text-slate-600">
              Todos os kits contam com frete grátis e brinde exclusivo no checkout.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <a
              href="/feed.csv"
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:border-[#963F68]"
            >
              feed.csv
            </a>
            <a
              href="/feed.xml"
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:border-[#963F68]"
            >
              feed.xml
            </a>
            <a
              href="/feed.json"
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:border-[#963F68]"
            >
              feed.json
            </a>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                filter === f
                  ? "bg-[#963F68] text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300"
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((product) => (
            <article
              key={product.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white"
            >
              <img
                src={product.imagePath}
                alt={product.title}
                loading="lazy"
                className="aspect-square w-full object-cover"
              />
              <div className="flex flex-1 flex-col p-4">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#963F68]">
                  {product.sku} · {product.creativeType}
                </span>
                <h2 className="mt-1 text-sm font-semibold leading-snug text-[#0F172A]">
                  {product.title}
                </h2>
                <p className="mt-1.5 flex-1 text-xs leading-relaxed text-slate-600">
                  {product.description}
                </p>
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <span className="text-base font-bold text-[#0F172A]">
                    {formatBRL(product.salePrice ?? product.price)}
                  </span>
                  <button
                    type="button"
                    onClick={() => buyKit(product.kitKey)}
                    className="rounded-lg bg-[#963F68] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#7f3357]"
                  >
                    Comprar
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </main>
      <CandyFooter />
    </div>
  );
}
