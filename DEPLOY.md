# Deploy

How a maintainer publishes the project, including the one-time setup for each piece. Most contributors won't need this.

For the routine tasks, use the how-to guides: [Cut a release](./docs/how-to/cut-a-release.md), [Deploy the CORS proxy Worker](./docs/how-to/deploy-the-cors-worker.md), [Run the catalog health check](./docs/how-to/run-the-health-check.md). The reasoning behind the proxy allowlists and trusted publishing is in [Security model](./docs/explanation/security-model.md).

| Piece | Where it runs | Deployed by |
| --- | --- | --- |
| Web app (`packages/web`) | GitHub Pages | `.github/workflows/deploy-pages.yml` on push to `main` |
| CORS proxy (`packages/cors-proxy`) | Cloudflare Worker | Manually with `wrangler deploy` |
| MCP server (`packages/mcp-server`) and catalog (`packages/catalog`) | npm | `.github/workflows/release.yml` (Changesets) when a Version Packages PR is merged. See [npm (MCP server)](#npm-mcp-server) |

## GitHub Pages: web app

The site is served at <https://curtis-thomas.github.io/free-api-list-with-react/>.

### One-time setup

1. In the repo, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
2. (After the Worker below is deployed) go to **Settings → Secrets and variables → Actions → Variables** and add a repository **variable** named `VITE_CORS_PROXY_URL` with the Worker URL, for example `https://free-api-list-cors-proxy.<account>.workers.dev`. It is a variable, not a secret, because the URL ships in the public bundle.
3. Optionally set the repository homepage URL (the "About" box) to the live site.

The site builds fine without `VITE_CORS_PROXY_URL`; the proxy toggle in the request tester has no effect (requests go direct).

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

Two packages are published to npm under the `@free-api-list` scope:

| Package | What it is |
| --- | --- |
| `@free-api-list/mcp-server` | The stdio MCP server. Its `free-api-list-mcp` bin is what `npx -y @free-api-list/mcp-server` runs. |
| `@free-api-list/catalog` | The catalog JSON, the Zod schema and the loader, built to JS. The server depends on it at runtime and reads the JSON from inside the installed package. |

`@free-api-list/web` and `@free-api-list/cors-proxy` are private and never published.

In the workspace, the catalog's `exports` point at its TypeScript source so the web app, tests and `pnpm --filter @free-api-list/mcp-server start` work without a build step. `publishConfig` swaps them for the built `dist/` files when pnpm packs or publishes, and pnpm replaces `workspace:*` with the exact catalog version. Always publish with pnpm (or through Changesets, which uses pnpm here), never with a bare `npm publish` in a package folder.

### Release flow (Changesets)

1. PRs that change published code include a changeset (`pnpm changeset`). Catalog-only PRs don't; see [`.changeset/README.md`](./.changeset/README.md).
2. On every push to `main`, `.github/workflows/release.yml` runs `changesets/action`'s `select-mode` step:
   - **Pending changesets:** it opens or updates a **Version Packages** PR (branch `changeset-release/main`) that bumps versions and writes each package's `CHANGELOG.md`.
   - **Versions not yet on npm** (that is, a Version Packages PR has been merged): it builds, runs the pack smoke test, packs the tarballs, and publishes them with npm trusted publishing. It then pushes git tags and creates a GitHub release per package from the changelog.
   - **Neither:** it does nothing.
3. **Merging the Version Packages PR is the release decision.** Nothing is published before that.

Batching catalog updates: every so often (or when a batch of catalog PRs has landed), add a changeset by hand with a `patch` bump for `@free-api-list/catalog` and `@free-api-list/mcp-server`, for example "Catalog update: adds N APIs". The server pins the exact catalog version, so the catalog release always comes with a server release.

Notes:

- Only the `publish` job gets `id-token: write` (OIDC). Only `version` and `publish` get `contents: write`. Every checkout uses `persist-credentials: false`, because changesets/action v2 commits, tags and opens PRs through the GitHub API with the job token rather than `git push`.
- PRs opened with the default `GITHUB_TOKEN` don't trigger other workflows, so CI won't run on the Version Packages PR by itself. The diff is only versions and changelogs, and CI runs again on `main` after the merge. To get CI on it anyway, close and reopen the PR, or switch the `version` job to a GitHub App token (see the Changesets automation guide).
- The changelog uses `@changesets/changelog-github`, which needs a token to look up PR links and authors. The workflow passes `GITHUB_TOKEN`. To run `pnpm changeset version` locally, set `GITHUB_TOKEN` (for example, `GITHUB_TOKEN=$(gh auth token) pnpm changeset version`).
- Releases use trusted publishing, so there is no `NPM_TOKEN` secret. Provenance attestations are generated automatically, and `publishConfig.provenance: true` keeps it explicit.

### One-time setup (maintainer)

npm only lets you configure a trusted publisher for a package that already exists, so the first version of each package has to be published by hand. The repo's packages sit at `0.0.0` and the first real release (`0.1.0`, from the initial changeset) goes through CI, so you bootstrap with throwaway `0.0.0` placeholders. Every real version then ships from CI with provenance.

1. **Enable GitHub Actions to open PRs.** Go to **Settings → Actions → General → Workflow permissions** and tick **Allow GitHub Actions to create and approve pull requests**. The Version Packages PR needs this.
2. **Create the npm org.** On npmjs.com, create the free organization **`free-api-list`** (this gives you the `@free-api-list` scope). Enable 2FA on your npm account if it isn't already.
3. **Publish placeholders**, one per package, from an empty folder outside the repo (needs npm 11.5.1 or later; check with `npm -v`):

   ```bash
   npm login
   for name in catalog mcp-server; do
     mkdir "placeholder-$name" && cd "placeholder-$name"
     npm init -y --scope=@free-api-list >/dev/null
     npm pkg set name="@free-api-list/$name" version=0.0.0 \
       description="Placeholder. The first real release is published from CI."
     npm publish --access public
     cd ..
   done
   ```

   Don't publish the real packages from your machine. `publishConfig.provenance` is `true` and provenance can only be generated in CI, so a local `pnpm publish` fails.
4. **Configure the trusted publisher** for **both** packages. On npmjs.com, open each package, then **Settings → Trusted publishing → GitHub Actions**:

   | Field | Value |
   | --- | --- |
   | Organization or user | `Curtis-Thomas` |
   | Repository | `free-api-list-with-react` |
   | Workflow filename | `release.yml` |
   | Environment name | `npm` |
   | Allowed actions | `npm publish` (tick it; newer configs only allow `npm stage publish` by default) |

   Or use the CLI (npm 11.15.0 or later):

   ```bash
   npm trust github @free-api-list/catalog    --repo Curtis-Thomas/free-api-list-with-react --file release.yml --env npm --allow-publish
   npm trust github @free-api-list/mcp-server --repo Curtis-Thomas/free-api-list-with-react --file release.yml --env npm --allow-publish
   ```

   All fields are case-sensitive and must match `repository.url` in each `package.json`. npm doesn't check the config when you save it; mistakes show up as a failed publish. A new config expires if it doesn't complete a successful publish within 2 days, so do step 5 soon after this one.
5. **Release 0.1.0.** Merge the sprint PR. The release workflow opens the Version Packages PR (`0.0.0 → 0.1.0`). Review it and merge it. The `publish` job publishes both packages, and you can confirm the provenance badge on npmjs.com.
6. **Lock it down.** For each package, go to **Settings → Publishing access** and choose **Require two-factor authentication and disallow tokens**. Trusted publishing keeps working. Then deprecate the placeholders: `npm deprecate @free-api-list/catalog@0.0.0 "placeholder"` and the same for `@free-api-list/mcp-server@0.0.0`.
7. **Optional:** under **Settings → Environments → npm**, add yourself as a required reviewer for a second approval click before each publish. Or switch to npm staged publishing: set `"stagedPublishing": true` in `.changeset/config.json` and allow only `npm stage publish` on the trusted publisher. CI then stages each release and you approve it with 2FA on npmjs.com.

### Checking a release locally

```bash
pnpm --filter @free-api-list/mcp-server smoke   # build, pnpm pack, npm install the tarballs in a temp dir, run the bin over stdio
pnpm --filter @free-api-list/catalog publish --dry-run --no-git-checks
pnpm --filter @free-api-list/mcp-server publish --dry-run --no-git-checks
```

CI runs the smoke test on the Node 26 leg, and the release workflow runs it again before packing.

## CI

`.github/workflows/ci.yml` runs `pnpm validate`, `typecheck`, `lint`, `test`, `build` on Node 24 and 26 for every push to `main` and every PR. The schema check is first so beginner PRs fail fast with a clear field-level error. On the Node 26 leg it also runs the MCP server pack smoke test and uploads the web build as the `web-dist` artifact. A separate `e2e` job runs `pnpm test:e2e` (Playwright, Chromium) and uploads the report and traces on failure.

CI does not deploy or publish. `deploy-pages.yml` deploys the site and `release.yml` publishes to npm, both on push to `main`.
