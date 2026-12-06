# Security model

Free API List is a static website, an npm package and a small proxy. None of them store user data, so the main risks are abuse of the proxy and a compromised dependency or release. This page explains the choices made against those risks. To report a vulnerability, follow [`SECURITY.md`](../../SECURITY.md).

## The CORS proxy

Some APIs in the catalog don't send CORS headers, so a browser page on another origin can't read their responses. The website's request tester can route those calls through a Cloudflare Worker (`packages/cors-proxy`) that adds the headers.

A proxy that forwards anything for anyone is an open relay: other sites could use it to hide their traffic or to get around other services' CORS rules, at this project's expense. So the Worker checks two allowlists before forwarding a request:

1. **Origin allowlist** (`src/origins.ts`). The request's `Origin` header must be exactly `https://curtis-thomas.github.io` (the live site), `http://localhost:5173` (Vite dev) or `http://localhost:4173` (Vite preview). Anything else, including a request with no `Origin`, gets `403`.
2. **Host allowlist** (`src/allowlist.generated.json`). The target URL's host must be the host of some catalog entry's `baseUrl`. The list is generated from the catalog at deploy time, so it can't drift from the data, and it's never hand-edited.

The origin check stops other websites from using the proxy from their visitors' browsers. It doesn't stop a script that sets its own `Origin` header, which is why the host check matters: even a forged request can only reach APIs that are already public and listed. The proxy forwards only the method, the body and `Content-Type`. It never forwards cookies or `Authorization` headers, so it can't be used to act as a logged-in user.

The proxy is not a security boundary for the APIs behind it; they are public already. Bypasses of the host allowlist are in scope for security reports (see `SECURITY.md`).

## Supply chain

The project has few dependencies and a solo maintainer, so it leans on automation and published standards rather than manual vigilance:

- **Pinned actions.** Every third-party GitHub Action is pinned to a full commit SHA with a `# vX.Y.Z` comment, so a moved tag can't change what runs. Dependabot keeps the pins current.
- **Least-privilege workflows.** Every workflow declares top-level `permissions`, usually `contents: read`, and grants more only to the job that needs it. Checkouts use `persist-credentials: false`. The PR labeler uses `pull_request_target` but never checks out PR code.
- **Scanning.** CodeQL analyses the code, OpenSSF Scorecard grades the repo's practices (the badge on the README), and Dependency Review blocks PRs that add dependencies with known high-severity vulnerabilities.
- **Install scripts off by default.** `pnpm-workspace.yaml` uses `allowBuilds` to name the only packages allowed to run install scripts (`esbuild`, `workerd`); the rest don't run.
- **A frozen lockfile in CI.** Every workflow that installs dependencies uses `pnpm install --frozen-lockfile`, and the lockfile is maintainer-only in contributor PRs.

These follow OpenSSF Scorecard's checks, so the score is a running audit of whether the practices are still in place.

## Releases and trusted publishing

The npm packages are published only from GitHub Actions, using npm **trusted publishing**: npm accepts a publish only from this repository's `release.yml` workflow in the `npm` environment, proven with a short-lived OIDC token. There is no long-lived `NPM_TOKEN` secret that could leak, and the one-time setup finishes by setting each package to refuse token-based publishing entirely.

Each release carries a **provenance attestation** linking the tarball to the commit and workflow run that built it, so users can check that what they installed came from this repo. A release happens only when the maintainer merges a Version Packages PR, and the publish job runs a smoke test of the packed tarball first. The setup steps are in [`DEPLOY.md`](../../DEPLOY.md#npm-mcp-server), and the routine is in [Cut a release](../how-to/cut-a-release.md).

## What the MCP server can and can't do

The MCP server reads the catalog bundled in its own package and answers questions about it. It makes no network requests, reads no files outside its package, and takes no credentials. The worst a malicious catalog entry could do is put misleading text in front of an agent, which is why entries are reviewed and verified before merge.
