# AGENTS.md

Canonical conventions for AI coding agents (Claude Code, Cursor, Aider, Codex, etc.) working in this repository. Humans should read this too — it's the source of truth for "how things are done here."

## What this repo is

A pnpm-workspace monorepo with four packages:

```
free-api-list/
├── packages/
│   ├── catalog/          # Data + Zod schema + loader. Zero deps on React, MCP or Cloudflare.
│   ├── web/              # Vite + React 19 + TS + MUI 9. Consumes catalog.
│   ├── mcp-server/       # @modelcontextprotocol/sdk. Consumes catalog.
│   └── cors-proxy/       # Cloudflare Worker. Builds its host allowlist from catalog.
```

The catalog is upstream of everything. `web`, `mcp-server` and `cors-proxy` import from `@free-api-list/catalog`. The catalog never imports from any consumer. **Do not break that one-way rule.** The reasons are in [`docs/explanation/architecture.md`](./docs/explanation/architecture.md).

Long-form docs live in [`docs/`](./docs/README.md), split by Diátaxis quadrant (tutorials, how-to, reference, explanation). This file stays the short, tool-agnostic source of conventions.

## Commands

Run from the repo root. Every root and package script, with flags, is in [`docs/reference/scripts.md`](./docs/reference/scripts.md).

| Command | What it does |
| --- | --- |
| `pnpm install` | Install all workspace dependencies. |
| `pnpm dev` | Start the web app dev server (Vite, port 5173). |
| `pnpm validate` | Validate every `apis/*.json` against the Zod schema. CI runs this. |
| `pnpm typecheck` | TypeScript strict typecheck across all packages. |
| `pnpm lint` | Biome lint + format check. |
| `pnpm format` | Biome auto-format. |
| `pnpm test` | Vitest in all packages. |
| `pnpm test:e2e` | Playwright end-to-end tests (`@playwright/test`, Chromium) in `packages/web/e2e/`. Builds the web app with the Pages base path, serves it with `vite preview` on port 4173, and stubs all external network. First run: `pnpm --filter @free-api-list/web exec playwright install chromium`. Vitest ignores `e2e/`. |
| `pnpm health` | Catalog health check: probes every entry's `baseUrl`, `documentationUrl` and CORS over the real network and writes reports to `packages/catalog/health/` (gitignored). Exits 0 unless the script crashes. Not part of CI on PRs; see [`docs/how-to/run-the-health-check.md`](./docs/how-to/run-the-health-check.md). |
| `pnpm build` | Build every package. |
| `pnpm --filter @free-api-list/mcp-server start` | Run the MCP server over stdio. |
| `pnpm --filter @free-api-list/mcp-server smoke` | Build, `pnpm pack` the server and catalog, install the tarballs with npm in a temp dir, and check `tools/list` over stdio. |
| `pnpm changeset` | Add a changeset for a change to a published package (`mcp-server`, `catalog`). Not needed for catalog-only PRs. |

Expected timings on a warm install: `pnpm validate` ~2s; `pnpm test` ~7s total; `pnpm build` ~5s; `pnpm test:e2e` ~10–15s (includes a production build); `pnpm health` ~30–50s.

## Hosting

- The web app is deployed to GitHub Pages by GitHub Actions.
- The CORS proxy runs as a Cloudflare Worker. The web app reads its URL from `VITE_CORS_PROXY_URL` at build time.

## Adding an API (the JSON-file workflow)

This is the most common contribution. Beginners can do it; no TypeScript or build-system knowledge required.

1. Create one file at `packages/catalog/apis/<id>.json`. The filename (without `.json`) must equal the `id` field inside.
2. Fill in every field of the template below. `tags`, `cors`, `https` and `pricing` have schema defaults, but every existing entry sets them explicitly; keep doing that.
3. Run `pnpm validate`, then open a PR. CI runs the same check first.

The step-by-step guide is [`docs/how-to/add-an-api.md`](./docs/how-to/add-an-api.md); every field, type and constraint is in [`docs/reference/catalog-schema.md`](./docs/reference/catalog-schema.md).

Template:

```json
{
  "id": "kebab-case-id",
  "name": "Display Name",
  "description": "20–500 character description of what this API does and when to use it.",
  "category": "animals",
  "difficulty": "beginner",
  "baseUrl": "https://api.example.com/v1",
  "documentationUrl": "https://example.com/docs",
  "auth": { "required": false, "type": "none" },
  "endpoints": [
    { "path": "/things", "method": "GET", "description": "List things" }
  ],
  "tags": ["example", "demo"],
  "cors": "yes",
  "https": true,
  "pricing": "free",
  "addedAt": "2026-05-21"
}
```

Field rules in brief:

- `id`: lowercase letters, digits, hyphens only. Must match the filename.
- `description`: 20–500 chars. Lead with what it does; one or two sentences, in your own words.
- `category`: must be an id in `packages/catalog/categories.json`.
- `auth`: `{ "required": false, "type": "none" }` for unauthenticated APIs. For keyed APIs use `{ "required": true, "type": "api_key", "notes": "…" }`.
- `cors`: `yes` if the API allows browser calls, `no` if known-blocked, `unknown` if you haven't checked. If `no`, the web app's request tester turns the CORS proxy on by default.
- `addedAt`: `YYYY-MM-DD`.

When validation fails, the message names the file and the field, for example:

