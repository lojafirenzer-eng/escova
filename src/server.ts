import "./lib/error-capture";
import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { handleOrdersApiRouter } from "./lib/orders/router";
import { handlePaymentRouter } from "./lib/payment-router";
import { bindRuntimeEnv } from "./lib/recovery/edge-crypto";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;
  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;
  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      bindRuntimeEnv(env);
      const pathname = new URL(request.url).pathname;

      if (pathname === "/api/health" && (request.method === "GET" || request.method === "HEAD")) {
        return new Response(JSON.stringify({ ok: true, service: "candy-brush", runtime: "nitro" }), {
          status: 200,
          headers: {
            "content-type": "application/json; charset=utf-8",
            "cache-control": "no-store",
          },
        });
      }

      if (request.method === "POST" && pathname === "/api/public/vizzionpay-webhook") {
        return new Response(
          JSON.stringify({ error: "Gateway desativada. Somente LiberPay (com fallback VtxPag) está ativa." }),
          {
            status: 410,
            headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
          },
        );
      }

      const paymentResponse = await handlePaymentRouter(request);
      if (paymentResponse) return paymentResponse;

      const ordersResponse = await handleOrdersApiRouter(request);
      if (ordersResponse) return ordersResponse;

      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
