# CLAUDE.md

This file is a thin pointer for Claude Code working in this repository. The canonical conventions live in [`AGENTS.md`](./AGENTS.md) — read that first. Long-form docs are in [`docs/`](./docs/README.md).

## Claude-Code-specific notes

- The toolchain is Node 26 and pnpm 12 (Node 24 also works). `pnpm install` takes ~10–40 seconds on a cold install. `pnpm validate`, `pnpm typecheck`, and `pnpm test` each take <10 seconds. `pnpm test:e2e` takes ~10–15 seconds (it does a production build first) and needs Chromium installed once via `pnpm --filter @free-api-list/web exec playwright install chromium`. `pnpm health` makes real network calls and takes ~30–50 seconds. Don't assume any of them are hung if they take a moment.
- The web app, the MCP server and the CORS proxy all depend on `@free-api-list/catalog`. After editing schema/loader code, run `pnpm -r typecheck` to catch cross-package breakage.
- Don't try to start the dev server (`pnpm dev`) inside a foreground tool call — it doesn't exit. Run it as a background process, or run `pnpm build` to check that the app compiles.
- The MCP server loads the catalog once on startup, from the `apis/` folder next to the catalog package's loader (`packages/catalog/apis/` in the workspace). Restart it to pick up catalog edits.
- On Windows Git Bash, set `MSYS_NO_PATHCONV=1` when passing a leading-slash value such as `VITE_BASE_PATH=/free-api-list-with-react/`, or MSYS rewrites it into a Windows path.

## Maintainer workflow

These are checked in under `.claude/`; [`docs/reference/agents-and-skills.md`](./docs/reference/agents-and-skills.md) lists their tools, models and limits.

- **`/today`** ([`.claude/skills/today/`](./.claude/skills/today/SKILL.md)): daily triage. It gathers repo state read-only, shows a one-screen prioritized plan, dispatches agents on `go`, and runs each GitHub write only after it's confirmed. How-to: [`docs/how-to/triage-with-today.md`](./docs/how-to/triage-with-today.md).
- **`/qa`** ([`.claude/skills/qa/`](./.claude/skills/qa/SKILL.md)): live QA against the running app, using the Playwright MCP from `.mcp.json`. Fixes during the loop, tests at the end. How-to: [`docs/how-to/run-a-qa-session.md`](./docs/how-to/run-a-qa-session.md).
- **`/wrap`** ([`.claude/skills/wrap/`](./.claude/skills/wrap/SKILL.md)): closes a session that went past `/today`'s action list. It re-checks what was done, puts the checkout back on an up-to-date `main`, saves the `/today` snapshot and prints a one-screen summary. No GitHub writes, no commits.
- **Agents** in [`.claude/agents/`](./.claude/agents/): `oss-moderator` (first review of a PR or issue), `catalog-curator` (verifies one catalog entry), `docs-maintainer` (docs drift review; writes docs only when asked).

All three skills set `disable-model-invocation: true`: only the maintainer starts them. Nothing is posted, merged, closed or labeled on GitHub without explicit maintainer confirmation of that specific action. Shared permissions are in `.claude/settings.json`; `gh` write commands, `git push` and publishing are under `ask`.

## Common prompts

Concrete examples a contributor or the maintainer might paste:

> Add the [Open-Meteo weather] API to the catalog. The docs are at https://open-meteo.com/en/docs. Follow `AGENTS.md`.

> Search for any API entries that have `cors: "unknown"` and audit the docs URLs to determine the correct value. Update each file.

> Add a new MCP tool `random_api()` that returns one random ApiEntry. Follow `docs/how-to/add-an-mcp-tool.md` and add tests.

> Build the web app and report any TypeScript errors. Don't try to fix them yet — summarize the failures.

> /today

> /today noapi

> /wrap re-check daily-cat-facts on 22 Dec

> /qa the category page on mobile

> Use oss-moderator to review PR #160.

> Use docs-maintainer in review mode to check this branch for docs drift against `main`.

## What not to do

- Don't rewrite the Zod schema in a contributor PR. Schema changes are maintainer-only.
- Don't bypass `pnpm validate`. If it fails on your entry, the message names the field — fix it.
- Don't add `console.log` calls to the MCP server stdio path; the protocol uses stdout. Use `console.error` if you need to log.
- Don't introduce a new bundler, test runner, or lint tool. The stack is fixed: Vite, Vitest, Biome. The one sanctioned addition is Playwright (`@playwright/test`) as the e2e runner; Vitest stays the unit runner.
- Don't run `gh` write commands (comment, review, label, merge, close) outside a confirmed `/today` action list or an explicit maintainer request.
- Don't commit `.claude/settings.local.json` or anything under `.claude/today/`; both are gitignored for a reason.
