# Deploy the CORS proxy Worker

This guide is for the maintainer. It publishes `packages/cors-proxy` to Cloudflare Workers (free tier) and connects the website to it. How the proxy decides what to forward is in [Security model](../explanation/security-model.md#the-cors-proxy).

## Before you start

- A Cloudflare account.
- A clone with dependencies installed (`pnpm install` at the repo root).

## Deploy

1. Log in to Cloudflare (once per machine; it opens a browser):

   ```bash
   cd packages/cors-proxy
   pnpm wrangler login
   ```

2. Deploy:

   ```bash
   pnpm deploy
   ```

   The `predeploy` script regenerates `src/allowlist.generated.json` from the catalog's `baseUrl` hosts and prints `cors-proxy: wrote <n> hosts to src/allowlist.generated.json`, then `wrangler deploy` publishes the Worker named `free-api-list-cors-proxy`. Wrangler prints its URL, `https://free-api-list-cors-proxy.<account>.workers.dev`.

3. Check it from an allowed origin:

   ```bash
   curl -s -H "Origin: http://localhost:5173" "https://free-api-list-cors-proxy.<account>.workers.dev/?url=https://dogapi.dog/api/v2/facts"
   ```

   You get the Dog API's JSON. Without the `Origin` header you get `403 Origin not allowed`; with a host that isn't in the catalog you get `403 Host "<host>" is not in the catalog allowlist`.

## Connect the website

1. In the GitHub repo, open **Settings → Secrets and variables → Actions → Variables** and create a repository variable `VITE_CORS_PROXY_URL` with the Worker URL. It's a variable rather than a secret because the URL ships in the public bundle.
2. Re-run the **Deploy to GitHub Pages** workflow from the **Actions** tab (it supports `workflow_dispatch`), or push to `main`.
3. On the live site, open an API's page and turn on **Route through CORS proxy** in the tester.

## When to redeploy

Run `pnpm deploy` again from `packages/cors-proxy` whenever:

- APIs with new hosts have been merged into the catalog (the host allowlist is built at deploy time);
- you change `ALLOWED_ORIGINS` in `src/origins.ts`, for example to add a custom domain.

## Run it locally

```bash
cd packages/cors-proxy
pnpm dev
```

`predev` regenerates the allowlist, then `wrangler dev` serves the Worker locally (it prints the local URL). Requests from `http://localhost:5173` and `http://localhost:4173` are allowed.

The broader deploy picture (Pages setup, custom domain) is in [DEPLOY.md](../../DEPLOY.md#cloudflare-worker-cors-proxy).
