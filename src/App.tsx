import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Menu,
  Minus,
  Plus,
  Search,
  ThumbsUp,
  Truck,
  X,
} from 'lucide-react';
import {
  CLIENT_PHOTO_STRIP,
  COMPARATIVO,
  DETALHES_PRODUTO,
  EDITORIAL_POSTERS,
  ESPECIFICACOES,
  FAQ_ITEMS,
  HERO_GALLERY,
  IMAGES,
  INITIAL_REVIEWS,
  OFERTAS,
  OfferKit,
  OrderRecord,
  PASSOS_USO,
  POLICIES,
  ReviewItem,
  STORE_INFO,
  formatBRL,
} from './data/product';
import { ProductGallery } from './components/ProductGallery';
import { CheckoutDrawer } from './components/CheckoutDrawer';
import {
  PaymentBadges,
  SafeImage,
  StarRating,
  TrustRow,
} from './components/PaymentBadges';
import {
  LightboxModal,
  MenuDrawer,
  PolicyModal,
  SearchModal,
  TrackOrderModal,
  WriteReviewModal,
} from './components/Modals';
import { AdminPage } from './components/AdminPage';
import { CatalogPage } from './components/CatalogPage';

const STORAGE_ORDERS = 'candybrush_orders_v1';
const STORAGE_REVIEWS = 'candybrush_reviews_v1';

