import { createFileRoute } from "@tanstack/react-router";
import { CandyPageShell } from "@/components/candy/CandyChrome";
import { COMPANY_INFO } from "@/lib/company";
import { storePageHead } from "@/lib/store-page-head";

export const Route = createFileRoute("/contato")({
  head: () => storePageHead("contato"),
  component: () => (
    <CandyPageShell
      title="Contato"
      subtitle="Atendimento direto para dúvidas sobre pedidos, uso do produto e pós-venda."
    >
      <p>
        <strong>E-mail oficial:</strong>{" "}
        <a href={`mailto:${COMPANY_INFO.supportEmail}`} className="text-[#963F68] underline">
          {COMPANY_INFO.supportEmail}
        </a>
      </p>
      <p>
        <strong>Horário de atendimento:</strong> {COMPANY_INFO.supportHours}
      </p>
      <p>
        Para agilizar o atendimento, informe o número do pedido ou o e-mail utilizado na compra.
      </p>
    </CandyPageShell>
  ),
});
