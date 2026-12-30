import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FBFBFD] px-4 text-[#0F172A]">
      <div className="max-w-md text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-[#963F68]">404</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">Página não encontrada</h1>
        <p className="mt-2 text-sm text-slate-600">
          O endereço que você acessou não existe ou foi movido.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-full bg-[#963F68] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#7f3357]"
          >
            Voltar para a Candy Brush
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FBFBFD] px-4 text-[#0F172A]">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight">Não foi possível carregar esta página</h1>
        <p className="mt-2 text-sm text-slate-600">
          Ocorreu um erro temporário. Tente atualizar ou volte à página inicial.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              reset();
              void router.invalidate();
            }}
            className="rounded-full bg-[#963F68] px-5 py-2 text-sm font-semibold text-white hover:bg-[#7f3357]"
          >
            Tentar novamente
          </button>
          <Link
            to="/"
            className="rounded-full border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Página inicial
          </Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "Candy Brush | Escova desembaraçadora rosa com borrifador integrado" },
      {
        name: "description",
        content:
          "Água e cerdas no mesmo gesto. Umedeça e desembaraçe com uma mão, sem pausas. Loja oficial Candy Brush Brasil.",
      },
      { property: "og:title", content: "Candy Brush | Escova desembaraçadora com borrifador" },
      {
        property: "og:description",
        content: "Umedeça e desembaraçe com uma mão. Frete grátis para todo o Brasil.",
      },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <RootDocument>
        <Outlet />
      </RootDocument>
    </QueryClientProvider>
  );
}

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body className="bg-[#FBFBFD] text-[#0F172A] antialiased">
        {children}
        <Scripts />
      </body>
    </html>
  );
}
