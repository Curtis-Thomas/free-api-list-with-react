import { describe, expect, it } from "vitest";
import {
  buildReport,
  classifyStatus,
  compareCors,
  deriveFindings,
  interpretCors,
  isRetryable,
  joinUrl,
  pickProbeEndpoint,
  renderEmbeddableSummary,
  renderMarkdown,
  shouldFallbackToGet,
  type UrlCheck,
} from "./health-lib.js";

const check = (over: Partial<UrlCheck> = {}): UrlCheck => ({
  url: "https://example.com",
  status: 200,
  method: "HEAD",
  durationMs: 5,
  outcome: "up",
  ...over,
});

describe("classifyStatus", () => {
  it("treats 2xx and 3xx as up", () => {
    expect(classifyStatus("baseUrl", 200)).toBe("up");
    expect(classifyStatus("documentationUrl", 301)).toBe("up");
  });
  it("treats baseUrl 4xx as degraded, never down", () => {
    for (const s of [401, 403, 404, 429]) expect(classifyStatus("baseUrl", s)).toBe("degraded");
  });
  it("flags documentation 404/410 as down but other 4xx as degraded", () => {
    expect(classifyStatus("documentationUrl", 404)).toBe("down");
    expect(classifyStatus("documentationUrl", 410)).toBe("down");
    expect(classifyStatus("documentationUrl", 403)).toBe("degraded");
  });
  it("treats 5xx and network errors as down", () => {
    expect(classifyStatus("baseUrl", 503)).toBe("down");
    expect(classifyStatus("documentationUrl", null, "timeout")).toBe("down");
    expect(classifyStatus("baseUrl", null)).toBe("down");
  });
});

describe("request policy", () => {
  it("falls back to GET when HEAD fails or is rejected", () => {
    expect(shouldFallbackToGet(null)).toBe(true);
    expect(shouldFallbackToGet(405)).toBe(true);
    expect(shouldFallbackToGet(200)).toBe(false);
  });
  it("retries only transient failures", () => {
    expect(isRetryable(null)).toBe(true);
    expect(isRetryable(502)).toBe(true);
    expect(isRetryable(429)).toBe(true);
    expect(isRetryable(404)).toBe(false);
    expect(isRetryable(200)).toBe(false);
  });
});

describe("pickProbeEndpoint", () => {
  const base = { auth: { required: false } };
  it("picks the first parameter-free GET endpoint", () => {
    const api = {
      ...base,
      endpoints: [
        { path: "/things/{id}", method: "GET" as const, description: "x" },
        { path: "/things/:id/sub", method: "GET" as const, description: "x" },
        { path: "/search", method: "POST" as const, description: "x" },
        { path: "/things", method: "GET" as const, description: "x" },
      ],
    };
    expect(pickProbeEndpoint(api)).toEqual({ path: "/things" });
  });
  it("skips authenticated APIs", () => {
    const api = {
      auth: { required: true },
      endpoints: [{ path: "/a", method: "GET" as const, description: "x" }],
    };
    expect(pickProbeEndpoint(api)).toEqual({ skip: "auth required" });
  });
  it("skips when only parameterised or non-GET endpoints exist", () => {
    const api = {
      ...base,
      endpoints: [{ path: "/a/{id}", method: "GET" as const, description: "x" }],
    };
    expect(pickProbeEndpoint(api)).toHaveProperty("skip");
  });
});

describe("joinUrl", () => {
  it("joins without doubling slashes", () => {
    expect(joinUrl("https://a.com/api/", "/x")).toBe("https://a.com/api/x");
    expect(joinUrl("https://a.com/api", "x?y=1")).toBe("https://a.com/api/x?y=1");
    expect(joinUrl("https://a.com", "/")).toBe("https://a.com");
  });
});

