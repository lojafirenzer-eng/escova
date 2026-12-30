import { createFileRoute } from "@tanstack/react-router";
import { CandyPageShell } from "@/components/candy/CandyChrome";
import { COMPANY_INFO } from "@/lib/company";
import { storePageHead } from "@/lib/store-page-head";

export const Route = createFileRoute("/politica-de-privacidade")({
  head: () => storePageHead("politica-de-privacidade"),
  component: () => (
    <CandyPageShell
      title="Política de Privacidade"
      subtitle="Transparência no uso e proteção dos seus dados pessoais (LGPD)."
    >
      <p>
        A Candy Brush coleta apenas os dados estritamente necessários para processar pagamentos,
        emitir cobranças Pix reais junto à gateway autorizada, enviar pedidos e atualizar o
        rastreamento.
      </p>
      <p>
        Não vendemos nem compartilhamos seus dados pessoais com terceiros para fins estranhos à
        execução do seu pedido.
      </p>
      <p>
        Para solicitar acesso, correção ou exclusão de dados pessoais, escreva para{" "}
        <a href={`mailto:${COMPANY_INFO.privacyEmail}`} className="text-[#963F68] underline">
          {COMPANY_INFO.privacyEmail}
        </a>
        .
      </p>
    </CandyPageShell>
  ),
});
