// Pure helpers for the catalog health check. No network or filesystem access
// here, so everything in this file is unit-testable.
import type { ApiEntry, Cors } from "../src/schema.js";

export const USER_AGENT =
  "free-api-list-health-check (+https://github.com/Curtis-Thomas/free-api-list-with-react)";
export const PROBE_ORIGIN = "https://curtis-thomas.github.io";

export type Outcome = "up" | "degraded" | "down";
export type UrlKind = "baseUrl" | "documentationUrl";

export interface UrlCheck {
  url: string;
  /** HTTP status of the final response, or null when the request failed. */
  status: number | null;
  /** Network / timeout error message when there was no response. */
  error?: string;
  /** Final URL when redirects were followed to a different location. */
  redirectedTo?: string;
  method: "HEAD" | "GET";
  durationMs: number;
  outcome: Outcome;
}

export type ObservedCors = "yes" | "no" | "inconclusive";

export interface CorsProbe {
  url: string;
  status: number | null;
  error?: string;
  allowOrigin: string | null;
  observed: ObservedCors;
}

export type FindingType = "documentation-down" | "base-url-down" | "cors-mismatch";

export interface Finding {
  apiId: string;
  type: FindingType;
  message: string;
}

export interface EntryResult {
  id: string;
  name: string;
  baseUrl: UrlCheck;
  documentationUrl: UrlCheck;
  cors: {
    declared: Cors;
    probe: CorsProbe | null;
    skippedReason?: string;
    /** Evidence suggests this value for an entry currently marked `unknown`. */
    suggested?: "yes" | "no";
  };
  findings: Finding[];
}

/**
 * Classify a URL check.
 * - 2xx/3xx: up
 * - 5xx, network error, timeout: down
 * - 4xx: documentation 404/410 is down (the page is gone); every other 4xx is
 *   degraded (bot walls, auth gates and API roots without a handler all
 *   still mean the host is alive).
 */
export function classifyStatus(kind: UrlKind, status: number | null, error?: string): Outcome {
  if (status === null || error) return "down";
  if (status >= 200 && status < 400) return "up";
  if (status >= 500) return "down";
  if (status >= 400) {
    if (kind === "documentationUrl" && (status === 404 || status === 410)) return "down";
    return "degraded";
  }
  // 1xx or anything unexpected.
  return "degraded";
}

/** Whether a HEAD result is untrustworthy enough to retry with GET. */
export function shouldFallbackToGet(status: number | null): boolean {
  return status === null || status >= 400;
}

/** Whether a failed attempt is worth one retry (transient failures only). */
export function isRetryable(status: number | null): boolean {
  return status === null || status >= 500 || status === 429;
}

const PARAM_PATH = /[{}:]|<|>/;

/**
 * Pick the endpoint used for the CORS probe: the first GET endpoint that has no
 * path parameters. Returns null when the API requires auth (we have no key).
 */
export function pickProbeEndpoint(
  api: Pick<ApiEntry, "auth" | "endpoints">,
): { path: string } | { skip: string } {
  if (api.auth.required) return { skip: "auth required" };
  const endpoint = api.endpoints.find((e) => e.method === "GET" && !PARAM_PATH.test(e.path));
  if (!endpoint) return { skip: "no parameter-free GET endpoint" };
  return { path: endpoint.path };
}

