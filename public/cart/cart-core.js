// Regras de carrinho, precificação autoritativa e validação da loja Candy Brush.
// Consumido tanto pelo frontend quanto pelos roteadores server-side (LiberPay / VtxPag).
export const FREE_SHIPPING_MIN = 0; // Frete grátis em todos os pedidos Candy Brush
export const FLAT_SHIPPING = 0;
export const MAX_ORDER_VALUE = Infinity;
export const MAX_INSTALLMENTS = 5;

const round2 = (n) => Math.round(n * 100) / 100;

export const COUPONS = {
  VOLTA10: 0.1,
  CANDY10: 0.1,
  CANDY15: 0.15,
  RECOMPRA15: 0.15,
  FICA10: 0.1,
  FICA15: 0.15,
  PIX10: 0.1,
};

export const PRODUCT_NAME = "Candy Brush";

export const KITS = [
  {
    id: "kit-1",
    option: "1 unidade",
    title: "Escova desembaraçadora rosa com borrifador integrado",
    packs: 1,
    dose: "1 unidade",
    price: 89.9,
    oldPrice: 129.9,
    image: "/assets/aistudio/imgi_3_escova-rosa-frente_cf6b76ea.jpg",
    bundle: false,
  },
  {
    id: "kit-2-rosa",
    option: "2 unidades",
    title: "Kit com 2 escovas rosas",
    packs: 2,
    dose: "2 unidades",
    price: 129.9,
    oldPrice: 179.8,
    image: "/assets/aistudio/imgi_4_arte-01_2fb86db4.jpg",
    bundle: true,
  },
  {
    id: "kit-3",
    option: "3 unidades",
    title: "Kit Família · 3 escovas rosas",
    packs: 3,
    dose: "3 unidades",
    price: 169.9,
    oldPrice: 269.7,
    image: "/assets/candybrush/kit_tres_escovas_catalogo_1798652515387.jpg",
    bundle: true,
  },
];

export const MIX_PRODUCT = KITS[0];
export const PACK_DISCOUNT = { 2: 0.1, 3: 0.2 };
export const FLAVOR_SLUGS = ["rosa"];
export const BUNDLES = [KITS[1], KITS[2]];
export const FREE_CHOICE_SIZES = [];
export function freeChoiceId() {
  return "kit-1";
}

export const BUMP = {
  id: "cb-pente-extra",
  option: "Acessório",
  title: "Pente de limpeza extra para cerdas",
  packs: 1,
  dose: "1 unidade",
  price: 19.9,
  oldPrice: 34.9,
  image: "/assets/candybrush/pente_limpeza_brinde_1798645377830.jpg",
};

export const GIFT_PRODUCTS = [];
export const NATAL_PRODUCTS = [];
export const AMOR_PRODUCTS = [];
export const PANETONE_PRODUCTS = [];

