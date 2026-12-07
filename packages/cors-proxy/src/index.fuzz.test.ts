// Property-based (fuzz) tests for the proxy's security boundaries.
// Whatever the inputs, the proxy must never fetch a host outside the catalog
// allowlist and must never serve an origin outside ALLOWED_ORIGINS.
import fc from "fast-check";
import { afterEach, describe, expect, it, vi } from "vitest";
import ALLOWED_HOSTS from "./allowlist.generated.json";
import worker from "./index.js";
import { ALLOWED_ORIGINS, isAllowedOrigin } from "./origins.js";

const ALLOWED = new Set<string>(ALLOWED_HOSTS);
const ORIGIN = ALLOWED_ORIGINS[0] as string;
const MAX_REDIRECTS = 5;

function proxyRequest(target: string, origin: string | null = ORIGIN): Request {
  const headers: Record<string, string> = {};
  if (origin !== null) headers.Origin = origin;
  return new Request(`https://proxy.example/?url=${encodeURIComponent(target)}`, { headers });
}

function hostOf(input: unknown): string {
  const raw = input instanceof Request ? input.url : String(input);
  return new URL(raw).host;
}

// Redirect targets that try to escape the allowlist: absolute, protocol-relative,
// backslash tricks, userinfo tricks, ports, or just random junk.
const allowedHost = fc.constantFrom(...ALLOWED_HOSTS);
const hostileLocation = fc.oneof(
  fc.webUrl({ withQueryParameters: true, withFragments: true }),
  fc.webPath(),
  fc.domain().map((d) => `//${d}/x`),
  fc.domain().map((d) => `\\\\${d}/x`),
  fc.domain().map((d) => `/\\${d}/x`),
  fc.tuple(allowedHost, fc.domain()).map(([a, d]) => `https://${a}@${d}/`),
  fc.tuple(allowedHost, fc.domain()).map(([a, d]) => `https://${d}/${a}`),
  fc.tuple(allowedHost, fc.integer({ min: 1, max: 65535 })).map(([a, p]) => `https://${a}:${p}/`),
  allowedHost.map((a) => `https://${a}/next`),
  fc.string(),
);

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("cors-proxy properties", () => {
  it("only accepts origins from ALLOWED_ORIGINS", () => {
    fc.assert(
      fc.property(
        fc.oneof(fc.webUrl(), fc.string(), fc.constantFrom(...ALLOWED_ORIGINS)),
        (origin) => {
          expect(isAllowedOrigin(origin)).toBe(ALLOWED_ORIGINS.includes(origin));
        },
      ),
    );
  });

  it("rejects disallowed origins before fetching anything", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.oneof(fc.webUrl(), fc.string()).filter((o) => !ALLOWED_ORIGINS.includes(o)),
        fc.webUrl(),
        async (origin, target) => {
          const fetchMock = vi.fn();
          vi.stubGlobal("fetch", fetchMock);
          let req: Request;
          try {
            req = proxyRequest(target, origin);
          } catch {
            return; // not a valid header value, so a browser couldn't send it either
          }
          const res = await worker.fetch(req);
          expect(res.status).toBe(403);
          expect(fetchMock).not.toHaveBeenCalled();
        },
      ),
    );
  });

  it("never fetches a target host outside the allowlist", async () => {
    await fc.assert(
      fc.asyncProperty(fc.oneof(fc.webUrl(), hostileLocation), async (target) => {
        const fetchMock = vi.fn().mockResolvedValue(new Response("ok", { status: 200 }));
        vi.stubGlobal("fetch", fetchMock);
        await worker.fetch(proxyRequest(target));
        for (const [input] of fetchMock.mock.calls) {
          expect(ALLOWED.has(hostOf(input))).toBe(true);
        }
      }),
    );
  });

  it("never follows a redirect chain off the allowlist", async () => {
    await fc.assert(
      fc.asyncProperty(
        allowedHost,
        fc.array(hostileLocation, { minLength: 1, maxLength: MAX_REDIRECTS + 2 }),
        async (start, locations) => {
          const fetchMock = vi.fn();
          for (const location of locations) {
            fetchMock.mockResolvedValueOnce(
              new Response(null, { status: 302, headers: { Location: location } }),
            );
          }
          fetchMock.mockResolvedValue(new Response("ok", { status: 200 }));
          vi.stubGlobal("fetch", fetchMock);

          let res: Response;
          try {
            res = await worker.fetch(proxyRequest(`https://${start}/`));
          } catch {
            // An unparseable Location makes the worker throw (Cloudflare returns a 500).
            // That is acceptable as long as nothing off-allowlist was fetched.
            res = new Response(null, { status: 500 });
          }

          expect(fetchMock.mock.calls.length).toBeLessThanOrEqual(MAX_REDIRECTS + 1);
          for (const [input] of fetchMock.mock.calls) {
            expect(ALLOWED.has(hostOf(input))).toBe(true);
          }
          if (res.status === 200) {
            expect(ALLOWED.has(hostOf(fetchMock.mock.calls.at(-1)?.[0]))).toBe(true);
          }
        },
      ),
    );
  });
});
