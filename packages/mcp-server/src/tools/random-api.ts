import type { ApiEntry } from "@free-api-list/catalog";
import { z } from "zod";
import { type ApiSummary, summarize } from "./common.js";

export const randomApiInputSchema = {
  category: z.string().optional().describe("Only pick from this category id (e.g. 'animals')"),
};

export interface RandomApiInput {
  category?: string | undefined;
}

export function randomApi(
  apis: ApiEntry[],
  input: RandomApiInput,
  random: () => number = Math.random,
): ApiSummary | null {
  const pool = input.category ? apis.filter((api) => api.category === input.category) : apis;
  if (pool.length === 0) return null;
  const entry = pool[Math.floor(random() * pool.length)];
  return entry ? summarize(entry) : null;
}
