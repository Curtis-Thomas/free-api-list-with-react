# Architecture

Free API List is a pnpm workspace with four packages. One of them holds the data; the other three present it in different ways. This page explains how they fit together and why the dependency arrows only point one way.

## The four packages

```text
                    ┌──────────────────────────┐
                    │     packages/catalog     │
                    │  apis/*.json             │
                    │  categories.json         │
                    │  src/schema.ts (Zod)     │
                    │  src/load.ts             │
                    └────────────┬─────────────┘
                                 │  ApiEntry, schemas, JSON
          ┌──────────────────────┼──────────────────────┐
          ▼                      ▼                      ▼
┌───────────────────┐  ┌───────────────────┐  ┌───────────────────┐
│   packages/web    │  │ packages/mcp-     │  │ packages/cors-    │
│ Vite + React 19   │  │ server            │  │ proxy             │
│ + MUI             │  │ MCP over stdio    │  │ Cloudflare Worker │
│ → GitHub Pages    │  │ → npm             │  │ → workers.dev     │
└───────────────────┘  └───────────────────┘  └───────────────────┘
```

- **`catalog`** is the data and its contract: one JSON file per API, the category list, a Zod schema, and a Node loader that validates everything. It is published to npm as `@free-api-list/catalog`.
- **`web`** is the website. It imports the JSON at build time with Vite's `import.meta.glob` and validates it with the same schema, so the published site is a static bundle with no backend. Each API page has a request tester that calls the API from the browser.
- **`mcp-server`** exposes the catalog to AI agents as four MCP tools. It calls `loadCatalog()` once at startup and answers from memory. It is published to npm as `@free-api-list/mcp-server`, and depends on the exact catalog version.
- **`cors-proxy`** is a small Cloudflare Worker for APIs that don't send CORS headers. At deploy time it reads the catalog to build its list of allowed hosts.

The web app and the proxy are private packages; only the catalog and the server are published.

## The one-way rule

`web`, `mcp-server` and `cors-proxy` import from `@free-api-list/catalog`. The catalog never imports from any of them, and has no dependency on React, MCP or Cloudflare; its only runtime dependency is `zod`.

The reason is that every consumer must agree on what an API entry *is*. If the website had its own idea of the fields, or the MCP server patched entries on the way out, a person browsing the site and an agent asking the server would get different answers about the same API. Keeping one package upstream of everything means:

- **One place to change.** Fixing a wrong `cors` value is a one-file PR, and the site, the server and the proxy's allowlist all pick it up.
- **One place to validate.** The schema in `catalog/src/schema.ts` is the only definition of a valid entry. CI runs it on every PR (`pnpm validate`), the web app runs it when it loads the JSON, and the server runs it at startup. A malformed entry can't reach a user through any path.
- **A low bar for contributors.** Most contributions are new API entries. Because the data is plain JSON in one folder, adding an API needs no TypeScript, no React and no build knowledge.
- **Consumers stay replaceable.** The catalog doesn't know who reads it, so a new consumer (a CLI, a hosted MCP endpoint) can be added without touching the data or the other consumers.

The cost is that some things feel indirect. A UI feature that needs a new piece of data has to start with a schema change in the catalog, which is maintainer-only, rather than an extra field read in the web app. That friction is deliberate: it makes people ask whether the data belongs in the shared contract.

## Why the schema is maintainer-only

Changing `schema.ts` changes the contract for every entry and every consumer at once, including people who installed the npm packages. A new required field means editing all existing entries; a renamed field is a breaking change for the published catalog. So schema changes go through an issue first and are made by the maintainer, while adding entries and categories stays open to anyone.

## Where things run

| Piece | Built by | Runs on |
| --- | --- | --- |
| Website | `deploy-pages.yml` on push to `main` | GitHub Pages, under `/free-api-list-with-react/` |
| MCP server | `release.yml` when a Version Packages PR is merged | The user's machine, through `npx` or a global install |
| CORS proxy | The maintainer, with `wrangler deploy` | Cloudflare Workers |

GitHub Pages has no server-side routing, so the build copies `index.html` to `404.html`, and React Router takes over on deep links. A remote MCP endpoint (`packages/mcp-server/src/worker.ts`) exists as a skeleton that returns 501; the stdio server is what people use.

## Related

- [Catalog schema](../reference/catalog-schema.md) for the exact contract.
- [Security model](./security-model.md) for why the proxy has two allowlists.
- [`AGENTS.md`](../../AGENTS.md) for the conventions that keep this structure intact.
