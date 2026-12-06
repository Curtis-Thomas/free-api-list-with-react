# Add an MCP tool

This guide adds a tool to `@free-api-list/mcp-server`. New tools are larger changes, so open an issue or Discussion first and agree on the tool's name and shape. The existing tools are listed in the [MCP tools reference](../reference/mcp-tools.md).

The example adds `random_api`, which returns one random entry.

## Steps

1. **Create the tool file** at `packages/mcp-server/src/tools/<kebab-name>.ts`. Export a raw Zod shape for the input (an object of Zod fields, not `z.object(...)`), an input type, and a pure function that takes `(apis: ApiEntry[], input)` and returns serializable data:

   ```ts
   import type { ApiEntry } from "@free-api-list/catalog";
   import { z } from "zod";
   import { type ApiSummary, summarize } from "./common.js";

   export const randomApiInputSchema = {
     category: z.string().optional().describe("Only pick from this category id"),
   };

   export interface RandomApiInput {
     category?: string | undefined;
   }

   export function randomApi(
     apis: ApiEntry[],
     input: RandomApiInput,
     random: () => number = Math.random,
   ): ApiSummary | null {
     const pool = input.category ? apis.filter((a) => a.category === input.category) : apis;
     const pick = pool[Math.floor(random() * pool.length)];
     return pick ? summarize(pick) : null;
   }
   ```

   Reuse `summarize`, `tokenize` and `scoreMatch` from `common.ts` rather than writing new helpers. For a known failure, export an error class (see `ApiNotFoundError` in `get-api.ts`). Use `.js` in relative imports. Write `| undefined` on optional properties, because `exactOptionalPropertyTypes` is on.

2. **Register it** in `packages/mcp-server/src/server.ts`, inside `buildServer`:

   ```ts
   server.registerTool(
     "random_api",
     {
       description: "Return one random API from the catalog, optionally within a category.",
       inputSchema: randomApiInputSchema,
     },
     async (input) => jsonContent(randomApi(apis, input)),
   );
   ```

   Import `randomApi` and `randomApiInputSchema` at the top, keeping the import lines in alphabetical order by path; Biome's import sorting makes `pnpm lint` fail otherwise. Tool names are `snake_case`. If the tool can fail in a known way, catch your error class and return `{ content: [{ type: "text", text: error.message }], isError: true }`, as `get_api` does.

3. **Write a colocated test** at `packages/mcp-server/src/tools/<kebab-name>.test.ts` against `FIXTURE_APIS` from `fixtures.ts`. Cover each filter and the empty case:

   ```ts
   import { describe, expect, it } from "vitest";
   import { FIXTURE_APIS } from "./fixtures.js";
   import { randomApi } from "./random-api.js";

   describe("randomApi", () => {
     it("returns null when the category has no APIs", () => {
       expect(randomApi(FIXTURE_APIS, { category: "no-such-category" })).toBeNull();
     });
   });
   ```

4. **Update the smoke test's expected list.** `packages/mcp-server/scripts/smoke-pack.mjs` asserts the exact tool names in `EXPECTED_TOOLS`. Add yours.

5. **Run the checks:**

   ```bash
   pnpm --filter @free-api-list/mcp-server test
   pnpm typecheck && pnpm lint
   pnpm --filter @free-api-list/mcp-server smoke
   ```

   The smoke test builds and packs the server, installs it in a temp folder and lists its tools over stdio, so it catches a tool that works in tests but isn't registered.

6. **Try it in a client** from your clone. Run the server with `pnpm --filter @free-api-list/mcp-server start` from the repo root, or point Claude Code at it:

   ```bash
   claude mcp add free-api-list-dev -- pnpm --dir /path/to/free-api-list-with-react --filter @free-api-list/mcp-server start
   ```

7. **Update the docs:** add the tool to [`docs/reference/mcp-tools.md`](../reference/mcp-tools.md) and to the tools table in `packages/mcp-server/README.md`.

8. **Add a changeset**, because this changes a published package. Pick `@free-api-list/mcp-server` and a `minor` bump:

   ```bash
   pnpm changeset
   ```

   Commit the generated `.changeset/*.md` file with your PR.

## Rules that apply

- The server never makes HTTP calls to the catalogued APIs; it only reads the catalog it loaded at startup.
- Don't add `console.log` anywhere on the server path. stdout carries the MCP protocol; use `console.error` for logs.
- Don't read catalog data from anywhere except `@free-api-list/catalog`. See [Architecture](../explanation/architecture.md).