/** Join baseUrl and an endpoint path without doubling or dropping slashes. */
export function joinUrl(baseUrl: string, path: string): string {
  if (path === "" || path === "/") return baseUrl;
  return `${baseUrl.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}

/**
 * Interpret the CORS response headers of a probe request. Only a successful
 * (2xx) response is clear evidence: servers commonly omit CORS headers on
 * errors, so anything else is inconclusive.
 */
export function interpretCors(
  status: number | null,
  allowOrigin: string | null,
  origin: string = PROBE_ORIGIN,
): ObservedCors {
  if (status === null || status < 200 || status >= 300) return "inconclusive";
  if (allowOrigin === null) return "no";
  const value = allowOrigin.trim();
  if (value === "*" || value === origin) return "yes";
  // Header present but for a different origin (or "null"): not usable from ours.
  return "no";
}

/** Returns a mismatch description only when the evidence is clear. */
export function compareCors(declared: Cors, observed: ObservedCors): string | null {
  if (observed === "inconclusive") return null;
  if (declared === "unknown") return null;
  if (declared === observed) return null;
  return observed === "yes"
    ? "catalog says `cors: no` but the API sent Access-Control-Allow-Origin for the site origin"
    : "catalog says `cors: yes` but the API sent no usable Access-Control-Allow-Origin for the site origin";
}

function describeCheck(check: UrlCheck): string {
  return check.status === null
    ? `no response (${check.error ?? "unknown error"})`
    : `HTTP ${check.status}`;
}

/** Derive findings for one entry from its raw check results. */
export function deriveFindings(
  apiId: string,
  baseUrl: UrlCheck,
  documentationUrl: UrlCheck,
  declared: Cors,
  probe: CorsProbe | null,
): Finding[] {
  const findings: Finding[] = [];
  if (baseUrl.outcome === "down") {
    findings.push({
      apiId,
      type: "base-url-down",
      message: `baseUrl ${baseUrl.url}: ${describeCheck(baseUrl)}`,
    });
  }
  if (documentationUrl.outcome === "down") {
    findings.push({
      apiId,
      type: "documentation-down",
      message: `documentationUrl ${documentationUrl.url}: ${describeCheck(documentationUrl)}`,
    });
  }
  if (probe) {
    const mismatch = compareCors(declared, probe.observed);
    if (mismatch)
      findings.push({ apiId, type: "cors-mismatch", message: `${mismatch} (${probe.url})` });
  }
  return findings;
}

export interface Summary {
  total: number;
  healthy: number;
  withFindings: number;
  findings: number;
  baseUrl: Record<Outcome, number>;
  documentationUrl: Record<Outcome, number>;
  cors: { checked: number; skipped: number; inconclusive: number; mismatches: number };
  findingsByType: Record<FindingType, number>;
}

export interface HealthReport {
  generatedAt: string;
  origin: string;
  summary: Summary;
  findings: Finding[];
  results: EntryResult[];
}

export function buildReport(results: EntryResult[], generatedAt: Date = new Date()): HealthReport {
  const findings = results.flatMap((r) => r.findings);
  const count = (pick: (r: EntryResult) => Outcome): Record<Outcome, number> => {
    const out: Record<Outcome, number> = { up: 0, degraded: 0, down: 0 };
    for (const r of results) out[pick(r)]++;
    return out;
  };
  const findingsByType: Record<FindingType, number> = {
    "documentation-down": 0,
    "base-url-down": 0,
    "cors-mismatch": 0,
  };
  for (const f of findings) findingsByType[f.type]++;

  const withFindings = results.filter((r) => r.findings.length > 0).length;
  return {
    generatedAt: generatedAt.toISOString(),
    origin: PROBE_ORIGIN,
    summary: {
      total: results.length,
      healthy: results.length - withFindings,
      withFindings,
      findings: findings.length,
      baseUrl: count((r) => r.baseUrl.outcome),
      documentationUrl: count((r) => r.documentationUrl.outcome),
      cors: {
        checked: results.filter((r) => r.cors.probe !== null).length,
        skipped: results.filter((r) => r.cors.probe === null).length,
        inconclusive: results.filter((r) => r.cors.probe?.observed === "inconclusive").length,
        mismatches: findingsByType["cors-mismatch"],
      },
      findingsByType,
    },
    findings,
    results,
  };
}

function escapeCell(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
}

/** Human summary: a table of regressions only. */
export function renderMarkdown(report: HealthReport): string {
  const { summary } = report;
  const lines: string[] = [
    "# Catalog health report",
    "",
    `Generated ${report.generatedAt} · ${summary.total} APIs checked · ${summary.withFindings} with findings`,
    "",
  ];
  if (report.findings.length === 0) {
    lines.push("All catalog entries are healthy: no regressions found.", "");
  } else {
    lines.push("| API | Finding | Details |", "| --- | --- | --- |");
    for (const f of report.findings) {
      lines.push(`| \`${f.apiId}\` | ${f.type} | ${escapeCell(f.message)} |`);
    }
    lines.push("");
  }
  const suggestions = report.results.filter((r) => r.cors.suggested);
  if (suggestions.length > 0) {
    lines.push(
      "<details><summary>CORS evidence for entries currently marked `unknown`</summary>",
      "",
      ...suggestions.map((r) => `- \`${r.id}\`: probe suggests \`cors: ${r.cors.suggested}\``),
      "",
      "</details>",
      "",
    );
  }
  lines.push(
    `Totals: baseUrl up/degraded/down ${summary.baseUrl.up}/${summary.baseUrl.degraded}/${summary.baseUrl.down}, ` +
      `documentationUrl ${summary.documentationUrl.up}/${summary.documentationUrl.degraded}/${summary.documentationUrl.down}, ` +
      `CORS probed ${summary.cors.checked} (${summary.cors.inconclusive} inconclusive, ${summary.cors.skipped} skipped).`,
    "",
  );
  return lines.join("\n");
}

/**
 * Compact JSON (summary + findings) that is safe to embed inside an HTML
 * comment: `<` and `>` are unicode-escaped so it can never close the comment.
 */
export function renderEmbeddableSummary(report: HealthReport): string {
  return JSON.stringify({
    generatedAt: report.generatedAt,
    summary: report.summary,
    findings: report.findings,
  })
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e");
}
