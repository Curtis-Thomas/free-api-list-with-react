/// <reference types="@cloudflare/workers-types" />
import ALLOWED_HOSTS from "./allowlist.generated.json";
import { isAllowedOrigin } from "./origins.js";

const ALLOWED = new Set<string>(ALLOWED_HOSTS);
const MAX_REDIRECTS = 5;

function isRedirect(status: number): boolean {
  return status >= 300 && status < 400;
}

function corsHeaders(origin: string | null): HeadersInit {
  return {
    "Access-Control-Allow-Origin": origin ?? "null",
    Vary: "Origin",
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
  };
}

export default {
  async fetch(request: Request): Promise<Response> {
    const requestUrl = new URL(request.url);
    const origin = request.headers.get("origin");

    if (!isAllowedOrigin(origin)) {
      return new Response("Origin not allowed", { status: 403 });
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    const target = requestUrl.searchParams.get("url");
    if (!target) {
      return new Response("Missing ?url= parameter", { status: 400, headers: corsHeaders(origin) });
    }

    let targetUrl: URL;
    try {
      targetUrl = new URL(target);
    } catch {
      return new Response("Invalid url parameter", { status: 400, headers: corsHeaders(origin) });
    }

    if (!ALLOWED.has(targetUrl.host)) {
      return new Response(`Host "${targetUrl.host}" is not in the catalog allowlist`, {
        status: 403,
        headers: corsHeaders(origin),
      });
    }

    const upstreamInit: RequestInit = { method: request.method, redirect: "manual" };
    if (!["GET", "HEAD"].includes(request.method)) {
      upstreamInit.body = await request.text();
      upstreamInit.headers = {
        "Content-Type": request.headers.get("content-type") ?? "application/json",
      };
    }

    // Follow redirects by hand so every hop is re-checked against the host allowlist.
    let upstream = await fetch(targetUrl.toString(), upstreamInit);
    for (let hop = 0; hop < MAX_REDIRECTS && isRedirect(upstream.status); hop++) {
      const location = upstream.headers.get("location");
      if (!location) break;
      const next = new URL(location, targetUrl);
      if (!ALLOWED.has(next.host)) {
        return new Response(`Redirect to "${next.host}" is not in the catalog allowlist`, {
          status: 403,
          headers: corsHeaders(origin),
        });
      }
      targetUrl = next;
      upstream = await fetch(targetUrl.toString(), upstreamInit);
    }
    const body = await upstream.text();
    const headers = new Headers(corsHeaders(origin));
    const upstreamContentType = upstream.headers.get("content-type");
    if (upstreamContentType) headers.set("content-type", upstreamContentType);

    return new Response(body, { status: upstream.status, headers });
  },
};
