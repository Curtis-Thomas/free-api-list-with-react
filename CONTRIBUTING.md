# Contributing

Thank you for considering a contribution! There are two clear tracks depending on what you want to do.

If you're a first-time contributor, **Track A** is the right one. You don't need to know TypeScript or how the build works — you just edit one JSON file.

---

## Track A — Add an API (no coding required)

Goal: catalog a new free API so it appears on the website and is exposed to AI agents through the MCP server.

### Step 1 — Fork the repo

Click "Fork" on GitHub. Clone your fork locally if you want to test, or edit directly in the GitHub web UI for the smallest possible workflow.

### Step 2 — Create one JSON file

Add a single file at `packages/catalog/apis/<your-api-id>.json`. The filename (without `.json`) must match the `id` field inside the file.

Template — copy this, then change every value:

```json
{
  "id": "kebab-case-id",
  "name": "Display Name",
  "description": "A 20–500 character explanation of what this API does and when someone would use it.",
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

Field guide:

| Field | What to put |
| --- | --- |
| `id` | lowercase letters, digits, hyphens — e.g. `cat-facts-ninja` |
| `name` | what humans call this API |
| `description` | one or two sentences; 20 to 500 characters |
| `category` | one of the ids in [`packages/catalog/categories.json`](./packages/catalog/categories.json) |
| `difficulty` | `beginner`, `intermediate`, or `advanced` |
| `baseUrl` | the API's base URL |
| `documentationUrl` | a public docs page |
| `auth.required` | `false` if no auth needed, `true` otherwise. If `true`, set `auth.type` to `api_key`, `oauth`, `bearer`, or `basic` |
| `endpoints` | at least one. `method` is one of `GET POST PUT PATCH DELETE` |
| `tags` | a few short keywords |
| `cors` | `yes` if you've tested the API works from a browser, `no` if it doesn't, `unknown` otherwise |
| `https` | `true` if the API supports HTTPS |
| `pricing` | `free`, `freemium` (paid tier exists), or `trial` |
| `addedAt` | today's date in `YYYY-MM-DD` format |

### Step 3 — Open a Pull Request

When you push the file, GitHub Actions will validate the JSON against the schema and report any problem inline. If it's green, a maintainer will review and merge. If it's red, the error message names the file and the specific field — fix that one thing and push again.

You don't need a changeset or any release step. The maintainer bundles catalog additions into the next npm release of the MCP server.

### Need a new category?

Edit [`packages/catalog/categories.json`](./packages/catalog/categories.json) and add a `{ "id": "kebab-case", "label": "Display Name" }` entry. Mention it in your PR description.

---

## Track B — Work on the codebase

Goal: add a feature to the web app, add an MCP tool, fix a bug, etc.

### Prerequisites

- [Node.js](https://nodejs.org) 24 LTS or later (`.nvmrc` pins 26, which CI also tests)
- [pnpm](https://pnpm.io/installation) 11 or later (the exact version, 12.26.0, is pinned in `packageManager`; pnpm 11+ switches to it automatically)

### Setup

```bash
git clone https://github.com/curtis-thomas/free-api-list-with-react.git
cd free-api-list-with-react
pnpm install
pnpm dev      # opens the web app at http://localhost:5173
```

### Where things live

```
packages/
├── catalog/         # The Zod schema, loader, and JSON entries. Don't import React or MCP from here.
├── web/             # Vite + React 19 + TS + MUI 9. Imports from catalog.
└── mcp-server/      # @modelcontextprotocol/sdk. Imports from catalog.
```

[`AGENTS.md`](./AGENTS.md) is the full conventions document — schema rules, package boundaries, coding style, the works. Read it before making non-trivial changes.

### Commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | Web app dev server |
| `pnpm validate` | Schema-check every API entry |
| `pnpm typecheck` | Strict TS check across all packages |
| `pnpm lint` | Biome lint + format check |
| `pnpm format` | Biome auto-format |
| `pnpm test` | Vitest everywhere |
| `pnpm test:e2e` | Playwright end-to-end tests (see below) |
| `pnpm health` | Probe every catalogued API's URLs and CORS over the real network (maintainers; writes to `packages/catalog/health/`) |
| `pnpm build` | Build every package |
| `pnpm changeset` | Describe a change to a published package (see below) |
| `pnpm --filter @free-api-list/mcp-server smoke` | Pack the MCP server, install it from the tarball in a temp folder, and list its tools over stdio |

### Running the end-to-end tests

The e2e suite lives in `packages/web/e2e/` and uses [Playwright](https://playwright.dev). It builds the web app with the GitHub Pages base path and tests the production build through `vite preview`. All external network is blocked, and API calls are stubbed with `page.route`.

```bash
pnpm --filter @free-api-list/web exec playwright install chromium   # once
pnpm test:e2e
```

Prefer role and label locators (`getByRole`, `getByLabel`); if an element has no accessible name, add an `aria-label` rather than reaching for a CSS selector. Failed CI runs upload the Playwright report and traces as artifacts.

### Using Claude Code

This repository has an [`AGENTS.md`](./AGENTS.md) and a [`CLAUDE.md`](./CLAUDE.md). Claude Code reads both automatically. Useful prompts and what-not-to-do tips live in `CLAUDE.md`.

### Submitting a change

1. Branch from `main`.
2. Make your change.
3. Run `pnpm typecheck && pnpm lint && pnpm validate && pnpm test && pnpm build` locally. All must pass.
4. If you changed a published package, add a changeset (below).
5. Open a PR. CI will re-run everything.
6. A maintainer reviews.

### When to add a changeset

Two packages are published to npm: `@free-api-list/mcp-server` and `@free-api-list/catalog`. Releases are cut with [Changesets](https://changesets.dev), and each changeset becomes a line in the package's `CHANGELOG.md`.

- **Add one** if your PR changes code in `packages/mcp-server/src` or `packages/catalog/src`. Run `pnpm changeset`, pick the package(s) and the bump (`patch` for fixes, `minor` for new tools or features, `major` for breaking changes; while we're on `0.x`, use `minor` for breaking changes too), write one line from the user's point of view, and commit the generated file in `.changeset/`.
- **Skip it** for catalog-only PRs (`packages/catalog/apis/*.json`), the web app, the CORS proxy, docs, and CI.

Not sure? Leave it out, and the maintainer will add one before merging. See [`.changeset/README.md`](./.changeset/README.md) for details.

---

## Issues, labels and pull requests

- **Open an issue** with one of the forms: [Suggest an API](https://github.com/Curtis-Thomas/free-api-list-with-react/issues/new/choose), bug report, or feature request. Blank issues are disabled; for questions use [Discussions](https://github.com/Curtis-Thomas/free-api-list-with-react/discussions) (see [`SUPPORT.md`](./SUPPORT.md)).
- **Labels** are defined in [`.github/labels.yml`](./.github/labels.yml). `type:*` says what a change is, `status:*` says where it is in triage, and `good first issue` / `help wanted` mark places to start. PRs get `type:catalog`, `type:docs`, `dependencies` and `type:chore` automatically from the files they change.
- **The PR template** is a short checklist. Catalog-only PRs do not need a changeset or any release tooling.
- Issues and PRs with no activity for 60 days are marked stale and closed 14 days later. Anything labelled `security`, `status:ready-to-merge` or `good first issue` is exempt, and you can reopen at any time.

## How your PR is reviewed

Maintenance here is a solo effort, so the maintainer uses AI assistance, and you should know how.

1. **CI runs first.** Schema validation, typecheck, lint, tests and build must be green.
2. **An AI-assisted first pass.** An `oss-moderator` agent (Claude Code) reads your PR against [`AGENTS.md`](./AGENTS.md) and [`GOVERNANCE.md`](./GOVERNANCE.md), checks scope, duplicates and maintainer-only files, and **drafts** a review with a suggested verdict.
3. **A human decides.** The maintainer reads the draft, edits it, and posts it. Nothing is merged, closed, labelled or commented on GitHub without a human approving that specific action.
4. **You get a reason.** If changes are needed or a PR is closed, the comment says what and why. First-time contributors get extra patience.

If a comment looks wrong, say so; the maintainer, not the agent, has the final word. Using AI tools to write your own PR is fine, but please read and test what you submit.

---

## Code of Conduct

By participating, you agree to abide by the [Code of Conduct](./CODE_OF_CONDUCT.md). Be kind, especially to first-time contributors.

## License

By contributing, you agree your contributions are licensed under the project's [MIT License](./LICENSE).