describe("interpretCors / compareCors", () => {
  it("reads wildcard and matching origin as yes", () => {
    expect(interpretCors(200, "*")).toBe("yes");
    expect(interpretCors(200, "https://curtis-thomas.github.io")).toBe("yes");
  });
  it("reads a 2xx without the header, or for another origin, as no", () => {
    expect(interpretCors(200, null)).toBe("no");
    expect(interpretCors(200, "https://other.example")).toBe("no");
  });
  it("is inconclusive for errors and non-2xx responses", () => {
    expect(interpretCors(null, null)).toBe("inconclusive");
    expect(interpretCors(404, null)).toBe("inconclusive");
    expect(interpretCors(500, null)).toBe("inconclusive");
  });
  it("only reports a mismatch on clear contradicting evidence", () => {
    expect(compareCors("yes", "no")).toMatch(/cors: yes/);
    expect(compareCors("no", "yes")).toMatch(/cors: no/);
    expect(compareCors("yes", "yes")).toBeNull();
    expect(compareCors("no", "no")).toBeNull();
    expect(compareCors("yes", "inconclusive")).toBeNull();
    expect(compareCors("unknown", "yes")).toBeNull();
  });
});

describe("deriveFindings / report", () => {
  const probe = (observed: "yes" | "no" | "inconclusive") => ({
    url: "https://example.com/a",
    status: 200,
    allowOrigin: null,
    observed,
  });

  it("yields no findings for a healthy entry", () => {
    expect(deriveFindings("a", check(), check(), "yes", probe("yes"))).toEqual([]);
  });
  it("flags down baseUrl, down docs and cors mismatch", () => {
    const down = check({ status: null, error: "timeout", outcome: "down" });
    const types = deriveFindings("a", down, down, "yes", probe("no")).map((f) => f.type);
    expect(types).toEqual(["base-url-down", "documentation-down", "cors-mismatch"]);
  });
  it("does not flag a degraded baseUrl", () => {
    const degraded = check({ status: 403, outcome: "degraded" });
    expect(deriveFindings("a", degraded, check(), "unknown", null)).toEqual([]);
  });

  const down = check({ status: 500, outcome: "down" });
  const results = [
    {
      id: "good",
      name: "Good",
      baseUrl: check(),
      documentationUrl: check(),
      cors: { declared: "yes" as const, probe: probe("yes") },
      findings: [],
    },
    {
      id: "bad",
      name: "Bad | Pipe",
      baseUrl: down,
      documentationUrl: check(),
      cors: { declared: "unknown" as const, probe: null, skippedReason: "auth required" },
      findings: deriveFindings("bad", down, check(), "unknown", null),
    },
  ];

  it("summarises counts", () => {
    const report = buildReport(results, new Date("2026-01-01T00:00:00Z"));
    expect(report.summary).toMatchObject({
      total: 2,
      healthy: 1,
      withFindings: 1,
      findings: 1,
      baseUrl: { up: 1, degraded: 0, down: 1 },
      cors: { checked: 1, skipped: 1, mismatches: 0 },
    });
    expect(report.generatedAt).toBe("2026-01-01T00:00:00.000Z");
  });
  it("renders markdown with regressions only", () => {
    const md = renderMarkdown(buildReport(results));
    expect(md).toContain("`bad`");
    expect(md).not.toContain("`good`");
    expect(renderMarkdown(buildReport([results[0] as (typeof results)[number]]))).toMatch(
      /All catalog entries are healthy/,
    );
  });
  it("escapes backslashes before pipes in table cells", () => {
    const tricky = {
      ...results[1],
      findings: [{ apiId: "bad", type: "base-url-down" as const, message: "a\\| b" }],
    };
    const md = renderMarkdown(buildReport([tricky as (typeof results)[number]]));
    expect(md).toContain("a\\\\\\| b");
  });
  it("embeddable summary cannot terminate an HTML comment", () => {
    const evil = {
      ...results[1],
      findings: [{ apiId: "x", type: "base-url-down" as const, message: "--> <script>" }],
    };
    const out = renderEmbeddableSummary(buildReport([evil as (typeof results)[number]]));
    expect(out).not.toContain("-->");
    expect(out).not.toContain("<");
    expect(JSON.parse(out).findings[0].message).toBe("--> <script>");
  });
});
