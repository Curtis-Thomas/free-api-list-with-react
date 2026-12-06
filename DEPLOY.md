# Deploy

How a maintainer publishes the project. Most contributors won't need this.

| Piece | Where it runs | Deployed by |
| --- | --- | --- |
| Web app (`packages/web`) | GitHub Pages | `.github/workflows/deploy-pages.yml` on push to `main` |
| CORS proxy (`packages/cors-proxy`) | Cloudflare Worker | Manually with `wrangler deploy` |
| MCP server (`packages/mcp-server`) | npm | See [npm (MCP server)](#npm-mcp-server) |

## GitHub Pages: web app

The site is served at <https://curtis-thomas.github.io/free-api-list-with-react/>.

### One-time setup

1. In the repo, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
2. (After the Worker below is deployed) go to **Settings → Secrets and variables → Actions → Variables** and add a repository **variable** named `VITE_CORS_PROXY_URL` with the Worker URL, for example `https://free-api-list-cors-proxy.<account>.workers.dev`. It is a variable, not a secret, because the URL ships in the public bundle.
3. Optionally set the repository homepage URL (the "About" box) to the live site.

The site builds fine without `VITE_CORS_PROXY_URL`; the proxy toggle in the CRUD tester just does nothing.

### How it works

- The workflow builds with `VITE_BASE_PATH=/free-api-list-with-react/`, uploads `packages/web/dist`, and deploys it with `actions/deploy-pages`. Only the deploy job has `pages: write` and `id-token: write`.
- Pages has no SPA fallback, so the Vite build copies `index.html` to `404.html`. Deep links like `/free-api-list-with-react/animals/dog-api` load the app and React Router takes over (its `basename` comes from Vite's `BASE_URL`).
- You can run the workflow by hand from the **Actions** tab (`workflow_dispatch`).
- GitHub Pages has no per-PR previews. Instead CI uploads the PR build as a `web-dist` workflow artifact (kept 7 days) that you can download and serve locally with any static server.

### Custom domain (optional)

`freeapilist.com` is mentioned in the project history but is not attached. To use a custom domain:

1. Add it under **Settings → Pages → Custom domain**, and create a `CNAME` DNS record pointing to `curtis-thomas.github.io`.
2. Add a `packages/web/public/CNAME` file containing the domain, so every deploy keeps it.
3. Build with `VITE_BASE_PATH=/` (change it in `deploy-pages.yml`), since the site now lives at the domain root.

## Cloudflare Worker: CORS proxy

Lives at `packages/cors-proxy/`. It forwards browser requests to catalog APIs that don't send CORS headers, and enforces two allowlists:

- **Target hosts**: only hosts from the catalog (generated into `src/allowlist.generated.json`).
- **Origins** (`src/origins.ts`): only `https://curtis-thomas.github.io`, `http://localhost:5173` (vite dev) and `http://localhost:4173` (vite preview). Requests from any other origin, or with no `Origin` header, get a 403. To allow another site (for example a custom domain), add it to `ALLOWED_ORIGINS` and redeploy.

### Deploy

```bash
pnpm install
cd packages/cors-proxy
pnpm wrangler login        # one-time, opens a browser
pnpm deploy                # regenerates the host allowlist, then wrangler deploy
```

That publishes to `free-api-list-cors-proxy.<account>.workers.dev`. Set that URL as the `VITE_CORS_PROXY_URL` repository variable (above), then re-run the Pages workflow. Redeploy the Worker whenever the origin list or the catalog's host list changes.

## Cloudflare Worker: MCP HTTP endpoint

Skeleton lives at `packages/mcp-server/src/worker.ts`. It is **not** yet wired up to the MCP SDK's HTTP transport; that is a follow-up. The stdio entry (`packages/mcp-server/src/index.ts`) is what users run today via `npx @free-api-list/mcp-server`.

## npm (MCP server)

See Phase 5 / Changesets: coming soon.

## CI

`.github/workflows/ci.yml` runs `pnpm validate`, `typecheck`, `lint`, `test`, `build` on every push and PR. The schema check is first so beginner PRs fail fast with a clear field-level error. On the Node 26 leg it also uploads the web build as the `web-dist` artifact.

CI does not deploy. `deploy-pages.yml` does that on push to `main`.
