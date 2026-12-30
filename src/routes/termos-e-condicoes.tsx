import { createFileRoute } from "@tanstack/react-router";
import { CandyPageShell } from "@/components/candy/CandyChrome";
import { COMPANY_INFO } from "@/lib/company";
import { storePageHead } from "@/lib/store-page-head";

export const Route = createFileRoute("/termos-e-condicoes")({
  head: () => storePageHead("termos-e-condicoes"),
  component: () => (
    <CandyPageShell
      title="Termos de Uso"
      subtitle="Condições gerais para compras na loja oficial Candy Brush."
    >
      <p>
        Preços, kits e condições exibidos nesta loja aplicam-se exclusivamente às compras realizadas
        no site oficial da Candy Brush.
      </p>
      <p>
        Os pedidos pagos via Pix são processados somente após a confirmação real pela gateway de
        pagamento. Em caso de indisponibilidade momentânea da gateway, nenhum pedido falso é
        confirmado.
      </p>
      <p>
        Dúvidas podem ser encaminhadas para{" "}
        <a href={`mailto:${COMPANY_INFO.supportEmail}`} className="text-[#963F68] underline">
          {COMPANY_INFO.supportEmail}
        </a>
        .
      </p>
    </CandyPageShell>
  ),
});