```text
✗ catalog validation failed in apis/my-api.json:
  - field `documentationUrl` invalid url
```

## Adding a category

Edit `packages/catalog/categories.json`. Append an entry; keep the kebab-case `id` and a Title Case `label`. Run `pnpm validate` locally to confirm no entries reference a removed category.

## Adding or modifying an MCP tool

Tools live in `packages/mcp-server/src/tools/`. One file per tool (`kebab-name.ts`). Each tool exports:

- A raw Zod shape for its input — a plain object of Zod fields, not `z.object(...)` — named `<camelName>InputSchema` (for example `listApisInputSchema`).
- A pure function that takes `(apis: ApiEntry[], input)` and returns a serializable result.
- Optionally, a custom error class for known failure modes (see `ApiNotFoundError`).

After writing the tool, register it with `server.registerTool` in `packages/mcp-server/src/server.ts` (tool names are `snake_case`), add its name to `EXPECTED_TOOLS` in `packages/mcp-server/scripts/smoke-pack.mjs`, and add a vitest spec colocated with the tool (`<kebab-name>.test.ts`) that exercises filters and edge cases against `FIXTURE_APIS`. Add a changeset. Full walk-through: [`docs/how-to/add-an-mcp-tool.md`](./docs/how-to/add-an-mcp-tool.md); current tools: [`docs/reference/mcp-tools.md`](./docs/reference/mcp-tools.md).

The server never talks to the cataloged APIs — it only reads from the local catalog. HTTP calls are the consuming agent's responsibility.

## Coding conventions

- **TypeScript strict.** `strict: true`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` are all on. Don't suppress with `as` casts; reshape the types instead.
- **No `any`.** Enforced by Biome. Use `unknown` plus narrowing.
- **Prefer named exports.** Default exports only for entry points (`App`, page components for lazy routing, MCP `index.ts`).
- **File naming.** Kebab-case for source files (`get-api.ts`, `api-card.tsx` — except React components, which are PascalCase by convention here: `ApiCard.tsx`). Tests colocated with sources as `*.test.ts(x)`.
- **Imports** in TS source files use `.js` extensions even when pointing at `.ts` (`moduleResolution: bundler` requires this for clean Node interop).
- **No comments unless the *why* is non-obvious.** Reading the code should explain the *what*.
- **Use the `sx` prop** for one-off MUI styles. No styled-components. The theme is in `packages/web/src/theme/themes.ts`.

## What not to touch in a contributor PR

These changes are maintainer-only — open an issue first:

- `packages/catalog/src/schema.ts` (the Zod schema).
- `packages/catalog/categories.json` removals (additions are fine).
- The TS strict settings in `tsconfig.base.json`.
- The lockfile (`pnpm-lock.yaml`).
- `package.json` of any package (except adding a single dep with rationale in the PR).
- `.github/workflows/*` (CI and release).
- `.changeset/config.json` and the `publishConfig` / `exports` / `files` fields that control what gets published.
- Generated build outputs (`dist/`, `build/`).

## How CI evaluates a PR

The `ci` job in `.github/workflows/ci.yml` runs, in order, on Node 24 and 26:

1. `pnpm install --frozen-lockfile` (cached pnpm store)
2. `pnpm validate` ← the schema check; first, so bad API entries fail fast
3. `pnpm typecheck`
4. `pnpm lint`
5. `pnpm test`
6. `pnpm build`
7. `pnpm --filter @free-api-list/mcp-server smoke --no-build` (Node 26 leg only)
8. A Pages-base-path web build uploaded as the `web-dist` artifact (Node 26 leg only)

A separate `e2e` job runs `pnpm test:e2e` (Playwright, Chromium, 2 retries, report and traces uploaded on failure). The scheduled `catalog-health` workflow runs `pnpm health` weekly and opens or updates a single `catalog-health` issue; it never edits catalog files.

PRs also run Dependency Review (fails on new high-severity vulnerabilities) and CodeQL. A green CI run is required before a maintainer reviews.

## Working with Claude Code

A short, repeatable prompt that works well for the most common task:

> Add the [X API] to the catalog. Use the docs at [URL]. Open `AGENTS.md` for the JSON template and field rules.

For more ambitious work (adding a tool, refactoring the web app), read this document plus the relevant package's source before making changes. See `CLAUDE.md` for Claude-Code-specific notes, including the maintainer agents and skills in `.claude/`.

## Docs

When a change makes a doc wrong, fix the doc in the same PR. Each fact lives in one place: conventions here, long-form docs in `docs/` (one Diátaxis quadrant per page), deploy and bootstrap steps in `DEPLOY.md`. Use relative links between docs; `packages/mcp-server/README.md` is the npm page, so it uses absolute links. Avoid "simply", "just" and "easy".

## Architecture in one paragraph

`catalog` (JSON + Zod schema + loader) → consumed by `web` (static site on GitHub Pages, imports the JSON at build time via `import.meta.glob`), `mcp-server` (stdio MCP server on npm, loads the catalog at startup; tools `list_apis`, `search_apis`, `get_api`, `suggest_apis_for_task`) and `cors-proxy` (Cloudflare Worker, host allowlist generated from the catalog). Diagram and rationale: [`docs/explanation/architecture.md`](./docs/explanation/architecture.md).

If you're about to add something that pulls catalog data from outside the `catalog` package, stop and put it in the catalog instead. The whole design depends on one source of truth.
