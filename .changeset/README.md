# Changesets

This folder is managed by [Changesets](https://changesets.dev). A changeset is a small Markdown file that says which published packages a PR changes, how big the change is (patch, minor or major), and one line for the changelog.

Published packages: `@free-api-list/mcp-server` and `@free-api-list/catalog`. The web app and the CORS proxy are private and never need one.

## Do I need a changeset?

| Your PR changes | Changeset? |
| --- | --- |
| Only catalog entries (`packages/catalog/apis/*.json`, `packages/catalog/categories.json`) | **No.** The maintainer batches catalog updates into a periodic `@free-api-list/catalog` + `@free-api-list/mcp-server` patch release. |
| Only the web app, the CORS proxy, docs, CI or tooling | No. |
| MCP server code (`packages/mcp-server/src`) or catalog code (`packages/catalog/src`) | **Yes.** |

If you're unsure, leave it out. A maintainer can add one before merging.

## Adding one

```bash
pnpm changeset
```

Pick the package(s), pick the bump, write one line describing the change from a user's point of view, and commit the generated `.changeset/*.md` file with your PR.

## How releases happen

On every push to `main`, `.github/workflows/release.yml` collects the pending changesets into a "Version Packages" PR that bumps versions and updates each package's `CHANGELOG.md`. Merging that PR publishes to npm. Details are in [`DEPLOY.md`](../DEPLOY.md#npm-mcp-server).
