import type { HttpMethod } from "@free-api-list/catalog";
import type { KeyValue } from "./fetch-api.js";

export const HISTORY_KEY = "request-history";
export const HISTORY_LIMIT = 20;

const KNOWN_METHODS: readonly string[] = ["GET", "POST", "PUT", "PATCH", "DELETE"];

export interface HistoryEntry {
  id: string;
  method: HttpMethod;
  base: string;
  path: string;
  params: KeyValue[];
  /** Header names only: values are never stored, because that's where API keys go. */
  headerNames: string[];
  body: string;
  /** HTTP status, or null when the request failed before a response. */
  status: number | null;
  at: number;
}

function sameRequest(a: HistoryEntry, b: HistoryEntry): boolean {
  return (
    a.method === b.method &&
    a.base === b.base &&
    a.path === b.path &&
    a.body === b.body &&
    JSON.stringify(a.params) === JSON.stringify(b.params) &&
    JSON.stringify(a.headerNames) === JSON.stringify(b.headerNames)
  );
}

/** Newest first; an identical request moves to the top instead of duplicating; capped at HISTORY_LIMIT. */
export function addToHistory(list: HistoryEntry[], entry: HistoryEntry): HistoryEntry[] {
  return [entry, ...list.filter((e) => !sameRequest(e, entry))].slice(0, HISTORY_LIMIT);
}

export function headerNamesOf(headers: KeyValue[]): string[] {
  return headers.map((h) => h.key.trim()).filter((k) => k !== "");
}

function isEntry(value: unknown): value is HistoryEntry {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "method" in value &&
    typeof value.method === "string" &&
    KNOWN_METHODS.includes(value.method) &&
    "base" in value &&
    typeof value.base === "string" &&
    "path" in value &&
    typeof value.path === "string" &&
    "params" in value &&
    Array.isArray(value.params) &&
    "headerNames" in value &&
    Array.isArray(value.headerNames) &&
    "body" in value &&
    typeof value.body === "string" &&
    "at" in value &&
    typeof value.at === "number"
  );
}

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isEntry).slice(0, HISTORY_LIMIT) : [];
  } catch {
    return [];
  }
}

export function saveHistory(list: HistoryEntry[]): void {
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
  } catch {
    // storage full or unavailable (private mode): history just won't persist
  }
}

export function timeAgo(at: number, now: number = Date.now()): string {
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return `${d} d ago`;
}
