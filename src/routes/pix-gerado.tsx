import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CandyFooter, CandyHeader } from "@/components/candy/CandyChrome";
import { PixScreen } from "@/components/checkout/PixScreen";
import { loadCart, saveCart, type CartState } from "@/lib/cart";
import { storePageHead } from "@/lib/store-page-head";

export const Route = createFileRoute("/pix-gerado")({
  head: () => storePageHead("pix-gerado"),
  component: PixGeradoPage,
});

function PixGeradoPage() {
  const navigate = useNavigate();
  const [cart, setCart] = useState<CartState | null>(null);

  useEffect(() => {
    const loaded = loadCart();
    if (!loaded.pix || !loaded.pix.pix) {
      void navigate({ to: "/checkout", replace: true });
      return;
    }
    setCart(loaded);
  }, [navigate]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFBFD] text-[#0F172A]">
      <CandyHeader minimal />
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-10 sm:px-6">
        {cart?.pix ? (
          <PixScreen
            pix={cart.pix}
            onDone={() => {
              saveCart({ ...cart, pix: null });
              void navigate({ to: "/obrigado" });
            }}
          />
        ) : null}
      </main>
      <CandyFooter />
    </div>
  );
}
