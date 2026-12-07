import { describe, expect, it } from "vitest";
import { isAllowedOrigin } from "./origins.js";

describe("isAllowedOrigin", () => {
  it("allows the Pages site and local dev origins", () => {
    expect(isAllowedOrigin("https://curtis-thomas.github.io")).toBe(true);
    expect(isAllowedOrigin("http://localhost:5173")).toBe(true);
    expect(isAllowedOrigin("http://localhost:4173")).toBe(true);
  });

  it("rejects missing, foreign, and look-alike origins", () => {
    expect(isAllowedOrigin(null)).toBe(false);
    expect(isAllowedOrigin("https://evil.example")).toBe(false);
    expect(isAllowedOrigin("https://curtis-thomas.github.io.evil.example")).toBe(false);
    expect(isAllowedOrigin("http://curtis-thomas.github.io")).toBe(false);
  });
});
