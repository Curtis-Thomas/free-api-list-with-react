import { describe, expect, it } from "vitest";
import { buildUrl, formatBytes, jsonError, toCurl } from "./fetch-api.js";

// qa 2026-12-06 #11 (request tester upgrade)
describe("buildUrl", () => {
  it("joins base and path with exactly one slash", () => {
    expect(buildUrl("https://a.test/api", "/items")).toBe("https://a.test/api/items");
    expect(buildUrl("https://a.test/api/", "/items")).toBe("https://a.test/api/items");
    expect(buildUrl("https://a.test/api", "items")).toBe("https://a.test/api/items");
  });

  it("encodes params and skips blank keys", () => {
    expect(
      buildUrl("https://a.test", "/s", [
        { key: "q", value: "a b&c" },
        { key: " ", value: "ignored" },
      ]),
    ).toBe("https://a.test/s?q=a%20b%26c");
  });

  it("appends to an existing query string", () => {
    expect(buildUrl("https://a.test", "/s?x=1", [{ key: "y", value: "2" }])).toBe(
      "https://a.test/s?x=1&y=2",
    );
  });
});

describe("toCurl", () => {
  it("omits -X for GET", () => {
    expect(toCurl({ method: "GET", url: "https://a.test/x" })).toBe("curl 'https://a.test/x'");
  });

  it("adds headers, a JSON content type and the body for POST", () => {
    expect(
      toCurl({
        method: "POST",
        url: "https://a.test/x",
        body: `{"n":"it's"}`,
        headers: [{ key: "X-Key", value: "abc" }],
      }),
    ).toBe(
      `curl -X POST 'https://a.test/x' -H 'X-Key: abc' -H 'Content-Type: application/json' --data '{"n":"it'\\''s"}'`,
    );
  });
});

describe("jsonError", () => {
  it("accepts empty and valid JSON", () => {
    expect(jsonError("")).toBeNull();
    expect(jsonError('{"a":1}')).toBeNull();
  });

  it("returns a message for invalid JSON", () => {
    expect(jsonError("{a:1}")).toEqual(expect.any(String));
  });
});

describe("formatBytes", () => {
  it("picks a readable unit", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2.0 KB");
    expect(formatBytes(3 * 1024 * 1024)).toBe("3.0 MB");
  });
});