// Todos os 20 SKUs do catálogo Candy Brush apontam para os 3 kits principais (sempre com preço server-side).
export const CATALOG_PRODUCTS = [
  { id: "CB-001", kitId: "kit-1", option: "Rosa · 1 unidade", title: "Escova desembaraçadora rosa com borrifador integrado", packs: 1, dose: "1 unidade", price: 89.9, oldPrice: 129.9, image: "/assets/aistudio/imgi_3_escova-rosa-frente_cf6b76ea.jpg" },
  { id: "CB-002", kitId: "kit-2-rosa", option: "Rosa · 2 unidades", title: "Kit com 2 escovas rosas Candy Brush", packs: 2, dose: "2 unidades", price: 129.9, oldPrice: 179.8, image: "/assets/aistudio/imgi_4_arte-01_2fb86db4.jpg" },
  { id: "CB-003", kitId: "kit-3", option: "Rosa · 3 unidades", title: "Kit Família · 3 escovas rosas Candy Brush", packs: 3, dose: "3 unidades", price: 169.9, oldPrice: 269.7, image: "/assets/candybrush/kit_tres_escovas_catalogo_1798652515387.jpg" },
  { id: "CB-004", kitId: "kit-1", option: "Rosa · 1 unidade", title: "Escova com borrifador · névoa fina integrada", packs: 1, dose: "1 unidade", price: 89.9, oldPrice: 129.9, image: "/assets/aistudio/imgi_2_escova-rosa-borrifando_fd29ab69.jpg" },
  { id: "CB-005", kitId: "kit-1", option: "Rosa · 1 unidade", title: "Escova Candy Brush · reservatório transparente", packs: 1, dose: "1 unidade", price: 89.9, oldPrice: 129.9, image: "/assets/aistudio/imgi_5_arte-02_bb1a13fc.jpg" },
  { id: "CB-006", kitId: "kit-1", option: "Rosa · 1 unidade", title: "Escova desembaraçadora · cerdas flexíveis", packs: 1, dose: "1 unidade", price: 89.9, oldPrice: 129.9, image: "/assets/aistudio/imgi_6_arte-03_9aef234c.jpg" },
  { id: "CB-007", kitId: "kit-1", option: "Rosa · 1 unidade", title: "Escova Candy Brush · uso com uma mão", packs: 1, dose: "1 unidade", price: 89.9, oldPrice: 129.9, image: "/assets/aistudio/imgi_7_arte-04_7fc97a59.jpg" },
  { id: "CB-008", kitId: "kit-1", option: "Rosa · 1 unidade", title: "Escova desembaraçadora · pós-banho e praia", packs: 1, dose: "1 unidade", price: 89.9, oldPrice: 129.9, image: "/assets/aistudio/imgi_8_arte-05_0c562d71.jpg" },
  { id: "CB-009", kitId: "kit-1", option: "Rosa · 1 unidade", title: "Escova com borrifador · sem fios e sem bateria", packs: 1, dose: "1 unidade", price: 89.9, oldPrice: 129.9, image: "/assets/aistudio/imgi_9_arte-06_e3115faa.jpg" },
  { id: "CB-010", kitId: "kit-1", option: "Rosa · 1 unidade", title: "Candy Brush · rotina matinal sem nós", packs: 1, dose: "1 unidade", price: 89.9, oldPrice: 129.9, image: "/assets/aistudio/imgi_11_cena-01_aae880de.jpg" },
  { id: "CB-011", kitId: "kit-1", option: "Rosa · 1 unidade", title: "Candy Brush · cabelos cacheados e ondulados", packs: 1, dose: "1 unidade", price: 89.9, oldPrice: 129.9, image: "/assets/aistudio/imgi_12_cena-02_f42d83f8.jpg" },
  { id: "CB-012", kitId: "kit-1", option: "Rosa · 1 unidade", title: "Candy Brush · penteado rápido no espelho", packs: 1, dose: "1 unidade", price: 89.9, oldPrice: 129.9, image: "/assets/aistudio/imgi_13_cena-03_8a28562c.jpg" },
  { id: "CB-013", kitId: "kit-1", option: "Rosa · 1 unidade", title: "Candy Brush · ideal para bolsa e nécessaire", packs: 1, dose: "1 unidade", price: 89.9, oldPrice: 129.9, image: "/assets/aistudio/imgi_14_cena-04_3251ebfd.jpg" },
  { id: "CB-014", kitId: "kit-1", option: "Rosa · 1 unidade", title: "Candy Brush · fios lisos e sensíveis", packs: 1, dose: "1 unidade", price: 89.9, oldPrice: 129.9, image: "/assets/aistudio/imgi_15_cena-05_c45496ae.jpg" },
  { id: "CB-015", kitId: "kit-2-rosa", option: "Rosa · 2 unidades", title: "Dupla Candy Brush · casa e bolsa", packs: 2, dose: "2 unidades", price: 129.9, oldPrice: 179.8, image: "/assets/aistudio/imgi_16_cena-06_a1e4ba88.jpg" },
  { id: "CB-016", kitId: "kit-1", option: "Rosa · 1 unidade", title: "Candy Brush · uso infantil sem puxões", packs: 1, dose: "1 unidade", price: 89.9, oldPrice: 129.9, image: "/assets/aistudio/imgi_17_cena-07_6e7f5a6d.jpg" },
  { id: "CB-017", kitId: "kit-1", option: "Rosa · 1 unidade", title: "Candy Brush · revitalização ao longo do dia", packs: 1, dose: "1 unidade", price: 89.9, oldPrice: 129.9, image: "/assets/aistudio/imgi_18_cena-08_d32bb6e4.jpg" },
  { id: "CB-018", kitId: "kit-2-rosa", option: "Rosa · 2 unidades", title: "Dupla Candy Brush · presente prático", packs: 2, dose: "2 unidades", price: 129.9, oldPrice: 179.8, image: "/assets/aistudio/imgi_19_cena-09_c479a1be.jpg" },
  { id: "CB-019", kitId: "kit-3", option: "Rosa · 3 unidades", title: "Trio Candy Brush · melhor custo por unidade", packs: 3, dose: "3 unidades", price: 169.9, oldPrice: 269.7, image: "/assets/aistudio/imgi_20_cena-10_172bec21.jpg" },
  { id: "CB-020", kitId: "kit-1", option: "Rosa · 1 unidade + Brinde", title: "Candy Brush + Pente de limpeza (brinde)", packs: 1, dose: "1 unidade + brinde", price: 89.9, oldPrice: 149.8, image: "/assets/candybrush/pente_limpeza_brinde_1798645377830.jpg" },
];

