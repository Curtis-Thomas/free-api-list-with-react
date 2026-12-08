# Contributing

Thank you for considering a contribution. There are two tracks, depending on what you want to do.

If this is your first contribution, **Track A** is the one for you. You don't need to know TypeScript or how the build works: you edit one JSON file.

---

## Track A — Add an API (no coding required)

Goal: catalog a new free API so it appears on the website and is available to AI agents through the MCP server.

- **New here?** Follow the tutorial, [Your first catalog contribution](./docs/tutorials/first-catalog-contribution.md). It walks through one API from fork to merged PR.
- **Done it before?** Use [Add an API to the catalog](./docs/how-to/add-an-api.md), which also covers keyed APIs, checking CORS, pricing and new categories.

In short:

1. Fork the repo.
2. Add one file, `packages/catalog/apis/<id>.json`, where `<id>` matches the `id` field inside. Copy the template from [`AGENTS.md`](./AGENTS.md#adding-an-api-the-json-file-workflow); every field is described in the [catalog schema reference](./docs/reference/catalog-schema.md), and valid categories are in the [categories reference](./docs/reference/categories.md).
3. Run `pnpm validate`, or let CI run it. A failure names the file and the field; fix that and push again.
4. Open a pull request. One API per PR.

You don't need a changeset or any release step for catalog-only PRs. The maintainer bundles catalog additions into the next npm release of the MCP server.

---

## Track B — Work on the codebase

Goal: add a feature to the web app, add an MCP tool, fix a bug, and so on.

### Prerequisites

- [Node.js](https://nodejs.org) 24 or later (`.nvmrc` pins 26, which CI also tests).
- [pnpm](https://pnpm.io/installation) 11 or later. The exact version is pinned in `packageManager`, and pnpm 11+ switches to it automatically.

### Setup

```bash
git clone https://github.com/Curtis-Thomas/free-api-list-with-react.git
cd free-api-list-with-react
pnpm install
pnpm dev      # opens the web app at http://localhost:5173
```

### Before you change code

- [`AGENTS.md`](./AGENTS.md) is the conventions document: package boundaries, coding style, maintainer-only files and what CI checks. Read it before making non-trivial changes.
- [Architecture](./docs/explanation/architecture.md) explains the package layout and the one-way catalog rule.
- Every script is listed in the [scripts reference](./docs/reference/scripts.md).
- Adding an MCP tool? Follow [Add an MCP tool](./docs/how-to/add-an-mcp-tool.md).

The end-to-end tests use Playwright and need Chromium once:

```bash
pnpm --filter @free-api-list/web exec playwright install chromium
pnpm test:e2e
```

They test the production build and block all external network, so stub API calls with `page.route`. Prefer role and label locators (`getByRole`, `getByLabel`); if an element has no accessible name, add an `aria-label` rather than reaching for a CSS selector.

### Submitting a change

1. Branch from `main`.
2. Make your change, with tests.
3. Run `pnpm lint && pnpm validate && pnpm typecheck && pnpm test && pnpm build` locally, plus `pnpm test:e2e` if you touched the web app. All must pass.
4. If you changed a published package, add a changeset (below).
5. Open a PR. CI runs everything again.

### When to add a changeset

Two packages are published to npm: `@free-api-list/mcp-server` and `@free-api-list/catalog`. Releases use [Changesets](https://changesets.dev).

- **Add one** if your PR changes `packages/mcp-server/src` or `packages/catalog/src`. Run `pnpm changeset`, pick the package(s) and the bump (`patch` for fixes, `minor` for new tools or features; while we're on `0.x`, breaking changes are `minor` too), write one line from the user's point of view, and commit the generated file in `.changeset/`.
- **Skip it** for catalog-only PRs, the web app, the CORS proxy, docs and CI.

Not sure? Leave it out, and the maintainer will add one before merging. Details are in [`.changeset/README.md`](./.changeset/README.md).

### Using Claude Code or another AI agent

[`AGENTS.md`](./AGENTS.md) is written for any coding agent; [`CLAUDE.md`](./CLAUDE.md) adds Claude Code notes and example prompts. Using AI tools is fine, but you're responsible for what you submit: read and test it.

---

## Issues, labels and pull requests

- **Open an issue** with one of the forms: [Suggest an API](https://github.com/Curtis-Thomas/free-api-list-with-react/issues/new/choose), bug report, or feature request. Blank issues are disabled; for questions use [Discussions](https://github.com/Curtis-Thomas/free-api-list-with-react/discussions) (see [`SUPPORT.md`](./SUPPORT.md)).
- **Labels** are listed in the [labels reference](./docs/reference/labels.md). `type:*` says what a change is, `status:*` says where it is in triage, and `good first issue` / `help wanted` mark places to start. PRs get `type:catalog`, `type:docs`, `type:chore` and `dependencies` automatically from the files they change.
- **The PR template** is a short checklist. Catalog-only PRs don't need a changeset or any release tooling.
- Issues and PRs with no activity for 60 days are marked stale and closed 14 days later. Anything labelled `security`, `status:ready-to-merge` or `good first issue` is exempt, and you can reopen at any time.

## How your PR is reviewed

Maintenance here is a solo effort, so the maintainer uses AI assistance, and you should know how.

1. **CI runs first.** Schema validation, typecheck, lint, tests, build and the end-to-end tests must be green.
2. **An AI-assisted first pass.** An `oss-moderator` agent (Claude Code) reads your PR against [`AGENTS.md`](./AGENTS.md) and [`GOVERNANCE.md`](./GOVERNANCE.md), checks scope, duplicates and maintainer-only files, has catalog entries verified by a `catalog-curator` agent (docs URL, pricing, CORS), and **drafts** a review with a suggested verdict.
3. **A human decides.** The maintainer reads the draft, edits it, and posts it. Nothing is merged, closed, labelled or commented on GitHub without a human approving that specific action.
4. **You get a reason.** If changes are needed or a PR is closed, the comment says what and why. First-time contributors get extra patience.

If a comment looks wrong, say so; the maintainer, not the agent, has the final word. The agents' instructions are public in [`.claude/agents/`](./.claude/agents/), and [AI-assisted maintenance](./docs/explanation/ai-assisted-maintenance.md) explains the approach.

## For maintainers

Day-to-day upkeep runs through Claude Code skills and agents checked into [`.claude/`](./.claude/):

- **`/today`**: the daily triage. It briefs first and acts only after you confirm. See [Triage the repo with `/today`](./docs/how-to/triage-with-today.md).
- **`/qa`**: a live QA session on the running web app. See [Run a live QA session with `/qa`](./docs/how-to/run-a-qa-session.md).
- **`/wrap`**: closes a session that went past `/today`'s action list. It summarizes what was done, tidies the checkout and saves the triage snapshot. See [Agents and skills](./docs/reference/agents-and-skills.md#wrap).
- **Agents** `oss-moderator`, `catalog-curator` and `docs-maintainer`: what each does, its tools and its limits are in [Agents and skills](./docs/reference/agents-and-skills.md).

Releases, the CORS proxy and the health check have their own guides: [Cut a release](./docs/how-to/cut-a-release.md), [Deploy the CORS proxy Worker](./docs/how-to/deploy-the-cors-worker.md), [Run the catalog health check](./docs/how-to/run-the-health-check.md). One-time setup lives in [`DEPLOY.md`](./DEPLOY.md).

---

## Code of Conduct

By participating, you agree to abide by the [Code of Conduct](./CODE_OF_CONDUCT.md). Be kind, especially to first-time contributors.

## License

By contributing, you agree your contributions are licensed under the project's [MIT License](./LICENSE).
