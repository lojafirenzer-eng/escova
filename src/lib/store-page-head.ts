const PAGE_HEADS: Record<string, [string, string]> = {
  home: [
    "Candy Brush | Escova desembaraçadora rosa com borrifador integrado",
    "Água e cerdas no mesmo gesto. Umedeça e desembaraçe com uma mão, sem pausas. Envio para todo o Brasil.",
  ],
  checkout: [
    "Checkout Seguro | Candy Brush",
    "Finalize seu pedido Candy Brush com Pix imediato, frete grátis e brinde exclusivo.",
  ],
  "pix-gerado": [
    "Pague com Pix | Candy Brush",
    "Escaneie o QR Code ou copie o código Pix para confirmar seu pedido Candy Brush.",
  ],
  obrigado: [
    "Pedido Confirmado | Candy Brush",
    "Obrigado pela sua compra na Candy Brush. Acompanhe o envio pelo seu código de rastreio.",
  ],
  catalogo: [
    "Catálogo Oficial | Candy Brush",
    "Conheça os 20 produtos, kits e criativos oficiais da escova desembaraçadora Candy Brush.",
  ],
  rastreio: [
    "Rastrear pedido | Candy Brush",
    "Acompanhe cada etapa da entrega do seu pedido Candy Brush com seu código de rastreio.",
  ],
  "meu-pedido": [
    "Meu Pedido | Candy Brush",
    "Consulte seu pedido Candy Brush, status de pagamento e código de rastreamento.",
  ],
  contato: [
    "Contato | Candy Brush",
    "Canais oficiais de atendimento e suporte da Candy Brush Brasil.",
  ],
  garantia: [
    "Trocas e Devoluções | Candy Brush",
    "Condições simples de troca, devolução em até 30 dias e garantia legal (CDC).",
  ],
  "perguntas-frequentes": [
    "Perguntas Frequentes | Candy Brush",
    "Tire dúvidas sobre uso, reservatório, cerdas, pagamento e envio da Candy Brush.",
  ],
  "politica-de-privacidade": [
    "Política de Privacidade | Candy Brush",
    "Como a Candy Brush protege e trata os seus dados pessoais conforme a LGPD.",
  ],
  "termos-e-condicoes": [
    "Termos de Uso | Candy Brush",
    "Condições gerais de compra, pagamento e envio da loja oficial Candy Brush.",
  ],
  fallback: [
    "Candy Brush | Escova com borrifador integrado",
    "Umedeça e desembaraçe com uma mão. Loja oficial Candy Brush Brasil.",
  ],
};

export function storePageHead(key: keyof typeof PAGE_HEADS | string) {
  const [title, description] = PAGE_HEADS[key] ?? PAGE_HEADS["fallback"]!;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  };
}