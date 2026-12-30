import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileJson,
  Rss,
} from 'lucide-react';
import {
  CATALOG_PRODUCTS,
  DEFAULT_FEED_DOMAIN,
  type CatalogCreativeType,
  type CatalogProduct,
} from '../data/catalog';
import { formatBRL } from '../data/product';
import { SafeImage } from './PaymentBadges';

interface CatalogPageProps {
  onBackToStore: () => void;
  onSelectProduct: (kitKey: CatalogProduct['kitKey']) => void;
  onNotify: (msg: string) => void;
}

const FILTER_TABS: Array<'Todos' | CatalogCreativeType> = [
  'Todos',
  'Produto',
  'Arte Oficial',
  'Criativo Real',
  'Kit',
  'Acessório',
];

export function CatalogPage({
  onBackToStore,
  onSelectProduct,
  onNotify,
}: CatalogPageProps) {
  const [activeFilter, setActiveFilter] = useState<'Todos' | CatalogCreativeType>('Todos');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const feedLinks = [
    {
      key: 'xml',
      label: 'Feed XML (Google / Meta / TikTok)',
      url: `${DEFAULT_FEED_DOMAIN}/feed.xml`,
      localPath: '/feed.xml',
      icon: FileCode2,
      hint: 'RSS 2.0 com tags <g:...> para importação programada automática.',
    },
    {
      key: 'csv',
      label: 'Planilha CSV (Catálogo Ads)',
      url: `${DEFAULT_FEED_DOMAIN}/feed.csv`,
      localPath: '/feed.csv',
      icon: FileSpreadsheet,
      hint: 'Compatível com upload e atualização agendada no Gerenciador de Comércio.',
    },
    {
      key: 'json',
      label: 'Feed JSON (API / Integrações)',
      url: `${DEFAULT_FEED_DOMAIN}/feed.json`,
      localPath: '/feed.json',
      icon: FileJson,
      hint: 'Estrutura completa com os 20 produtos e imagens secundárias.',
    },
  ];

  const filteredProducts = useMemo(
    () =>
      activeFilter === 'Todos'
        ? CATALOG_PRODUCTS
        : CATALOG_PRODUCTS.filter((p) => p.creativeType === activeFilter),
    [activeFilter]
  );

  const handleCopy = (key: string, text: string, label: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    onNotify(`${label} copiado!`);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="min-h-screen bg-[#FCF8FA] text-[#1C1418]">
      {/* Header */}
      <header className="bg-white border-b border-[#EEDAE3] sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#665860] hover:text-[#963F68] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar para a loja</span>
          </button>

          <div className="flex items-center gap-2">
            <Rss className="w-4 h-4 text-[#963F68]" />
            <span className="font-display font-bold text-base sm:text-lg text-[#963F68]">
              Catálogo & Feed Programado
            </span>
          </div>

          <span className="hidden sm:inline-flex text-xs font-semibold text-[#665860]">
            {CATALOG_PRODUCTS.length} produtos
          </span>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-10">
        {/* Scheduled Feed URLs Section */}
        <section className="space-y-4">
          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1C1418]">
              Feed programado oficial
            </h1>
            <p className="text-sm text-[#665860] max-w-2xl">
              Use qualquer uma das URLs abaixo em{' '}
              <strong className="text-[#1C1418]">{DEFAULT_FEED_DOMAIN}</strong> para sincronizar os
              20 produtos e criativos automaticamente no Meta Commerce, Google Merchant Center ou
              TikTok Catalog.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {feedLinks.map((feed) => {
              const Icon = feed.icon;
              const isCopied = copiedKey === feed.key;
              return (
                <div
                  key={feed.key}
                  className="rounded-2xl bg-white border border-[#EEDAE3] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-[#963F68]">
                      <Icon className="w-4 h-4 shrink-0" />
                      <h2 className="text-sm font-bold text-[#1C1418]">{feed.label}</h2>
                    </div>
                    <p className="text-xs text-[#665860] leading-relaxed">{feed.hint}</p>
                    <div className="rounded-lg bg-[#FCF8FA] border border-[#EEDAE3] px-3 py-2 text-[11px] font-mono text-[#1C1418] break-all select-all">
                      {feed.url}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopy(feed.key, feed.url, 'URL do feed')}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#963F68] hover:bg-[#7D3155] text-white text-xs font-semibold transition-colors"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Copiada
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copiar URL
                        </>
                      )}
                    </button>
                    <a
                      href={feed.localPath}
                      download
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#EEDAE3] bg-white hover:border-[#963F68] text-xs font-semibold text-[#1C1418] transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 text-[#963F68]" />
                      Baixar
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Product Grid */}
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="font-display text-xl font-bold text-[#1C1418]">
              Criativos do catálogo ({filteredProducts.length})
            </h2>

            <div className="flex flex-wrap gap-2">
              {FILTER_TABS.map((tab) => {
                const count =
                  tab === 'Todos'
                    ? CATALOG_PRODUCTS.length
                    : CATALOG_PRODUCTS.filter((p) => p.creativeType === tab).length;
                const active = activeFilter === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveFilter(tab)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#963F68] text-white'
                        : 'bg-white border border-[#EEDAE3] text-[#665860] hover:border-[#963F68]'
                    }`}
                  >
                    {tab} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredProducts.map((product) => {
              const hasSale =
                typeof product.salePrice === 'number' &&
                product.salePrice > 0 &&
                product.salePrice < product.price;
              const isFreeGift = product.salePrice === 0;
              return (
                <article
                  key={product.id}
                  className="rounded-2xl bg-white border border-[#EEDAE3] overflow-hidden flex flex-col hover:border-[#963F68]/50 transition-colors"
                >
                  <div className="relative aspect-square bg-[#FCF8FA] overflow-hidden">
                    <SafeImage
                      src={product.imagePath}
                      alt={product.title}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#665860]">
                        <span className="font-mono font-semibold text-[#963F68]">{product.id}</span>
                        <span>{product.creativeType}</span>
                      </div>
                      <h3 className="text-xs sm:text-sm font-semibold text-[#1C1418] leading-snug line-clamp-2">
                        {product.title}
                      </h3>
                      <p className="text-[11px] text-[#665860] line-clamp-2 leading-relaxed">
                        {product.description}
                      </p>
                    </div>

                    <div className="space-y-2.5 pt-2 border-t border-neutral-100">
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="tabular-nums">
                          {isFreeGift ? (
                            <span className="text-sm font-bold text-[#1D7A4C]">Brinde</span>
                          ) : hasSale ? (
                            <div className="flex items-baseline gap-1.5">
                              <span className="text-sm font-bold text-[#1C1418]">
                                {formatBRL(product.salePrice!)}
                              </span>
                              <span className="text-[11px] text-[#8E7D86] line-through">
                                {formatBRL(product.price)}
                              </span>
                            </div>
                          ) : (
                            <span className="text-sm font-bold text-[#1C1418]">
                              {formatBRL(product.price)}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-[#665860]">{product.quantityLabel}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectProduct(product.kitKey)}
                        className="w-full py-2 px-3 rounded-xl bg-[#FCF8FA] border border-[#EEDAE3] hover:bg-[#963F68] hover:text-white hover:border-[#963F68] text-[#963F68] text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors"
                      >
                        Ver oferta
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
