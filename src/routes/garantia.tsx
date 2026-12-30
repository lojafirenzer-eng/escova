import { createFileRoute } from "@tanstack/react-router";
import { CandyPageShell } from "@/components/candy/CandyChrome";
import { COMPANY_INFO } from "@/lib/company";
import { storePageHead } from "@/lib/store-page-head";

export const Route = createFileRoute("/garantia")({
  head: () => storePageHead("garantia"),
  component: () => (
    <CandyPageShell
      title="Trocas e Devoluções"
      subtitle="Política clara e simples para compras realizadas na loja oficial Candy Brush."
    >
      <p>
        Você pode solicitar troca ou devolução em até <strong>30 dias corridos</strong> após o
        recebimento do pedido (incluindo o direito de arrependimento previsto no art. 49 do Código
        de Defesa do Consumidor).
      </p>
      <p>
        Em caso de produto danificado no transporte ou divergência no item entregue, fazemos o
        reenvio sem custo adicional ou reembolso integral pelo mesmo meio de pagamento.
      </p>
      <p>
        Para iniciar uma solicitação, envie um e-mail para{" "}
        <a href={`mailto:${COMPANY_INFO.supportEmail}`} className="text-[#963F68] underline">
          {COMPANY_INFO.supportEmail}
        </a>{" "}
        com o número do seu pedido.
      </p>
    </CandyPageShell>
  ),
});