const ALL_PRODUCTS = [...KITS, BUMP, ...CATALOG_PRODUCTS];

export function findKit(idOrOption) {
  const key = String(idOrOption || "").trim();
  if (!key) return null;
  const lower = key.toLowerCase();
  return (
    ALL_PRODUCTS.find((p) => p.id === key || p.id.toLowerCase() === lower) ||
    KITS.find((k) => k.option.toLowerCase() === lower || k.title.toLowerCase() === lower) ||
    null
  );
}

export function isSellableKit(idOrKit) {
  if (!idOrKit) return false;
  if (typeof idOrKit === "string") return Boolean(findKit(idOrKit));
  return Boolean(findKit(idOrKit.id));
}

export function addItem(items, kitId, qty = 1) {
  const kit = findKit(kitId);
  if (!kit) return items;
  const list = [...(items || [])];
  const existing = list.find((i) => i.id === kit.id);
  if (existing) {
    existing.qty = Math.min(20, existing.qty + qty);
  } else {
    list.push({ id: kit.id, qty: Math.min(20, Math.max(1, qty)) });
  }
  return list;
}

export function setQty(items, kitId, qty) {
  const n = Math.max(0, Math.min(20, Number(qty) || 0));
  if (n === 0) return (items || []).filter((i) => i.id !== kitId);
  return (items || []).map((i) => (i.id === kitId ? { ...i, qty: n } : i));
}

export function exceedsOrderLimit() {
  return false;
}
export const addItemLimited = addItem;
export const setQtyLimited = setQty;
export function consolidatePacks(items) {
  return items;
}

export function normalizeCoupon(code) {
  const clean = String(code || "").trim().toUpperCase();
  return clean && COUPONS[clean] ? clean : null;
}

export function isValidCep(cep) {
  return /^\d{8}$/.test(String(cep || "").replace(/\D/g, ""));
}

export const DISPATCH_ORIGIN = "São Paulo - SP";

