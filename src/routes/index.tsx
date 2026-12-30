import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  Check,
  ChevronDown,
  Droplets,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import { useState } from "react";
import { CandyFooter, CandyHeader } from "@/components/candy/CandyChrome";
import { formatBRL, loadCart, saveCart } from "@/lib/cart";
import { storePageHead } from "@/lib/store-page-head";

export const Route = createFileRoute("/")({
  head: () => storePageHead("home"),
  component: CandyHomePage,
});

const GALLERY = [
  {
    src: "/assets/aistudio/imgi_3_escova-rosa-frente_cf6b76ea.jpg",
    alt: "Escova rosa Candy Brush vista frontal com cerdas e reservatório transparente",
  },
  {
    src: "/assets/aistudio/imgi_2_escova-rosa-borrifando_fd29ab69.jpg",
    alt: "Escova rosa Candy Brush borrifando névoa fina",
  },
  {
    src: "/assets/aistudio/imgi_4_arte-01_2fb86db4.jpg",
    alt: "Arte oficial Candy Brush destacando o borrifador integrado",
  },
  {
    src: "/assets/aistudio/imgi_5_arte-02_bb1a13fc.jpg",
    alt: "Arte oficial Candy Brush mostrando reservatório transparente",
  },
  {
    src: "/assets/aistudio/imgi_6_arte-03_9aef234c.jpg",
    alt: "Arte oficial Candy Brush destacando cerdas flexíveis",
  },
  {
    src: "/assets/aistudio/imgi_7_arte-04_7fc97a59.jpg",
    alt: "Arte oficial Candy Brush uso prático com uma mão",
  },
  {
    src: "/assets/aistudio/imgi_8_arte-05_0c562d71.jpg",
    alt: "Arte oficial Candy Brush rotina diária e pós-praia",
  },
  {
    src: "/assets/aistudio/imgi_9_arte-06_e3115faa.jpg",
    alt: "Arte oficial Candy Brush sem bateria e sem fios",
  },
];

const LIFESTYLE_SCENES = [
  { src: "/assets/aistudio/imgi_11_cena-01_aae880de.jpg", alt: "Rotina com Candy Brush em uso" },
  { src: "/assets/aistudio/imgi_12_cena-02_f42d83f8.jpg", alt: "Cabelos desembaraçando com névoa" },
  { src: "/assets/aistudio/imgi_13_cena-03_8a28562c.jpg", alt: "Uso em frente ao espelho" },
  { src: "/assets/aistudio/imgi_14_cena-04_3251ebfd.jpg", alt: "Candy Brush na bolsa ou nécessaire" },
  { src: "/assets/aistudio/imgi_15_cena-05_c45496ae.jpg", alt: "Aplicação suave no dia a dia" },
  { src: "/assets/aistudio/imgi_16_cena-06_a1e4ba88.jpg", alt: "Acabamento rosa Candy Brush" },
  { src: "/assets/aistudio/imgi_17_cena-07_6e7f5a6d.jpg", alt: "Detalhe do cabo e reservatório" },
  { src: "/assets/aistudio/imgi_18_cena-08_d32bb6e4.jpg", alt: "Praticidade sem fios" },
  { src: "/assets/aistudio/imgi_19_cena-09_c479a1be.jpg", alt: "Kit pronto para rotina" },
  { src: "/assets/aistudio/imgi_20_cena-10_172bec21.jpg", alt: "Resultado natural após pentear" },
];

const KITS = [
  {
    id: "kit-1",
    label: "1 unidade",
    title: "1 × Escova com borrifador",
    subtitle: "Para a sua rotina diária",
    price: 89.9,
    unitLabel: "R$ 89,90 por unidade",
    badge: null,
  },
  {
    id: "kit-2-rosa",
    label: "2 unidades",
    title: "Kit com 2 escovas rosas",
    subtitle: "Uma para casa e outra para a bolsa.",
    price: 129.9,
    unitLabel: "R$ 64,95 por unidade",
    badge: "Mais escolhido",
  },
  {
    id: "kit-3",
    label: "3 unidades",
    title: "3 × Escova com borrifador",
    subtitle: "Menor preço por unidade no kit.",
    price: 169.9,
    unitLabel: "R$ 56,63 por unidade",
    badge: "Melhor custo",
  },
] as const;

