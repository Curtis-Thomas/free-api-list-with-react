import { describe, expect, it } from "vitest";
import { summarize } from "./common.js";
import { FIXTURE_APIS } from "./fixtures.js";
import { randomApi } from "./random-api.js";

describe("randomApi", () => {
  it("uses the supplied random value to pick a summary from the full catalog", () => {
    const first = FIXTURE_APIS[0];
    if (!first) throw new Error("Expected a non-empty fixture catalog");
    expect(randomApi(FIXTURE_APIS, {}, () => 0)).toEqual(summarize(first));
    expect(randomApi(FIXTURE_APIS, {}, () => 0.99)?.id).toBe("secret-api");
  });

  it("samples only entries in the requested category", () => {
    const result = randomApi(FIXTURE_APIS, { category: "animals" }, () => 0.99);
    expect(result?.id).toBe("cataas");
  });

  it("returns null when the category has no matches", () => {
    expect(randomApi(FIXTURE_APIS, { category: "missing" })).toBeNull();
  });

  it("returns null for an empty catalog", () => {
    expect(randomApi([], {})).toBeNull();
  });
});