export const SHIPPING_METHODS = [
  {
    id: "correios-gratis",
    carrier: "Correios",
    name: "Correios Grátis",
    service: "Envio Econômico",
    label: "Correios Grátis",
    description: "Envio econômico com código de rastreio · 7 a 12 dias úteis",
    price: 0,
    eta: "7 a 12 dias úteis",
    logo: "",
    badge: "Grátis",
  },
  {
    id: "sedex",
    carrier: "Correios",
    name: "Correios SEDEX",
    service: "SEDEX Prioritário",
    label: "Correios SEDEX",
    description: "Envio prioritário com código de rastreio · 3 a 5 dias úteis",
    price: 19.9,
    eta: "3 a 5 dias úteis",
    logo: "",
    badge: null,
  },
  {
    id: "correios-expresso",
    carrier: "Expresso",
    name: "Expresso VIP",
    service: "Despacho no mesmo dia",
    label: "Expresso VIP",
    description: "Despacho prioritário no mesmo dia útil · 2 a 4 dias úteis",
    price: 29.9,
    eta: "2 a 4 dias úteis",
    logo: "",
    badge: "Mais rápido",
  },
];

export function findShippingMethod(id) {
  return SHIPPING_METHODS.find((m) => m.id === id) || null;
}

export function summarize(items, { coupon = null, cep = null, method = "pix", shippingMethod = null } = {}) {
  const isCard = method === "card";
  const lines = (items || [])
    .map((i) => ({ ...i, kit: findKit(i.id) }))
    .filter((l) => l.kit && l.qty > 0)
    .map((l) => (l.kit.id === BUMP.id ? { ...l, qty: 1 } : l));
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const promoSubtotal = round2(lines.reduce((s, l) => s + l.kit.price * l.qty, 0));
  const oldSubtotal = round2(lines.reduce((s, l) => s + (l.kit.oldPrice || l.kit.price) * l.qty, 0));
  const subtotal = promoSubtotal;
  const normalizedCoupon = normalizeCoupon(coupon);
  const rate = !isCard && normalizedCoupon ? COUPONS[normalizedCoupon] : 0;
  const discount = round2(subtotal * rate);
  const freeShipping = count > 0;
  const selectedShip = shippingMethod ? findShippingMethod(shippingMethod) : SHIPPING_METHODS[0];
  let shipping = 0;
  if (count > 0 && selectedShip) {
    shipping = selectedShip.price;
  } else if (count > 0 && isValidCep(cep)) {
    shipping = 0;
  }
  const total = round2(Math.max(0, subtotal - discount + (shipping || 0)));
  const installment = round2(total / MAX_INSTALLMENTS);
  return {
    lines,
    count,
    subtotal,
    oldSubtotal,
    discount,
    freeShipping,
    remainingForFree: 0,
    progress: 1,
    shipping,
    shippingMethod: selectedShip ? selectedShip.id : "correios-gratis",
    total,
    installment,
  };
}

export function formatBRL(n) {
  return "R$ " + Number(n || 0).toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export const toCents = (n) => Math.round(Number(n || 0) * 100);

export function isValidCpf(value) {
  const d = String(value || "").replace(/\D/g, "");
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const check = (len) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(d[i]) * (len + 1 - i);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return check(9) === Number(d[9]) && check(10) === Number(d[10]);
}

export function isValidPhone(value) {
  return /^\d{10,11}$/.test(String(value || "").replace(/\D/g, ""));
}

export function buildOrder(items, { coupon = null, cep = null, method = "pix", shippingMethod = null } = {}, origin = "") {
  const isCard = method === "card";
  const summary = summarize(items, { coupon: isCard ? null : coupon, cep, method, shippingMethod });
  const products = summary.lines.map(({ kit, qty }) => ({
    code: kit.id,
    name: `${PRODUCT_NAME} (${kit.title})`,
    unit_price: toCents(kit.price),
    quantity: qty,
    image_url: /^https?:/.test(kit.image) ? kit.image : origin + kit.image,
  }));
  const productsCents = products.reduce((s, p) => s + p.unit_price * p.quantity, 0);
  const shipping = toCents(summary.shipping || 0);
  const discount = toCents(summary.discount);
  return {
    summary,
    products,
    totals: {
      products: productsCents,
      shipping,
      discount,
      total: productsCents + shipping - discount,
      currency: "BRL",
    },
  };
}