const FAQ_ITEMS = [
  {
    q: "Precisa de pilha, bateria ou tomada?",
    a: "Não. O borrifador funciona por acionamento mecânico no próprio cabo — pronto para usar em qualquer lugar.",
  },
  {
    q: "Qual líquido posso colocar no reservatório?",
    a: "Recomendamos água limpa ou água filtrada. Se desejar, pode usar pequenas quantidades de leave-in bem diluído, enxaguando o reservatório periodicamente.",
  },
  {
    q: "Serve para cabelos cacheados, ondulados ou lisos?",
    a: "Sim. As cerdas flexíveis combinadas com a névoa fina reduzem o atrito em diferentes curvaturas sem puxar os fios.",
  },
  {
    q: "Como funciona o envio e o rastreio?",
    a: "O frete é grátis para todo o Brasil via Correios, com despacho em até 24h úteis após a confirmação do pagamento e código de rastreio enviado por e-mail.",
  },
  {
    q: "E se eu quiser trocar ou devolver?",
    a: "Você tem até 30 dias para solicitar troca ou devolução simples entrando em contato com o suporte oficial.",
  },
];

function CandyHomePage() {
  const navigate = useNavigate();
  const [activePhoto, setActivePhoto] = useState(0);
  const [selectedKit, setSelectedKit] = useState<(typeof KITS)[number]["id"]>("kit-2-rosa");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const currentKit = KITS.find((k) => k.id === selectedKit) ?? KITS[0];

  function handleBuyNow(kitId: string = selectedKit) {
    const existing = loadCart();
    saveCart({
      ...existing,
      items: [{ id: kitId, qty: 1 }],
      pix: null,
    });
    void navigate({ to: "/checkout" });
  }

  return (
    <div className="min-h-screen bg-[#FBFBFD] text-[#0F172A]">
      <CandyHeader />

      {/* HERO / PDP */}
      <section className="mx-auto max-w-6xl px-4 pb-14 pt-8 sm:px-6 lg:pt-12">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          {/* Galeria */}
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <img
                src={GALLERY[activePhoto]?.src}
                alt={GALLERY[activePhoto]?.alt}
                className="aspect-square w-full object-cover"
              />
            </div>
            <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-8">
              {GALLERY.map((img, i) => (
                <button
                  key={img.src}
                  type="button"
                  onClick={() => setActivePhoto(i)}
                  className={`overflow-hidden rounded-lg border-2 transition-all ${
                    activePhoto === i
                      ? "border-[#963F68] ring-2 ring-[#963F68]/20"
                      : "border-transparent opacity-75 hover:opacity-100"
                  }`}
                >
                  <img src={img.src} alt={img.alt} className="aspect-square w-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          {/* Compra */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#963F68]">
              Rosa · Reservatório transparente
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
              Água e cerdas no mesmo gesto.
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              Umedeça e desembaraçe com uma mão, sem pausas. Reservatório transparente, cerdas
              flexíveis e encaixe leve para o dia a dia.
            </p>

            {/* Escolha o seu ritmo */}
            <div className="mt-7">
              <div className="flex items-baseline justify-between">
                <h2 className="text-sm font-semibold text-[#0F172A]">Escolha o seu ritmo.</h2>
                <span className="text-xs text-slate-500">Uma ou mais para manter sempre à mão</span>
              </div>

              <div className="mt-3 space-y-2.5">
                {KITS.map((kit) => {
                  const active = selectedKit === kit.id;
                  return (
                    <button
                      key={kit.id}
                      type="button"
                      onClick={() => setSelectedKit(kit.id)}
                      className={`w-full rounded-xl border p-4 text-left transition-all ${
                        active
                          ? "border-[#963F68] bg-[#FDF2F8]/60 ring-1 ring-[#963F68]"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <span
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                              active
                                ? "border-[#963F68] bg-[#963F68] text-white"
                                : "border-slate-300 bg-white"
                            }`}
                          >
                            {active && <Check className="h-3 w-3" />}
                          </span>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-[#0F172A]">{kit.title}</span>
                              {kit.badge && (
                                <span className="rounded-md bg-[#963F68]/10 px-2 py-0.5 text-[11px] font-semibold text-[#963F68]">
                                  {kit.badge}
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-slate-500">{kit.subtitle}</p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-base font-bold text-[#0F172A]">{formatBRL(kit.price)}</p>
                          <p className="text-[11px] text-slate-500">{kit.unitLabel}</p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Brinde incluso */}
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-[#10B981]/30 bg-[#10B981]/5 p-3">
              <img
                src="/assets/candybrush/pente_limpeza_brinde_1798645377830.jpg"
                alt="Pente de limpeza brinde"
                className="h-12 w-12 rounded-lg object-cover border border-slate-200 bg-white"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#065F46]">
                  Brinde incluso hoje · Pente de limpeza para cerdas
                </p>
                <p className="text-[11px] text-slate-600">Adicionado automaticamente no seu pedido</p>
              </div>
            </div>

            {/* CTA */}
            <button
              type="button"
              onClick={() => handleBuyNow()}
              className="mt-5 w-full rounded-xl bg-[#963F68] py-4 text-base font-semibold text-white shadow-sm transition-colors hover:bg-[#7f3357]"
            >
              Comprar agora · {formatBRL(currentKit.price)}
            </button>

            <a
              href="#como-funciona"
              className="mt-3 block text-center text-sm font-medium text-[#963F68] hover:underline"
            >
              Ver como funciona
            </a>

            <div className="mt-6 grid grid-cols-3 gap-2 border-t border-slate-200 pt-5 text-center text-[11px] text-slate-600">
              <div className="flex flex-col items-center gap-1.5">
                <Truck className="h-4 w-4 text-[#963F68]" />
                <span>Frete grátis BR</span>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <PackageCheck className="h-4 w-4 text-[#963F68]" />
                <span>Código de rastreio</span>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#10B981]" />
                <span>30 dias p/ troca</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BENEFÍCIOS */}
      <section className="border-y border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight text-[#0F172A]">
              Sem fios. Sem troca de peça.
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Pronta para usar no banho, no pós-praia ou na correria.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                icon: Droplets,
                title: "Reservatório transparente",
                desc: "Acompanhe o nível de água num relance e reabasteça em segundos diretamente no cabo.",
              },
              {
                icon: Sparkles,
                title: "Cerdas flexíveis",
                desc: "Deslizam com menos atrito nos fios secos ou úmidos, reduzindo nós sem quebrar.",
              },
              {
                icon: Check,
                title: "Sem bateria",
                desc: "Acionamento mecânico preciso. Funciona sempre que você precisar, dentro ou fora de casa.",
              },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl border border-slate-200 bg-[#FBFBFD] p-6">
                <item.icon className="h-6 w-6 text-[#963F68]" />
                <h3 className="mt-4 text-lg font-semibold text-[#0F172A]">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* COMO USAR */}
      <section id="como-funciona" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="text-3xl font-bold tracking-tight text-[#0F172A]">Como usar</h2>
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            [
              "01",
              "Encha o reservatório",
              "Gire a base transparente do cabo e coloque água limpa até a marca indicada.",
            ],
            [
              "02",
              "Umedeça a mecha",
              "Acione o borrifador integrado para soltar uma névoa fina direto no comprimento.",
            ],
            [
              "03",
              "Penteie com a mesma mão",
              "Desembarace das pontas à raiz sem alternar entre escova e borrifador.",
            ],
          ].map(([num, title, desc]) => (
            <div key={num} className="rounded-2xl border border-slate-200 bg-white p-6">
              <span className="text-xs font-bold tracking-widest text-[#963F68]">{num}</span>
              <h3 className="mt-2 text-lg font-semibold text-[#0F172A]">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CENAS REAIS (TODAS AS 10 FOTOS OFICIAIS) */}
      <section className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-3xl font-bold tracking-tight text-[#0F172A]">Feita para repetir.</h2>
              <p className="mt-2 text-base text-slate-600">
                Fotos reais do produto em uso no dia a dia.
              </p>
            </div>
            <Link
              to="/catalogo"
              className="text-sm font-semibold text-[#963F68] hover:underline"
            >
              Ver catálogo completo (20 itens) →
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {LIFESTYLE_SCENES.map((scene) => (
              <div
                key={scene.src}
                className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
              >
                <img
                  src={scene.src}
                  alt={scene.alt}
                  loading="lazy"
                  className="aspect-square w-full object-cover"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h2 className="text-center text-3xl font-bold tracking-tight text-[#0F172A]">
          Perguntas frequentes
        </h2>
        <div className="mt-8 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[#0F172A]"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="px-5 pb-4 text-sm leading-relaxed text-slate-600">{item.a}</p>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 text-center">
          <h3 className="text-lg font-semibold text-[#0F172A]">Já comprou a sua Candy Brush?</h3>
          <p className="mt-1 text-sm text-slate-600">
            Acompanhamento de envio claro e suporte direto.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Link
              to="/rastreio"
              className="rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-slate-50"
            >
              Rastrear pedido
            </Link>
            <button
              type="button"
              onClick={() => handleBuyNow("kit-2-rosa")}
              className="rounded-full bg-[#963F68] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#7f3357]"
            >
              Escolher meu kit
            </button>
          </div>
        </div>
      </section>

      <CandyFooter />
    </div>
  );
}
