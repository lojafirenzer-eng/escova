export interface OfferKit {
  chave: string;
  nome: string;
  quantidade: number;
  preco: number;
  anterior: number;
  descontoAlvo: number;
  descricao?: string;
  destaque?: string;
}

export interface GalleryItem {
  id: string;
  src: string;
  alt: string;
  caption: string;
  objectPosition?: string;
  scale?: number;
  isDualKit?: boolean;
  overlayTone?: string;
}

export interface EditorialPoster {
  id: string;
  headline: string;
  subline?: string;
  src: string;
  alt: string;
  caption: string;
  textColor: 'light' | 'wine';
  textPosition: 'left' | 'top-left' | 'top-center';
  isDualKit?: boolean;
  objectPosition?: string;
  scrimClass: string;
}

export interface ReviewItem {
  id: string;
  nome: string;
  texto: string;
  nota: number;
  data: string;
  cidade: string;
  verificado: boolean;
  foto?: string;
  fotoLegenda?: string;
  uteis: number;
}

export interface PolicyContent {
  id: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface OrderRecord {
  codigo: string;
  criadoEm: string;
  statusEtapa: number; // 0: recebido, 1: aprovado, 2: separação, 3: enviado, 4: entregue
  kit: OfferKit;
  adicionalExtra: boolean;
  pagamento: 'pix' | 'cartao' | 'boleto';
  parcelas?: number;
  subtotal: number;
  descontoPix: number;
  total: number;
  cliente: {
    nome: string;
    email: string;
    telefone: string;
    cpf: string;
  };
  endereco: {
    cep: string;
    rua: string;
    numero: string;
    complemento?: string;
    bairro: string;
    cidade: string;
    estado: string;
  };
  freteNome?: string;
  freteValor?: number;
}

export const IMAGES = {
  principal: '/assets/aistudio/imgi_2_escova-rosa-borrifando_fd29ab69.jpg',
  borrifando: '/assets/aistudio/imgi_2_escova-rosa-borrifando_fd29ab69.jpg',
  frente: '/assets/aistudio/imgi_3_escova-rosa-frente_cf6b76ea.jpg',
  arte01: '/assets/aistudio/imgi_4_arte-01_2fb86db4.jpg',
  arte02: '/assets/aistudio/imgi_5_arte-02_bb1a13fc.jpg',
  arte03: '/assets/aistudio/imgi_6_arte-03_9aef234c.jpg',
  arte04: '/assets/aistudio/imgi_7_arte-04_7fc97a59.jpg',
  arte05: '/assets/aistudio/imgi_8_arte-05_0c562d71.jpg',
  arte06: '/assets/aistudio/imgi_9_arte-06_e3115faa.jpg',
  cena01: '/assets/aistudio/imgi_11_cena-01_aae880de.jpg',
  cena02: '/assets/aistudio/imgi_12_cena-02_f42d83f8.jpg',
  cena03: '/assets/aistudio/imgi_13_cena-03_8a28562c.jpg',
  cena04: '/assets/aistudio/imgi_14_cena-04_3251ebfd.jpg',
  cena05: '/assets/aistudio/imgi_15_cena-05_c45496ae.jpg',
  cena06: '/assets/aistudio/imgi_16_cena-06_a1e4ba88.jpg',
  cena07: '/assets/aistudio/imgi_17_cena-07_6e7f5a6d.jpg',
  cena08: '/assets/aistudio/imgi_18_cena-08_d32bb6e4.jpg',
  cena09: '/assets/aistudio/imgi_19_cena-09_c479a1be.jpg',
  cena10: '/assets/aistudio/imgi_20_cena-10_172bec21.jpg',
  penteBrinde: '/src/assets/images/pente_limpeza_brinde_1798645377830.jpg',
};

export interface ShippingMethod {
  id: string;
  title: string;
  turnaround: string;
  priceRaw: number;
  badge?: string;
}

export const SHIPPING_METHODS: ShippingMethod[] = [
  {
    id: 'pac',
    title: 'PAC - Correios',
    turnaround: '5 a 15 dias',
    priceRaw: 0,
    badge: 'Grátis',
  },
  {
    id: 'sedex',
    title: 'Sedex - Correios',
    turnaround: '2 a 5 dias',
    priceRaw: 14.91,
  },
  {
    id: 'full',
    title: 'Envio FULL',
    turnaround: 'Entrega garantida',
    priceRaw: 20.41,
  },
];

export const CHECKOUT_INSTALLMENTS = [
  { key: 1, tax: 9.5 },
  { key: 2, tax: 13 },
  { key: 3, tax: 15 },
  { key: 4, tax: 16 },
  { key: 5, tax: 17 },
];

export const STORE_INFO = {
  marca: 'Candy Brush',
  nome: 'Água e cerdas no mesmo gesto.',
  nomeCurto: 'Escova com borrifador',
  variante: 'Rosa · Reservatório transparente',
  corAcento: '#963F68',
  resumo: 'Umedeça e desembaraçe com uma mão, sem pausas.',
  subtituloTecnico:
    'Reservatório transparente, cerdas flexíveis e encaixe leve para o dia a dia.',
  barraSuperior: 'Envio para todo o Brasil · Troca simples em até 7 dias',
  suporte: 'candybrush@centralclientebrasil.com',
  avisoOficial:
    'Compra direta pelo site oficial Candy Brush. Valores e condições exibidos aqui correspondem ao envio nacional.',
  notaBase: 5.0,
  qtdAvaliacoesBase: 3449,
  vendidos: 9923,
};

export const OFERTAS: OfferKit[] = [
  {
    chave: 'kit-1',
    nome: '1 × Escova com borrifador',
    quantidade: 1,
    preco: 89.9,
    anterior: 89.9,
    descontoAlvo: 0,
    descricao: 'Para a rotina diária.',
  },
  {
    chave: 'kit-2-rosa',
    nome: 'Kit com 2 escovas rosas',
    quantidade: 2,
    preco: 129.9,
    anterior: 179.8,
    descontoAlvo: 0,
    descricao: 'Uma em casa e outra na bolsa.',
    destaque: 'Mais escolhido',
  },
  {
    chave: 'kit-3',
    nome: '3 × Escova com borrifador',
    quantidade: 3,
    preco: 169.9,
    anterior: 269.7,
    descontoAlvo: 0,
    descricao: 'Para dividir ou manter em vários lugares.',
  },
];

export const HERO_GALLERY: GalleryItem[] = [
  {
    id: 'g-1',
    src: IMAGES.borrifando,
    alt: 'Escova rosa Candy Brush MistBrush borrifando névoa fina ao lado da embalagem oficial',
    caption: 'Escova rosa com borrifador em uso, ao lado da embalagem oficial Candy Brush MistBrush.',
  },
  {
    id: 'g-2',
    src: IMAGES.frente,
    alt: 'Vista frontal da escova rosa com cerdas e reservatório transparente',
    caption: 'Vista frontal da escova rosa, com cerdas pretas de pontas arredondadas e reservatório transparente.',
  },
  {
    id: 'g-3',
    src: IMAGES.arte01,
    alt: 'Escova rosa com borrifador integrado em fundo vinho — Borrife e penteie',
    caption: 'Escova rosa com borrifador integrado em fundo vinho.',
  },
  {
    id: 'g-4',
    src: IMAGES.arte02,
    alt: 'Detalhe do borrifador e das cerdas da escova rosa — Borrifador integrado',
    caption: 'Detalhe do borrifador integrado e das cerdas da escova rosa.',
  },
  {
    id: 'g-5',
    src: IMAGES.arte03,
    alt: 'Cerdas pretas de pontas rosas e centro da escova — Cerdas e spray juntos',
    caption: 'Cerdas pretas de pontas rosas e centro massageador junto ao spray.',
  },
  {
    id: 'g-6',
    src: IMAGES.arte04,
    alt: 'Reservatório transparente no cabo da escova rosa',
    caption: 'Reservatório transparente no cabo da escova rosa.',
  },
  {
    id: 'g-7',
    src: IMAGES.arte05,
    alt: 'Escova rosa na bancada de cuidados com o cabelo — Pronta para a rotina',
    caption: 'Escova rosa na bancada de cuidados com o cabelo.',
  },
  {
    id: 'g-8',
    src: IMAGES.arte06,
    alt: 'Duas escovas rosas com borrifador no kit',
    caption: 'Duas escovas rosas com borrifador no kit.',
  },
  {
    id: 'g-9',
    src: IMAGES.cena10,
    alt: 'Duas escovas rosas do kit sobre a cama',
    caption: 'Duas escovas rosas do kit em foto real sobre a cama.',
  },
];

export const EDITORIAL_POSTERS: EditorialPoster[] = [
  {
    id: 'arte-1',
    headline: 'Borrife e penteie',
    src: IMAGES.arte01,
    alt: 'Escova rosa com borrifador integrado em fundo vinho.',
    caption: 'Escova rosa com borrifador integrado em fundo vinho.',
    textColor: 'light',
    textPosition: 'left',
    scrimClass: '',
  },
  {
    id: 'arte-2',
    headline: 'Borrifador integrado',
    src: IMAGES.arte02,
    alt: 'Detalhe do borrifador e das cerdas da escova rosa.',
    caption: 'Detalhe do borrifador e das cerdas da escova rosa.',
    textColor: 'wine',
    textPosition: 'top-left',
    scrimClass: '',
  },
  {
    id: 'arte-3',
    headline: 'Cerdas e spray juntos',
    src: IMAGES.arte03,
    alt: 'Cerdas pretas de pontas rosas e centro da escova.',
    caption: 'Cerdas pretas de pontas rosas e centro da escova.',
    textColor: 'wine',
    textPosition: 'top-center',
    scrimClass: '',
  },
  {
    id: 'arte-4',
    headline: 'Reservatório no cabo',
    src: IMAGES.arte04,
    alt: 'Reservatório transparente no cabo da escova rosa.',
    caption: 'Reservatório transparente no cabo da escova rosa.',
    textColor: 'light',
    textPosition: 'left',
    scrimClass: '',
  },
  {
    id: 'arte-5',
    headline: 'Pronta para a rotina',
    src: IMAGES.arte05,
    alt: 'Escova rosa na bancada de cuidados com o cabelo.',
    caption: 'Escova rosa na bancada de cuidados com o cabelo.',
    textColor: 'wine',
    textPosition: 'top-center',
    scrimClass: '',
  },
  {
    id: 'arte-6',
    headline: 'Duas escovas no kit',
    src: IMAGES.arte06,
    alt: 'Duas escovas rosas com borrifador no kit.',
    caption: 'Duas escovas rosas com borrifador no kit.',
    textColor: 'light',
    textPosition: 'top-center',
    scrimClass: '',
  },
];

export const PASSOS_USO = [
  {
    numero: '01',
    titulo: 'Encha o reservatório',
    descricao: 'Coloque água limpa no reservatório transparente do cabo.',
  },
  {
    numero: '02',
    titulo: 'Umedeça a mecha',
    descricao: 'Acione o borrifador integrado para aplicar uma névoa leve.',
  },
  {
    numero: '03',
    titulo: 'Penteie por partes',
    descricao: 'Passe as cerdas pela mecha e borrife novamente se necessário.',
  },
  {
    numero: '04',
    titulo: 'Limpe após o uso',
    descricao: 'Esvazie e limpe o reservatório regularmente.',
  },
];

export const ESPECIFICACOES = [
  {
    label: 'Cor confirmada',
    valor: 'Rosa, com cerdas pretas e reservatório transparente',
  },
  {
    label: 'Alimentação',
    valor: 'Manual, sem bateria ou cabo',
  },
  {
    label: 'Pulverização declarada pela fonte',
    valor: '0,25 cc por acionamento',
  },
];

export const DETALHES_PRODUTO = [
  {
    id: 'd-1',
    pergunta: 'Como a escova borrifa?',
    resposta:
      'O botão integrado aciona a névoa enquanto você segura e passa a escova pela mecha.',
  },
  {
    id: 'd-2',
    pergunta: 'O reservatório é recarregável?',
    resposta:
      'Sim. O reservatório transparente fica no cabo; a fonte recomenda água limpa e limpeza regular.',
  },
  {
    id: 'd-3',
    pergunta: 'O que vem no kit?',
    resposta:
      'No kit selecionado, você recebe 1, 2 ou 3 escovas rosas do mesmo modelo, cada uma com borrifador e reservatório integrados.',
  },
  {
    id: 'd-4',
    pergunta: 'Precisa carregar?',
    resposta:
      'Não. O mecanismo é manual e dispensa bateria e cabo.',
  },
];

export const COMPARATIVO = [
  {
    problema: 'Alternar entre frasco e escova',
    solucao: 'Borrife e penteie com a mesma mão',
  },
  {
    problema: 'Frasco separado na rotina',
    solucao: 'Reservatório no cabo da escova',
  },
  {
    problema: 'Carregar bateria',
    solucao: 'Acionamento manual sem cabo',
  },
];

export const FAQ_ITEMS = [
  {
    id: 'f-1',
    pergunta: 'Posso usar no cabelo seco?',
    resposta:
      'A fonte indica uso em cabelo seco ou molhado. Umedeça levemente a mecha antes de pentear se desejar.',
  },
  {
    id: 'f-2',
    pergunta: 'Serve para cachos?',
    resposta:
      'A fonte apresenta o uso para cabelos cacheados, ondulados, lisos e texturizados. Trabalhe por mechas.',
  },
  {
    id: 'f-3',
    pergunta: 'Que líquido colocar?',
    resposta:
      'A fonte recomenda água limpa. Para fórmula capilar, indica apenas produto à base de água e de baixa viscosidade, seguido de limpeza do reservatório.',
  },
];

export const INITIAL_REVIEWS: ReviewItem[] = [
  {
    id: 'rev-1',
    nome: 'Bianca Martins',
    texto:
      'Gostei porque consigo borrifar e pentear com a mesma mão. Antes eu ficava trocando entre a escova e o frasco toda hora, agora ficou bem mais prático.',
    nota: 5.0,
    data: 'há 3 dias',
    cidade: 'São Paulo, SP',
    verificado: true,
    foto: IMAGES.cena01,
    fotoLegenda: 'Escova rosa em uso junto à pia de casa.',
    uteis: 28,
  },
  {
    id: 'rev-2',
    nome: 'Débora Almeida',
    texto:
      'Coloquei água no reservatório e já testei no cabelo da minha filha. A névoa sai pelo botão e ajuda a umedecer só a mecha que estou penteando.',
    nota: 5.0,
    data: 'há 6 dias',
    cidade: 'Belo Horizonte, MG',
    verificado: true,
    foto: IMAGES.cena08,
    fotoLegenda: 'Escova rosa penteando o cabelo vista por trás.',
    uteis: 19,
  },
  {
    id: 'rev-3',
    nome: 'Tatiane Ribeiro',
    texto:
      'Veio o kit com as duas escovas rosas certinho. Deixei uma no banheiro e outra na bolsa da academia, achei que valeu bastante pelo preço.',
    nota: 5.0,
    data: 'há 1 semana',
    cidade: 'Curitiba, PR',
    verificado: true,
    foto: IMAGES.cena10,
    fotoLegenda: 'Duas escovas rosas do kit sobre a cama.',
    uteis: 34,
  },
  {
    id: 'rev-4',
    nome: 'Carolina Mendes',
    texto:
      'Meu cabelo embaraça muito depois do banho e gostei das cerdas flexíveis. Vou penteando por partes e borrifando quando acho necessário, sem molhar demais.',
    nota: 5.0,
    data: 'há 2 semanas',
    cidade: 'Rio de Janeiro, RJ',
    verificado: true,
    foto: IMAGES.cena09,
    fotoLegenda: 'Escova rosa em foto de espelho após o banho.',
    uteis: 15,
  },
  {
    id: 'rev-5',
    nome: 'Juliana Ferreira',
    texto:
      'Achei simples de usar e não precisa carregar nem colocar pilha. O reservatório transparente é bom pq dá pra ver quando a água está acabando.',
    nota: 5.0,
    data: 'há 3 semanas',
    cidade: 'Salvador, BA',
    verificado: true,
    foto: IMAGES.cena04,
    fotoLegenda: 'Escova rosa em uma nécessaire de viagem.',
    uteis: 22,
  },
];

export const CLIENT_PHOTO_STRIP = [
  {
    id: 'c-1',
    src: IMAGES.cena01,
    caption: 'Escova rosa em uso junto à pia de casa.',
    author: 'Bianca M.',
    objectPosition: '50% 50%',
  },
  {
    id: 'c-2',
    src: IMAGES.cena02,
    caption: 'Escova rosa próxima ao cabelo em foto de espelho.',
    author: 'Rafaela L.',
    objectPosition: '50% 45%',
  },
  {
    id: 'c-3',
    src: IMAGES.cena03,
    caption: 'Escova rosa apoiada em bancada doméstica.',
    author: 'Amanda C.',
    objectPosition: '50% 50%',
  },
  {
    id: 'c-4',
    src: IMAGES.cena04,
    caption: 'Escova rosa em uma nécessaire de viagem.',
    author: 'Juliana F.',
    objectPosition: '50% 50%',
  },
  {
    id: 'c-5',
    src: IMAGES.cena05,
    caption: 'Escova rosa em foto noturna no banheiro.',
    author: 'Camila S.',
    objectPosition: '50% 45%',
  },
  {
    id: 'c-6',
    src: IMAGES.cena06,
    caption: 'Escova rosa junto ao cabelo em quarto comum.',
    author: 'Larissa P.',
    objectPosition: '50% 50%',
  },
  {
    id: 'c-7',
    src: IMAGES.cena07,
    caption: 'Escova rosa sobre penteadeira com acessórios de cabelo.',
    author: 'Fernanda R.',
    objectPosition: '50% 50%',
  },
  {
    id: 'c-8',
    src: IMAGES.cena08,
    caption: 'Escova rosa penteando o cabelo vista por trás.',
    author: 'Débora A.',
    objectPosition: '50% 50%',
  },
  {
    id: 'c-9',
    src: IMAGES.cena09,
    caption: 'Escova rosa em foto de espelho após o banho.',
    author: 'Carolina M.',
    objectPosition: '50% 45%',
  },
  {
    id: 'c-10',
    src: IMAGES.cena10,
    caption: 'Duas escovas rosas do kit sobre a cama.',
    author: 'Tatiane R.',
    objectPosition: '50% 50%',
  },
];

export const POLICIES: Record<string, PolicyContent> = {
  frete: {
    id: 'frete',
    title: 'Política de Frete e Entrega',
    paragraphs: [
      'Todos os pedidos realizados nesta página contam com frete grátis para qualquer região do Brasil, sem valor mínimo.',
      'Após a confirmação do pagamento, o pedido é separado e despachado em até 2 dias úteis. Você recebe o código de rastreamento no e-mail cadastrado e também pode acompanhá-lo diretamente pelo botão "Rastrear pedido" nesta loja.',
    ],
    bullets: [
      'Prazo estimado para capitais: 4 a 8 dias úteis.',
      'Prazo estimado para demais localidades: 7 a 12 dias úteis.',
      'Rastreamento atualizado etapa por etapa.',
    ],
  },
  pagamento: {
    id: 'pagamento',
    title: 'Pagamento Seguro',
    paragraphs: [
      'A Candy Brush oferece múltiplas formas de pagamento com ambiente criptografado e proteção de dados de ponta a ponta.',
      'Pedidos via Pix têm aprovação instantânea e 5% de desconto adicional no checkout. Também aceitamos cartão de crédito em até 12x e boleto bancário.',
    ],
    bullets: [
      'Pix com confirmação imediata e 5% de desconto extra.',
      'Cartões Visa, Mastercard, Elo, Amex e Hipercard.',
      'Nenhum dado sensível de cartão é armazenado após a compra.',
    ],
  },
  termos: {
    id: 'termos',
    title: 'Termos de Uso',
    paragraphs: [
      'Os preços, kits e condições promocionais exibidos nesta página são exclusivos para compras efetuadas diretamente na loja oficial Candy Brush.',
      'Ao concluir um pedido, o cliente declara que os dados de contato e entrega fornecidos estão corretos para garantir o recebimento adequado da encomenda.',
    ],
    bullets: [
      'Estoque e condições sujeitos à disponibilidade da campanha.',
      'Atendimento oficial exclusivamente pelo e-mail candybrush@centralclientebrasil.com.',
    ],
  },
  trocas: {
    id: 'trocas',
    title: 'Trocas, Devoluções e Reembolso',
    paragraphs: [
      'Seguimos integralmente o Código de Defesa do Consumidor. Você possui até 7 dias corridos após o recebimento para solicitar troca ou devolução por arrependimento, sem custo adicional.',
      'Em caso de defeito de fabricação ou avaria no transporte, realizamos a reposição do item ou reembolso integral de forma rápida e sem burocracia.',
    ],
    bullets: [
      'Arrependimento: até 7 dias corridos após a entrega.',
      'Garantia legal de 90 dias contra defeitos de fabricação.',
      'Envie um e-mail para candybrush@centralclientebrasil.com com o código do pedido.',
    ],
  },
  sobre: {
    id: 'sobre',
    title: 'Quem Somos',
    paragraphs: [
      'A Candy Brush nasceu para simplificar a rotina real de cuidado capilar com acessórios práticos, duráveis e bem desenhados.',
      'A nossa escova desembaraçadora com borrifador integrado une dois gestos em um único objeto leve e manual — sem fios, baterias ou frascos extras espalhados pela bancada.',
    ],
  },
  privacidade: {
    id: 'privacidade',
    title: 'Política de Privacidade',
    paragraphs: [
      'Respeitamos a sua privacidade e tratamos suas informações pessoais de acordo com a Lei Geral de Proteção de Dados (LGPD).',
      'Coletamos apenas os dados essenciais para faturamento, envio da compra, atualização de rastreamento e suporte ao cliente. Nunca vendemos ou cedemos seus dados a terceiros para fins de publicidade.',
    ],
  },
};

export function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function generateOrderCode(): string {
  const random = Math.floor(1000 + Math.random() * 9000);
  return `CB-2026-${random}`;
}

export function generatePixCode(codigo: string, total: number): string {
  const amount = total.toFixed(2);
  return `00020126580014BR.GOV.BCB.PIX0136candybrush-${codigo.toLowerCase()}@pagamentos.br520400005303986540${amount.length}${amount}5802BR5911CANDY BRUSH6009SAO PAULO62070503***6304A8F1`;
}

export function maskPhone(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function maskCPF(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

export function maskCEP(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

export function maskCardNumber(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function maskExpiry(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}
