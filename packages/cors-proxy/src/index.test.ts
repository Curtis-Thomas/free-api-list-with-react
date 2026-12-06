import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "./index.js";

const ORIGIN = "https://curtis-thomas.github.io";

function proxyRequest(target: string): Request {
  return new Request(`https://proxy.example/?url=${encodeURIComponent(target)}`, {
    headers: { Origin: ORIGIN },
  });
}

function redirectTo(location: string): Response {
  return new Response(null, { status: 302, headers: { Location: location } });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("cors-proxy redirects", () => {
  it("blocks a redirect that leaves the host allowlist", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(redirectTo("https://evil.example/steal"));
    vi.stubGlobal("fetch", fetchMock);

    const res = await worker.fetch(proxyRequest("https://amiiboapi.com/api/"));

    expect(res.status).toBe(403);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("follows a redirect that stays on an allowed host", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(redirectTo("/api/amiibo/"))
      .mockResolvedValueOnce(new Response('{"ok":true}', { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const res = await worker.fetch(proxyRequest("https://amiiboapi.com/api/"));

    expect(res.status).toBe(200);
    expect(await res.text()).toBe('{"ok":true}');
    expect(fetchMock).toHaveBeenLastCalledWith(
      "https://amiiboapi.com/api/amiibo/",
      expect.anything(),
    );
  });
});
