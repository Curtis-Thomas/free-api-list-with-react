# Scripts

Source: the `scripts` field of [`package.json`](../../package.json) and each `packages/*/package.json`.

Toolchain: Node `>=24.0.0` (`.nvmrc` pins `26`), pnpm `>=11.0.0` (`packageManager` pins `pnpm@12.26.0`). Run root scripts from the repo root.

## Root

| Command | Runs | What it does |
| --- | --- | --- |
| `pnpm dev` | `pnpm --filter @free-api-list/web dev` | Vite dev server for the web app at `http://localhost:5173` (base `/`). Doesn't exit. |
| `pnpm build` | `pnpm -r build` | Every package's `build`. |
| `pnpm test` | `pnpm -r test` | Vitest in every package. |
| `pnpm typecheck` | `pnpm -r typecheck` | Every package's `typecheck`. |
| `pnpm lint` | `biome check .` | Biome lint and format check over the repo. |
| `pnpm format` | `biome format --write .` | Biome formatting, written in place. |
| `pnpm validate` | `pnpm --filter @free-api-list/catalog validate` | Schema check of every catalog entry. See [Catalog schema](./catalog-schema.md#error-messages). |
| `pnpm test:e2e` | `pnpm --filter @free-api-list/web test:e2e` | Playwright end-to-end tests. |
| `pnpm health` | `pnpm --filter @free-api-list/catalog health` | Catalog health check over the real network. |
| `pnpm changeset` | `changeset` bin from `@changesets/cli` (not a script) | Interactive prompt that writes a changeset to `.changeset/`. |

## `@free-api-list/catalog`

| Script | Command | Notes |
| --- | --- | --- |
| `build` | `tsc -p tsconfig.build.json` | Emits `dist/` for publishing. |
| `typecheck` | `tsc --noEmit` | |
| `test` | `vitest run --passWithNoTests` | |
| `validate` | `tsx scripts/validate.ts` | Exits 1 on the first invalid file. |
| `health` | `tsx scripts/check-health.ts` | Probes every entry's `baseUrl`, `documentationUrl` and CORS (6 at a time, 10 s timeout). Writes `health-report.json`, `health-report.md` and `health-summary.json` to `packages/catalog/health/` (gitignored), or to `--out <dir>` (resolved against `packages/catalog/`; pass an absolute path). Exits 0 even with findings; 1 only if the script crashes. |

## `@free-api-list/mcp-server`

| Script | Command | Notes |
| --- | --- | --- |
| `start` | `tsx src/index.ts` | MCP server over stdio, reading the workspace catalog. Logs go to stderr. |
| `build` | `tsc -p tsconfig.build.json` | Emits `dist/`. |
| `typecheck` | `tsc --noEmit` | |
| `test` | `vitest run --passWithNoTests` | |
| `smoke` | `node scripts/smoke-pack.mjs` | Builds, `pnpm pack`s the server and catalog, installs the tarballs with npm in a temp folder, and checks `tools/list` over stdio returns the four tools. Flags: `--no-build` (skip the build), `--keep` (keep the temp folder). |

## `@free-api-list/web` (private)

| Script | Command | Notes |
| --- | --- | --- |
| `dev` | `vite` | |
| `build` | `tsc --noEmit && vite build` | Output in `dist/`. Set `VITE_BASE_PATH` for a sub-path (Pages uses `/free-api-list-with-react/`) and `VITE_CORS_PROXY_URL` for the proxy. Also writes `dist/404.html`. |
| `preview` | `vite preview` | Serves `dist/` on port 4173. |
| `typecheck` | `tsc --noEmit` | |
| `test` | `vitest run --passWithNoTests` | jsdom; ignores `e2e/`. |
| `test:e2e` | `playwright test` | Chromium only. Builds with base `/free-api-list-with-react/`, serves with `vite preview --port 4173 --strictPort`, and blocks external network. Retries 2 times on CI, 0 locally. First run needs `pnpm --filter @free-api-list/web exec playwright install chromium`. |

## `@free-api-list/cors-proxy` (private)

| Script | Command | Notes |
| --- | --- | --- |
| `dev` | `wrangler dev` | `predev` regenerates the host allowlist first. |
| `deploy` | `wrangler deploy` | `predeploy` regenerates the host allowlist first. |
| `build` | `tsx scripts/build-allowlist.ts && tsc --noEmit` | Writes `src/allowlist.generated.json` (gitignored) from the catalog's `baseUrl` hosts. |
| `typecheck` | `tsx scripts/build-allowlist.ts && tsc --noEmit` | Same as `build`. |
| `test` | `vitest run --passWithNoTests` | |

## Typical timings

On a warm install: `pnpm validate` about 2 s, `pnpm test` about 7 s, `pnpm build` about 5 s, `pnpm test:e2e` 10 to 15 s (it builds first), `pnpm health` 30 to 50 s (network-bound). A cold `pnpm install` takes 10 to 40 s.