export default function App() {
  const [routePath, setRoutePath] = useState(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const isAdminRoute = routePath.startsWith('/admin');
  const isCatalogRoute = routePath.startsWith('/catalogo');

  // Product & Gallery State
  const [selectedKit, setSelectedKit] = useState<OfferKit>(OFERTAS[0]);
  const [galleryIndex, setGalleryIndex] = useState(0);

  // Accordions
  const [openDetailId, setOpenDetailId] = useState<string | null>(DETALHES_PRODUTO[0].id);
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);

  // Persisted Data
  const [orders, setOrders] = useState<OrderRecord[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_ORDERS);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [userReviews, setUserReviews] = useState<ReviewItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_REVIEWS);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [likedReviewIds, setLikedReviewIds] = useState<Record<string, boolean>>({});
  const [reviewFilter, setReviewFilter] = useState<'todas' | 'fotos'>('todas');

  // Overlays & Modals
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [trackOpen, setTrackOpen] = useState(false);
  const [trackInitialCode, setTrackInitialCode] = useState('');
  const [activePolicyKey, setActivePolicyKey] = useState<string | null>(null);
  const [writeReviewOpen, setWriteReviewOpen] = useState(false);

  // Lightbox
  const [lightboxState, setLightboxState] = useState<{
    open: boolean;
    items: { src: string; alt: string; caption: string; isDualKit?: boolean }[];
    index: number;
  }>({ open: false, items: [], index: 0 });

  // Mobile sticky CTA visibility
  const heroCtaRef = useRef<HTMLDivElement | null>(null);
  const [showMobileSticky, setShowMobileSticky] = useState(false);

  // Toast message
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const rastreioParam = params.get('rastreio');
    const kitParam = params.get('kit');
    if (kitParam) {
      const matchedKit = OFERTAS.find((k) => k.chave === kitParam);
      if (matchedKit) setSelectedKit(matchedKit);
    }
    if (rastreioParam && !isAdminRoute && !isCatalogRoute) {
      setTrackInitialCode(rastreioParam);
      setTrackOpen(true);
    }
    const onPopState = () => setRoutePath(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [isAdminRoute, isCatalogRoute]);

  useEffect(() => {
    const el = heroCtaRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setShowMobileSticky(!entry.isIntersecting),
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [isAdminRoute, isCatalogRoute]);

  const allReviews = useMemo(() => [...userReviews, ...INITIAL_REVIEWS], [userReviews]);
  const filteredReviews = useMemo(
    () => (reviewFilter === 'fotos' ? allReviews.filter((r) => Boolean(r.foto)) : allReviews),
    [allReviews, reviewFilter]
  );

  const totalReviewsCount = STORE_INFO.qtdAvaliacoesBase + userReviews.length;

  const handleOrderCreated = (order: OrderRecord) => {
    const next = [order, ...orders];
    setOrders(next);
    try {
      localStorage.setItem(STORAGE_ORDERS, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleAddReview = (review: ReviewItem) => {
    const next = [review, ...userReviews];
    setUserReviews(next);
    try {
      localStorage.setItem(STORAGE_REVIEWS, JSON.stringify(next));
    } catch {
      // ignore
    }
    showToast('Avaliação publicada com sucesso. Obrigado!');
  };

  const handleToggleHelpful = (id: string) => {
    setLikedReviewIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopyEmail = () => {
    navigator.clipboard?.writeText(STORE_INFO.suporte).catch(() => {});
    showToast('E-mail de suporte copiado!');
  };

  const scrollToSection = (id: string) => {
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const openTracking = (code = '') => {
    setTrackInitialCode(code);
    setTrackOpen(true);
  };

  const openHeroLightbox = (index: number) => {
    setLightboxState({
      open: true,
      items: HERO_GALLERY.map((g) => ({
        src: g.src,
        alt: g.alt,
        caption: g.caption,
        isDualKit: g.isDualKit,
      })),
      index,
    });
  };

  const openPosterLightbox = (index: number) => {
    setLightboxState({
      open: true,
      items: EDITORIAL_POSTERS.map((p) => ({
        src: p.src,
        alt: p.alt,
        caption: p.caption,
        isDualKit: p.isDualKit,
      })),
      index,
    });
  };

  const openClientPhotoLightbox = (index: number) => {
    setLightboxState({
      open: true,
      items: CLIENT_PHOTO_STRIP.map((c) => ({
        src: c.src,
        alt: c.caption,
        caption: `${c.caption} — ${c.author}`,
      })),
      index,
    });
  };

  if (isAdminRoute) {
    return (
      <AdminPage
        onBackToStore={() => {
          window.history.pushState({}, '', '/');
          setRoutePath('/');
        }}
      />
    );
  }

  if (isCatalogRoute) {
    return (
      <CatalogPage
        onBackToStore={() => {
          window.history.pushState({}, '', '/');
          setRoutePath('/');
        }}
        onSelectProduct={(kitKey) => {
          const matchedKit = OFERTAS.find((k) => k.chave === kitKey) ?? OFERTAS[0];
          setSelectedKit(matchedKit);
          window.history.pushState({}, '', `/?kit=${encodeURIComponent(matchedKit.chave)}`);
          setRoutePath('/');
          window.setTimeout(() => scrollToSection('produto'), 80);
        }}
        onNotify={showToast}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#1C1418]">
      {/* 1. Calm Single-Line Announcement Bar */}
      <div className="bg-[#8F355F] text-white h-8 px-4 flex items-center justify-center text-center">
        <p className="text-[11px] sm:text-xs font-medium tracking-[0.01em] truncate">
          {STORE_INFO.barraSuperior}
        </p>
      </div>

      {/* 2. Clean 3-Zone Sticky Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-neutral-100 h-14 sm:h-16">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          {/* Left: Menu */}
          <div className="flex items-center min-w-[84px]">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#1C1418] hover:text-[#963F68] transition-colors py-2 whitespace-nowrap shrink-0"
              aria-label="Abrir menu"
            >
              <Menu className="w-4 h-4" />
              <span>Menu</span>
            </button>
          </div>

          {/* Center: Single Brand Wordmark */}
          <a
            href="#produto"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-display font-extrabold text-xl sm:text-2xl tracking-[-0.03em] text-[#1C1418] whitespace-nowrap shrink-0"
          >
            {STORE_INFO.marca}
          </a>

          {/* Right: Search & Track Order */}
          <div className="flex items-center justify-end gap-3 sm:gap-5 min-w-[84px]">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="p-2 rounded-full text-[#1C1418] hover:text-[#963F68] hover:bg-[#FCF8FA] transition-colors"
              aria-label="Buscar na loja"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => openTracking('')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1C1418] hover:text-[#963F68] transition-colors py-2 whitespace-nowrap shrink-0"
            >
              <Truck className="w-4 h-4 text-[#963F68]" />
              <span className="hidden sm:inline">Rastrear pedido</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* 3. Hero Product Purchase Section */}
        <section id="produto" className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-12 sm:pt-10 sm:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left Gallery Column */}
            <div className="lg:col-span-6 lg:sticky lg:top-24">
              <ProductGallery
                items={HERO_GALLERY}
                activeIndex={galleryIndex}
                onChangeIndex={setGalleryIndex}
                onOpenLightbox={openHeroLightbox}
              />
            </div>

            {/* Right Contiguous Purchase Module */}
            <div className="lg:col-span-6 flex flex-col gap-4">
              <div className="text-xs font-medium text-[#963F68]">
                {STORE_INFO.variante}
              </div>

              <h1 className="font-display text-3xl sm:text-[2.4rem] font-bold leading-[1.08] tracking-[-0.025em] text-[#1C1418] [text-wrap:balance]">
                {STORE_INFO.nome}
              </h1>

              {/* Lead copy & subtle technical line */}
              <div className="space-y-2">
                <p className="text-base sm:text-[17px] leading-snug text-[#2E2429] font-medium">
                  {STORE_INFO.resumo}
                </p>
                <p className="text-sm leading-relaxed text-[#665860]">
                  {STORE_INFO.subtituloTecnico}{' '}
                  <button
                    type="button"
                    onClick={() => scrollToSection('detalhes')}
                    className="text-[#963F68] font-medium hover:underline underline-offset-2 whitespace-nowrap"
                  >
                    Ver detalhes
                  </button>
                </p>
              </div>

              {/* Rating row */}
              <div className="flex items-center gap-2 text-sm pt-0.5">
                <StarRating rating={STORE_INFO.notaBase} size="sm" />
                <span className="font-semibold text-[#1C1418] tabular-nums">
                  {STORE_INFO.notaBase.toFixed(1)}
                </span>
                <span className="text-[#C7BCC1]" aria-hidden="true">
                  ·
                </span>
                <button
                  type="button"
                  onClick={() => scrollToSection('avaliacoes')}
                  className="text-[#665860] hover:text-[#963F68] transition-colors tabular-nums"
                >
                  {totalReviewsCount.toLocaleString('pt-BR')} avaliações
                </button>
              </div>

              {/* Clean Final Price Anchoring */}
              <div className="pt-2 space-y-1 border-t border-neutral-100">
                <div className="font-display text-3xl sm:text-[2.1rem] font-bold text-[#1C1418] leading-none tabular-nums">
                  {formatBRL(selectedKit.preco)}
                </div>
                <div className="text-xs text-[#665860]">
                  {selectedKit.quantidade > 1
                    ? `${formatBRL(selectedKit.preco / selectedKit.quantidade)} por unidade · Frete grátis`
                    : 'Frete grátis para todo o Brasil'}
                </div>
              </div>

              {/* Quantity / Kit Selector */}
              <div className="pt-1 space-y-2.5">
                <div className="space-y-0.5">
                  <h2 className="font-display text-base font-bold text-[#1C1418]">
                    Escolha o seu ritmo.
                  </h2>
                  <p className="text-xs text-[#665860]">
                    Uma para a rotina ou duas para manter sempre à mão.
                  </p>
                </div>

                <div className="flex flex-col gap-2" role="radiogroup" aria-label="Selecionar quantidade">
                  {OFERTAS.map((kit) => {
                    const isSelected = selectedKit.chave === kit.chave;
                    const unitPrice = kit.preco / kit.quantidade;

                    return (
                      <button
                        key={kit.chave}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => {
                          setSelectedKit(kit);
                          if (kit.quantidade === 2) {
                            setGalleryIndex(7);
                          } else if (galleryIndex === 7) {
                            setGalleryIndex(0);
                          }
                        }}
                        className={`w-full text-left px-4 py-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                          isSelected
                            ? 'border-2 border-[#963F68] bg-[#FCF8FA]'
                            : 'border border-neutral-200 bg-white hover:border-[#C99DB2]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-sm">
                            <span className="font-semibold text-[#1C1418]">
                              {kit.quantidade}{' '}
                              {kit.quantidade === 1 ? 'unidade' : 'unidades'}
                            </span>
                            {kit.destaque && (
                              <span className="text-xs font-medium text-[#963F68] whitespace-nowrap">
                                · {kit.destaque}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#665860] mt-0.5 tabular-nums">
                            {kit.quantidade > 1
                              ? `${formatBRL(unitPrice)} cada · ${kit.descricao}`
                              : kit.descricao}
                          </div>
                        </div>
                        <span className="font-display font-bold text-base text-[#1C1418] tabular-nums shrink-0">
                          {formatBRL(kit.preco)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Primary & Secondary CTAs */}
              <div ref={heroCtaRef} className="pt-2 space-y-3.5">
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="button"
                    onClick={() => setCheckoutOpen(true)}
                    className="flex-1 py-3.5 px-6 rounded-xl bg-[#963F68] hover:bg-[#7D3155] active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-all whitespace-nowrap"
                  >
                    <span>Comprar agora</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('como-usar')}
                    className="py-3.5 px-5 rounded-xl border border-neutral-300 hover:border-[#963F68] hover:text-[#963F68] text-[#1C1418] font-medium text-sm transition-colors whitespace-nowrap"
                  >
                    Ver como funciona
                  </button>
                </div>

                <TrustRow centered={false} />
                <div className="flex justify-center lg:justify-start pt-0.5">
                  <PaymentBadges />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Official Editorial Campaign Artworks (2 × 3 Mosaic) */}
        <section aria-label="Destaques visuais do produto" className="w-full">
          <div className="grid grid-cols-1 md:grid-cols-2">
            {EDITORIAL_POSTERS.map((poster, idx) => (
              <button
                key={poster.id}
                type="button"
                onClick={() => openPosterLightbox(idx)}
                className="group relative aspect-square w-full overflow-hidden bg-[#FAF7F8] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#963F68]"
                aria-label={`Ampliar imagem: ${poster.headline}`}
              >
                <SafeImage
                  src={poster.src}
                  alt={poster.alt}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                  style={{ objectPosition: poster.objectPosition ?? 'center' }}
                />
              </button>
            ))}
          </div>
        </section>

        {/* 5. Como usar (4-Column Step Grid) */}
        <section id="como-usar" className="max-w-5xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-[-0.02em] text-[#1C1418] mb-10">
            Como usar
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {PASSOS_USO.map((passo) => (
              <div
                key={passo.numero}
                className="border-t border-neutral-200 pt-5 space-y-2.5"
              >
                <div className="text-xs font-bold text-[#963F68] tabular-nums">
                  {passo.numero}
                </div>
                <h3 className="font-display text-base font-bold text-[#1C1418]">
                  {passo.titulo}
                </h3>
                <p className="text-sm text-[#665860] leading-relaxed">
                  {passo.descricao}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 6. Especificações Técnicas */}
        <section id="especificacoes" className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 border-t border-neutral-100">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-5">
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold leading-[1.08] tracking-[-0.02em] text-[#1C1418]">
                Especificações Técnicas
              </h2>
            </div>

            <div className="md:col-span-7">
              <div className="rounded-xl bg-[#F8F6F7] border border-neutral-100 divide-y divide-neutral-200/70 overflow-hidden">
                {ESPECIFICACOES.map((spec) => (
                  <div
                    key={spec.label}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 px-5 py-4 text-sm"
                  >
                    <div className="sm:col-span-5 text-[#665860] font-medium">
                      {spec.label}
                    </div>
                    <div className="sm:col-span-7 text-[#1C1418] font-semibold">
                      {spec.valor}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 7. Detalhes do Produto (Accordion) */}
        <section id="detalhes" className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 border-t border-neutral-100">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-5">
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold leading-[1.08] tracking-[-0.02em] text-[#1C1418]">
                Detalhes do Produto
              </h2>
            </div>

            <div className="md:col-span-7 divide-y divide-neutral-200 border-t border-b border-neutral-200">
              {DETALHES_PRODUTO.map((item) => {
                const isOpen = openDetailId === item.id;
                return (
                  <div key={item.id} className="py-1">
                    <button
                      type="button"
                      onClick={() => setOpenDetailId(isOpen ? null : item.id)}
                      aria-expanded={isOpen}
                      className="w-full py-4 flex items-center justify-between gap-4 text-left"
                    >
                      <span className="font-display text-base font-bold text-[#1C1418]">
                        {item.pergunta}
                      </span>
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                          isOpen
                            ? 'bg-[#963F68] text-white'
                            : 'bg-[#F8F3F5] text-[#963F68]'
                        }`}
                      >
                        {isOpen ? <Minus className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                    {isOpen && (
                      <div className="pb-4 pr-10 text-sm text-[#665860] leading-relaxed">
                        {item.resposta}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 8. Calm Product Summary & Benefit Callout (No Countdown Urgency) */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
          <div className="rounded-2xl overflow-hidden border border-[#EEDAE3] bg-[#FCF8FA] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-5">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden border border-neutral-200/70 bg-white shrink-0">
                <SafeImage
                  src={IMAGES.principal}
                  alt={STORE_INFO.nomeCurto}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-1.5">
                <h2 className="font-display font-bold text-2xl sm:text-[1.7rem] tracking-[-0.02em] text-[#1C1418] leading-tight">
                  Sem fios. Sem troca de peça.
                </h2>
                <p className="text-sm text-[#52454C] max-w-md">
                  Pronta para usar no banho, no pós-praia ou na correria.
                </p>
                <div className="text-xs text-[#665860] pt-0.5">
                  {STORE_INFO.variante} · {selectedKit.quantidade}{' '}
                  {selectedKit.quantidade === 1 ? 'unidade' : 'unidades'} ·{' '}
                  <strong className="text-[#1C1418] tabular-nums">
                    {formatBRL(selectedKit.preco)}
                  </strong>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row md:flex-col items-stretch gap-2.5 md:min-w-[210px]">
              <button
                type="button"
                onClick={() => setCheckoutOpen(true)}
                className="py-3 px-5 rounded-xl bg-[#963F68] hover:bg-[#7D3155] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <span>Comprar agora</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('especificacoes')}
                className="py-2.5 px-5 rounded-xl border border-[#DFC7D2] bg-white hover:border-[#963F68] text-[#1C1418] font-medium text-xs transition-colors whitespace-nowrap"
              >
                Explorar
              </button>
            </div>
          </div>
        </section>

        {/* 9. Comparativo Section */}
        <section id="comparativo" className="max-w-4xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
          <div className="text-center max-w-xl mx-auto mb-10 space-y-2">
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-[-0.02em] text-[#1C1418] [text-wrap:balance]">
              Um gesto para umedecer e pentear
            </h2>
            <p className="text-sm sm:text-base text-[#665860]">
              A diferença prática é ter o borrifador junto da escova.
            </p>
          </div>

          <div className="rounded-2xl overflow-hidden border border-neutral-200 bg-white">
            <div className="grid grid-cols-2">
              {/* Header Row */}
              <div className="px-5 py-3.5 bg-[#F8F6F7] border-b border-neutral-200 flex items-center gap-2 text-xs sm:text-sm font-bold text-[#665860]">
                <X className="w-4 h-4 text-neutral-400" />
                Problema
              </div>
              <div className="px-5 py-3.5 bg-[#FBF2F6] border-b border-[#EBD5DF] flex items-center gap-2 text-xs sm:text-sm font-bold text-[#963F68]">
                <Check className="w-4 h-4 text-[#963F68]" />
                Solução
              </div>

              {/* Rows */}
              {COMPARATIVO.map((row, idx) => (
                <div key={row.problema} className="contents">
                  <div
                    className={`px-5 py-4 text-xs sm:text-sm text-[#52454C] flex items-center gap-2.5 ${
                      idx < COMPARATIVO.length - 1 ? 'border-b border-neutral-100' : ''
                    }`}
                  >
                    <X className="w-4 h-4 text-[#C24B4B] shrink-0" />
                    <span>{row.problema}</span>
                  </div>
                  <div
                    className={`px-5 py-4 text-xs sm:text-sm font-semibold text-[#1C1418] bg-[#FCF8FA] flex items-center gap-2.5 ${
                      idx < COMPARATIVO.length - 1 ? 'border-b border-[#F0DFE6]' : ''
                    }`}
                  >
                    <Check className="w-4 h-4 text-[#1D7A4C] shrink-0" />
                    <span>{row.solucao}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 10. Avaliações da Loja */}
        <section id="avaliacoes" className="py-14 sm:py-20 bg-[#FEFCFD] border-t border-neutral-100">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center space-y-3 mb-10">
            <div className="text-xs font-medium text-[#963F68]">
              Avaliações verificadas
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#1C1418]">
              Feita para repetir.
            </h2>
            <p className="text-sm sm:text-base text-[#665860]">
              Acompanhamento de envio claro e suporte direto.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 text-sm pt-1">
              <StarRating rating={STORE_INFO.notaBase} size="md" />
              <span className="font-semibold text-[#1C1418] tabular-nums">
                {STORE_INFO.notaBase.toFixed(1)}
              </span>
              <span className="text-[#C7BCC1]" aria-hidden="true">
                ·
              </span>
              <span className="text-[#665860] tabular-nums">
                {totalReviewsCount.toLocaleString('pt-BR')} avaliações
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-3">
              <div className="inline-flex rounded-lg bg-[#F5EEF1] p-1">
                <button
                  type="button"
                  onClick={() => setReviewFilter('todas')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                    reviewFilter === 'todas'
                      ? 'bg-white text-[#1C1418] shadow-sm'
                      : 'text-[#665860] hover:text-[#1C1418]'
                  }`}
                >
                  Todas
                </button>
                <button
                  type="button"
                  onClick={() => setReviewFilter('fotos')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                    reviewFilter === 'fotos'
                      ? 'bg-white text-[#1C1418] shadow-sm'
                      : 'text-[#665860] hover:text-[#1C1418]'
                  }`}
                >
                  Com fotos
                </button>
              </div>
              <button
                type="button"
                onClick={() => setWriteReviewOpen(true)}
                className="px-4 py-2 rounded-lg border border-neutral-300 text-[#1C1418] hover:border-[#963F68] hover:text-[#963F68] text-xs font-semibold transition-colors"
              >
                Avaliar produto
              </button>
              <button
                type="button"
                onClick={() => openTracking('')}
                className="px-4 py-2 rounded-lg border border-[#963F68] text-[#963F68] hover:bg-[#963F68] hover:text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5"
              >
                <Truck className="w-3.5 h-3.5" />
                Rastrear pedido
              </button>
            </div>
          </div>

          {/* Horizontal Customer Photo Strip */}
          <div className="max-w-6xl mx-auto px-4 sm:px-6 mb-10">
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin snap-x snap-mandatory">
              {CLIENT_PHOTO_STRIP.map((photo, idx) => (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => openClientPhotoLightbox(idx)}
                  className="group shrink-0 snap-start w-44 sm:w-48 aspect-square rounded-2xl overflow-hidden bg-neutral-100 border border-neutral-200/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#963F68]"
                  aria-label={`Ver foto de ${photo.author}: ${photo.caption}`}
                >
                  <SafeImage
                    src={photo.src}
                    alt={photo.caption}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    style={{ objectPosition: photo.objectPosition }}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Review Cards Stack */}
          <div className="max-w-xl mx-auto px-4 sm:px-6 space-y-4">
            {filteredReviews.map((review) => {
              const isLiked = Boolean(likedReviewIds[review.id]);
              return (
                <article
                  key={review.id}
                  className="rounded-2xl bg-white border border-neutral-200/80 p-5 text-left space-y-2.5 shadow-[0_1px_2px_rgba(28,20,24,0.03)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-display font-bold text-sm text-[#1C1418]">
                        {review.nome}
                      </div>
                      <div className="text-[11px] text-[#665860]">
                        {review.cidade} · {review.data}
                        {review.verificado && ' · Compra verificada'}
                      </div>
                    </div>
                    <StarRating rating={review.nota} size="xs" />
                  </div>

                  <p className="text-sm text-[#3F343A] leading-relaxed">
                    {review.texto}
                  </p>

                  {review.foto && (
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxState({
                          open: true,
                          items: [
                            {
                              src: review.foto!,
                              alt: review.fotoLegenda ?? review.nome,
                              caption: `${review.nome} — ${review.fotoLegenda ?? review.texto}`,
                            },
                          ],
                          index: 0,
                        })
                      }
                      className="block w-20 h-20 rounded-lg overflow-hidden border border-neutral-200 hover:border-[#963F68] transition-colors"
                      aria-label={`Ampliar foto de ${review.nome}`}
                    >
                      <SafeImage
                        src={review.foto}
                        alt={review.fotoLegenda ?? review.nome}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  )}

                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => handleToggleHelpful(review.id)}
                      className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors ${
                        isLiked
                          ? 'text-[#963F68]'
                          : 'text-[#665860] hover:text-[#1C1418]'
                      }`}
                    >
                      <ThumbsUp className={`w-3.5 h-3.5 ${isLiked ? 'fill-[#963F68]/15' : ''}`} />
                      <span className="tabular-nums">
                        Útil ({review.uteis + (isLiked ? 1 : 0)})
                      </span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Trust & CTA below reviews */}
          <div className="max-w-lg mx-auto px-4 sm:px-6 mt-12 space-y-5 text-center">
            <TrustRow centered />
            <button
              type="button"
              onClick={() => setCheckoutOpen(true)}
              className="w-full max-w-sm mx-auto py-3.5 px-6 rounded-xl bg-[#963F68] hover:bg-[#7D3155] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              <span>Comprar agora</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* 11. Perguntas Frequentes (FAQ) */}
        <section id="faq" className="max-w-5xl mx-auto px-4 sm:px-6 py-16 sm:py-20 border-t border-neutral-100">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-5">
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold leading-[1.08] tracking-[-0.02em] text-[#1C1418]">
                Perguntas Frequentes
              </h2>
            </div>

            <div className="md:col-span-7 divide-y divide-neutral-200 border-t border-b border-neutral-200">
              {FAQ_ITEMS.map((item) => {
                const isOpen = openFaqId === item.id;
                return (
                  <div key={item.id} className="py-1">
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                      aria-expanded={isOpen}
                      className="w-full py-4 flex items-center justify-between gap-4 text-left"
                    >
                      <span className="font-display text-base font-bold text-[#1C1418]">
                        {item.pergunta}
                      </span>
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                          isOpen
                            ? 'bg-[#963F68] text-white'
                            : 'bg-[#F8F3F5] text-[#963F68]'
                        }`}
                      >
                        {isOpen ? <Minus className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                    {isOpen && (
                      <div className="pb-4 pr-10 text-sm text-[#665860] leading-relaxed">
                        {item.resposta}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* 12. Calm Minimal Footer */}
      <footer className="bg-[#FAF5F7] border-t border-[#EFE4E9] pt-14 pb-20 sm:pb-14">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-8 text-center">
          <div className="max-w-md mx-auto space-y-2.5">
            <div className="font-display text-2xl font-bold tracking-tight text-[#1C1418]">
              {STORE_INFO.marca}
            </div>
            <p className="text-sm text-[#665860] leading-relaxed">
              {STORE_INFO.resumo}
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => openTracking('')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#963F68] hover:bg-[#7D3155] text-white text-xs font-semibold transition-colors"
              >
                <span>Rastrear pedido</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="text-xs font-medium text-[#665860] hover:text-[#963F68] transition-colors"
              >
                {STORE_INFO.suporte}
              </button>
            </div>
          </div>

          {/* Concise Horizontal Policy Row */}
          <nav
            aria-label="Links institucionais"
            className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-2 text-xs sm:text-sm text-[#52454C] border-t border-[#EBDDE3] pt-7"
          >
            <button
              type="button"
              onClick={() => openTracking('')}
              className="hover:text-[#963F68] transition-colors whitespace-nowrap"
            >
              Rastreio
            </button>
            <span className="text-[#CBBCC3]" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setActivePolicyKey('frete')}
              className="hover:text-[#963F68] transition-colors whitespace-nowrap"
            >
              Envios e prazos
            </button>
            <span className="text-[#CBBCC3]" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setActivePolicyKey('trocas')}
              className="hover:text-[#963F68] transition-colors whitespace-nowrap"
            >
              Trocas e devoluções
            </button>
            <span className="text-[#CBBCC3]" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setActivePolicyKey('privacidade')}
              className="hover:text-[#963F68] transition-colors whitespace-nowrap"
            >
              Privacidade
            </button>
            <span className="text-[#CBBCC3]" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setActivePolicyKey('termos')}
              className="hover:text-[#963F68] transition-colors whitespace-nowrap"
            >
              Termos
            </button>
            <span className="text-[#CBBCC3]" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => {
                window.history.pushState({}, '', '/catalogo');
                setRoutePath('/catalogo');
              }}
              className="hover:text-[#963F68] transition-colors whitespace-nowrap"
            >
              Catálogo
            </button>
            <span className="text-[#CBBCC3]" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => {
                window.history.pushState({}, '', '/admin');
                setRoutePath('/admin');
              }}
              className="hover:text-[#963F68] transition-colors whitespace-nowrap"
            >
              Admin
            </button>
          </nav>

          {/* Legal Notice & Badges */}
          <div className="space-y-4 pt-2 flex flex-col items-center">
            <p className="text-xs text-[#665860] leading-relaxed max-w-xl">
              {STORE_INFO.avisoOficial}
            </p>
            <PaymentBadges centered />
            <div className="text-xs text-[#7D6E76]">
              © 2026 {STORE_INFO.marca}. Todos os direitos reservados.
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Sticky Bottom Buy Bar (<= 15% viewport height) */}
      {showMobileSticky && !checkoutOpen && (
        <div className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-white/95 backdrop-blur-md border-t border-neutral-200 px-4 h-14 flex items-center justify-between gap-3 shadow-[0_-4px_16px_rgba(28,20,24,0.06)]">
          <div className="leading-tight">
            <div className="text-[11px] text-[#665860]">
              {selectedKit.quantidade}{' '}
              {selectedKit.quantidade === 1 ? 'unidade' : 'unidades'} · Envio nacional
            </div>
            <div className="font-display font-bold text-base text-[#1C1418] tabular-nums">
              {formatBRL(selectedKit.preco)}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCheckoutOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-[#963F68] hover:bg-[#7D3155] text-white text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors"
          >
            Comprar agora
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 right-4 z-[60] max-w-xs rounded-xl bg-[#1C1418] text-white px-4 py-3 text-xs font-medium shadow-xl flex items-center gap-2"
        >
          <Check className="w-4 h-4 text-[#4DD48A] shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Interactive Drawers & Modals */}
      <CheckoutDrawer
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        selectedKit={selectedKit}
        onSelectKit={setSelectedKit}
        onOrderCreated={handleOrderCreated}
        onOpenTracking={openTracking}
        onNotify={showToast}
      />

      <MenuDrawer
        isOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
        onNavigate={scrollToSection}
        onOpenPolicy={(key) => setActivePolicyKey(key)}
        onOpenTracking={() => openTracking('')}
        onCopyEmail={handleCopyEmail}
      />

      <SearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        reviews={allReviews}
        onNavigate={scrollToSection}
        onOpenPolicy={(key) => setActivePolicyKey(key)}
      />

      <TrackOrderModal
        isOpen={trackOpen}
        onClose={() => setTrackOpen(false)}
        orders={orders}
        initialCode={trackInitialCode}
      />

      <PolicyModal
        policy={activePolicyKey ? POLICIES[activePolicyKey] ?? null : null}
        onClose={() => setActivePolicyKey(null)}
      />

      <LightboxModal
        isOpen={lightboxState.open}
        items={lightboxState.items}
        index={lightboxState.index}
        onChangeIndex={(i) => setLightboxState((prev) => ({ ...prev, index: i }))}
        onClose={() => setLightboxState((prev) => ({ ...prev, open: false }))}
      />

      <WriteReviewModal
        isOpen={writeReviewOpen}
        onClose={() => setWriteReviewOpen(false)}
        onSubmit={handleAddReview}
      />
    </div>
  );
}
