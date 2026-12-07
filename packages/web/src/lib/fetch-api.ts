import type { HttpMethod } from "@free-api-list/catalog";

const PROXY_URL = import.meta.env.VITE_CORS_PROXY_URL as string | undefined;

/** True when this build has a CORS proxy configured. */
export const PROXY_AVAILABLE = Boolean(PROXY_URL);

export interface KeyValue {
  key: string;
  value: string;
}

export interface FetchOptions {
  method: HttpMethod;
  url: string;
  body?: string;
  headers?: KeyValue[];
  useProxy?: boolean;
  signal?: AbortSignal;
}

export interface FetchResult {
  status: number;
  statusText: string;
  contentType: string | null;
  body: string;
  headers: KeyValue[];
  sizeBytes: number;
  durationMs: number;
  /** Object URL for image responses; revoke it when done. */
  imageUrl?: string;
}

/** The browser rejected the request before any response (CORS, DNS, offline). */
export class NetworkError extends Error {
  constructor(public readonly url: string) {
    super(`The browser couldn't reach ${url}.`);
    this.name = "NetworkError";
  }
}

function buildProxyUrl(target: string): string {
  if (!PROXY_URL) return target;
  return `${PROXY_URL.replace(/\/$/, "")}/?url=${encodeURIComponent(target)}`;
}

/** Join base + path and append enabled query params (blank keys are skipped). */
export function buildUrl(base: string, path: string, params: KeyValue[] = []): string {
  const joined =
    base && path && !base.endsWith("/") && !path.startsWith("/") && !path.startsWith("?")
      ? `${base}/${path}`
      : base.endsWith("/") && path.startsWith("/")
        ? `${base}${path.slice(1)}`
        : `${base}${path}`;
  const query = params
    .filter((p) => p.key.trim() !== "")
    .map((p) => `${encodeURIComponent(p.key.trim())}=${encodeURIComponent(p.value)}`)
    .join("&");
  if (!query) return joined;
  return `${joined}${joined.includes("?") ? "&" : "?"}${query}`;
}

function shellQuote(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

/** A copy-pasteable cURL command for the request (proxy not included). */
export function toCurl({ method, url, body, headers = [] }: FetchOptions): string {
  const parts = ["curl"];
  if (method !== "GET") parts.push("-X", method);
  parts.push(shellQuote(url));
  const sendsBody = method !== "GET" && body !== undefined && body !== "";
  const hasContentType = headers.some((h) => h.key.trim().toLowerCase() === "content-type");
  for (const h of headers) {
    if (h.key.trim()) parts.push("-H", shellQuote(`${h.key.trim()}: ${h.value}`));
  }
  if (sendsBody) {
    if (!hasContentType) parts.push("-H", shellQuote("Content-Type: application/json"));
    parts.push("--data", shellQuote(body));
  }
  return parts.join(" ");
}

export async function callApi({
  method,
  url,
  body,
  headers = [],
  useProxy,
  signal,
}: FetchOptions): Promise<FetchResult> {
  const start = performance.now();
  const finalUrl = useProxy ? buildProxyUrl(url) : url;

  const requestHeaders = new Headers();
  for (const h of headers) {
    if (h.key.trim()) requestHeaders.set(h.key.trim(), h.value);
  }
  const init: RequestInit = { method, headers: requestHeaders, signal: signal ?? null };
  if (method !== "GET" && body !== undefined && body !== "") {
    init.body = body;
    if (!requestHeaders.has("content-type")) requestHeaders.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(finalUrl, init);
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new NetworkError(url);
  }

  const contentType = response.headers.get("content-type");
  const responseHeaders: KeyValue[] = [];
  response.headers.forEach((value, key) => {
    responseHeaders.push({ key, value });
  });

  if (contentType?.startsWith("image/")) {
    const blob = await response.blob();
    return {
      status: response.status,
      statusText: response.statusText,
      contentType,
      body: "",
      headers: responseHeaders,
      sizeBytes: blob.size,
      durationMs: Math.round(performance.now() - start),
      imageUrl: URL.createObjectURL(blob),
    };
  }

  const text = await response.text();
  return {
    status: response.status,
    statusText: response.statusText,
    contentType,
    body: text,
    headers: responseHeaders,
    sizeBytes: new TextEncoder().encode(text).length,
    durationMs: Math.round(performance.now() - start),
  };
}

export function tryFormatJson(text: string): string {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}

/** Returns an error message when `text` isn't valid JSON, or null when it is (or is empty). */
export function jsonError(text: string): string | null {
  if (text.trim() === "") return null;
  try {
    JSON.parse(text);
    return null;
  } catch (err) {
    return err instanceof Error ? err.message : "Invalid JSON";
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
