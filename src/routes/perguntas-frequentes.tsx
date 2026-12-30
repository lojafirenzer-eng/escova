import { createFileRoute } from "@tanstack/react-router";
import { CandyPageShell } from "@/components/candy/CandyChrome";
import { storePageHead } from "@/lib/store-page-head";

export const Route = createFileRoute("/perguntas-frequentes")({
  head: () => storePageHead("perguntas-frequentes"),
  component: () => (
    <CandyPageShell title="Perguntas Frequentes" subtitle="Respostas diretas sobre a Candy Brush.">
      <div>
        <h2 className="font-semibold text-[#0F172A]">Como funciona o borrifador?</h2>
        <p className="mt-1">
          Encha o reservatório transparente do cabo com água limpa e acione o botão frontal para
          liberar névoa fina enquanto desembaraça com as cerdas flexíveis. Não usa pilhas nem fios.
        </p>
      </div>
      <div>
        <h2 className="font-semibold text-[#0F172A]">O frete é grátis?</h2>
        <p className="mt-1">
          Sim, o envio econômico via Correios com código de rastreio é gratuito para todo o Brasil
          em todos os kits. Opções expressas pagas também ficam disponíveis no checkout.
        </p>
      </div>
      <div>
        <h2 className="font-semibold text-[#0F172A]">Como acompanho minha entrega?</h2>
        <p className="mt-1">
          Assim que o pagamento é confirmado, você recebe atualizações por e-mail e pode consultar
          o código de rastreio na página Rastreio.
        </p>
      </div>
    </CandyPageShell>
  ),
});
