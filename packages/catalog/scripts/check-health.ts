import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadCatalog } from "../src/load.js";
import type { ApiEntry } from "../src/schema.js";
import {
  buildReport,
  type CorsProbe,
  classifyStatus,
  deriveFindings,
  type EntryResult,
  interpretCors,
  isRetryable,
  joinUrl,
  PROBE_ORIGIN,
  pickProbeEndpoint,
  renderEmbeddableSummary,
  renderMarkdown,
  shouldFallbackToGet,
  type UrlCheck,
  type UrlKind,
  USER_AGENT,
} from "./health-lib.js";

const CONCURRENCY = 6;
const TIMEOUT_MS = 10_000;
const RETRY_BACKOFF_MS = 1_500;

const HERE = dirname(fileURLToPath(import.meta.url));

function parseOut(argv: string[]): string {
  const i = argv.indexOf("--out");
  if (i !== -1) {
    const value = argv[i + 1];
    if (!value) throw new Error("--out requires a directory argument");
    return resolve(value);
  }
  const inline = argv.find((a) => a.startsWith("--out="));
  if (inline) return resolve(inline.slice("--out=".length));
  return join(HERE, "..", "health");
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface RawResponse {
  status: number | null;
  error?: string;
  finalUrl?: string;
  allowOrigin: string | null;
}

async function request(
  method: "HEAD" | "GET",
  url: string,
  headers: Record<string, string> = {},
): Promise<RawResponse> {
  try {
    const res = await fetch(url, {
      method,
      redirect: "follow",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "user-agent": USER_AGENT, accept: "*/*", ...headers },
    });
    // We only need status and headers: drop the body without downloading it.
    await res.body?.cancel().catch(() => undefined);
    return {
      status: res.status,
      finalUrl: res.url,
      allowOrigin: res.headers.get("access-control-allow-origin"),
    };
  } catch (err) {
    const e = err as Error & { cause?: { code?: string; message?: string } };
    const detail =
      e.name === "TimeoutError" ? "timeout" : (e.cause?.code ?? e.cause?.message ?? e.message);
    return { status: null, error: detail, allowOrigin: null };
  }
}

/** One attempt, then a single retry with backoff for transient failures. */
async function withRetry(
  method: "HEAD" | "GET",
  url: string,
  headers?: Record<string, string>,
): Promise<RawResponse> {
  const first = await request(method, url, headers);
  if (!isRetryable(first.status)) return first;
  await sleep(RETRY_BACKOFF_MS);
  return request(method, url, headers);
}

async function checkUrl(kind: UrlKind, url: string): Promise<UrlCheck> {
  const start = performance.now();
  let method: "HEAD" | "GET" = "HEAD";
  let res = await withRetry("HEAD", url);
  if (shouldFallbackToGet(res.status)) {
    method = "GET";
    res = await withRetry("GET", url);
  }
  const check: UrlCheck = {
    url,
    status: res.status,
    method,
    durationMs: Math.round(performance.now() - start),
    outcome: classifyStatus(kind, res.status, res.error),
  };
  if (res.error) check.error = res.error;
  if (res.finalUrl && res.finalUrl !== url && res.finalUrl !== `${url}/`) {
    check.redirectedTo = res.finalUrl;
  }
  return check;
}

async function probeCors(api: ApiEntry): Promise<EntryResult["cors"]> {
  const pick = pickProbeEndpoint(api);
  if ("skip" in pick) return { declared: api.cors, probe: null, skippedReason: pick.skip };
  const url = joinUrl(api.baseUrl, pick.path);
  const res = await withRetry("GET", url, { origin: PROBE_ORIGIN });
  const probe: CorsProbe = {
    url,
    status: res.status,
    allowOrigin: res.allowOrigin,
    observed: interpretCors(res.status, res.allowOrigin),
  };
  if (res.error) probe.error = res.error;
  const out: EntryResult["cors"] = { declared: api.cors, probe };
  if (api.cors === "unknown" && probe.observed !== "inconclusive") out.suggested = probe.observed;
  return out;
}

async function checkApi(api: ApiEntry): Promise<EntryResult> {
  const [baseUrl, documentationUrl, cors] = await Promise.all([
    checkUrl("baseUrl", api.baseUrl),
    checkUrl("documentationUrl", api.documentationUrl),
    probeCors(api),
  ]);
  return {
    id: api.id,
    name: api.name,
    baseUrl,
    documentationUrl,
    cors,
    findings: deriveFindings(api.id, baseUrl, documentationUrl, api.cors, cors.probe),
  };
}

async function mapLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i] as T);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

async function main() {
  const outDir = parseOut(process.argv.slice(2));
  const { apis } = loadCatalog();
  console.error(`health: checking ${apis.length} APIs (concurrency ${CONCURRENCY})`);

  const results = await mapLimit(apis, CONCURRENCY, async (api) => {
    const result = await checkApi(api);
    console.error(
      `  ${result.findings.length === 0 ? "ok  " : "FLAG"} ${api.id}` +
        (result.findings.length ? ` (${result.findings.map((f) => f.type).join(", ")})` : ""),
    );
    return result;
  });

  const report = buildReport(results);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "health-report.json"), `${JSON.stringify(report, null, 2)}\n`);
  writeFileSync(join(outDir, "health-report.md"), renderMarkdown(report));
  writeFileSync(join(outDir, "health-summary.json"), `${renderEmbeddableSummary(report)}\n`);

  const s = report.summary;
  console.error(
    `health: ${s.total} checked, ${s.healthy} healthy, ${s.findings} finding(s) -> ${outDir}`,
  );
  // Findings never fail the run: the workflow decides what to do with them.
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
