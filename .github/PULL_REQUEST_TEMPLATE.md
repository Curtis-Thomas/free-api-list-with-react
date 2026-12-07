## What does this PR do?

<!-- One or two sentences, and a link to the issue if there is one (e.g. fixes #123). -->

## Type of change

- [ ] Catalog entry (new or updated API)
- [ ] Code (web app, MCP server, tooling)
- [ ] Docs
- [ ] Dependencies / CI / chore

## Catalog PRs

- [ ] One API per PR, one file at `packages/catalog/apis/<id>.json`, and the filename matches `id`
- [ ] `pnpm validate` passes (or CI is green)
- [ ] The documentation URL is live and describes the API
- [ ] I checked `cors` (or left it `unknown`), and the API really is free, freemium or trial

## Code PRs

- [ ] `pnpm typecheck && pnpm lint && pnpm test && pnpm build` pass (and `pnpm test:e2e` if the web app changed)
- [ ] Tests added or updated for the change
- [ ] I did not touch maintainer-only files (schema, lockfile, workflows, `tsconfig.base.json`; see [AGENTS.md](../AGENTS.md))
- [ ] Changeset added if the change affects a published package (not needed for catalog-only PRs)
