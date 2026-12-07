import { beforeEach, describe, expect, it } from "vitest";
import {
  addToHistory,
  HISTORY_KEY,
  HISTORY_LIMIT,
  type HistoryEntry,
  headerNamesOf,
  loadHistory,
  saveHistory,
  timeAgo,
} from "./history.js";

// qa 2026-12-06 #13 (request history)
function entry(overrides: Partial<HistoryEntry> = {}): HistoryEntry {
  return {
    id: "1",
    method: "GET",
    base: "https://a.test",
    path: "/x",
    params: [],
    headerNames: [],
    body: "",
    status: 200,
    at: 0,
    ...overrides,
  };
}

describe("addToHistory", () => {
  it("puts the newest first and moves a repeated request to the top", () => {
    const a = entry({ id: "a", path: "/a" });
    const b = entry({ id: "b", path: "/b" });
    const again = entry({ id: "a2", path: "/a" });
    expect(addToHistory(addToHistory(addToHistory([], a), b), again).map((e) => e.id)).toEqual([
      "a2",
      "b",
    ]);
  });

  it("caps the list", () => {
    let list: HistoryEntry[] = [];
    for (let i = 0; i < HISTORY_LIMIT + 5; i++)
      list = addToHistory(list, entry({ id: `${i}`, path: `/${i}` }));
    expect(list).toHaveLength(HISTORY_LIMIT);
    expect(list[0]?.id).toBe(`${HISTORY_LIMIT + 4}`);
  });
});

describe("headerNamesOf", () => {
  it("keeps names only, never values", () => {
    expect(
      headerNamesOf([
        { key: " X-Api-Key ", value: "secret" },
        { key: "", value: "v" },
      ]),
    ).toEqual(["X-Api-Key"]);
  });
});

describe("loadHistory / saveHistory", () => {
  beforeEach(() => window.localStorage.clear());

  it("round-trips entries", () => {
    saveHistory([entry()]);
    expect(loadHistory()).toEqual([entry()]);
  });

  it("drops malformed entries and survives bad JSON", () => {
    window.localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify([entry(), { id: 1 }, { ...entry(), method: "HACK" }]),
    );
    expect(loadHistory()).toHaveLength(1);
    window.localStorage.setItem(HISTORY_KEY, "{not json");
    expect(loadHistory()).toEqual([]);
  });
});

describe("timeAgo", () => {
  it("formats relative times", () => {
    const now = 10_000_000;
    expect(timeAgo(now - 5_000, now)).toBe("just now");
    expect(timeAgo(now - 5 * 60_000, now)).toBe("5 min ago");
    expect(timeAgo(now - 3 * 3_600_000, now)).toBe("3 h ago");
    expect(timeAgo(now - 2 * 86_400_000, now)).toBe("2 d ago");
  });
});
