# Security Policy

## Reporting a vulnerability

Please report vulnerabilities privately using **GitHub private vulnerability reporting**:

<https://github.com/Curtis-Thomas/free-api-list-with-react/security/advisories/new>

Do not open a public issue or pull request for a suspected vulnerability. Include what you found, the affected component, steps to reproduce (or a proof of concept), and the impact you expect.

## Response expectations

This project is maintained by a single volunteer, so these are best-effort targets, not guarantees:

- Acknowledgement within about 7 days.
- An initial assessment within about 14 days.
- A fix or mitigation for confirmed issues as soon as practical, usually within 90 days. Reporters are credited in the advisory unless they prefer otherwise.

## Supported versions

| Component | Supported |
| --- | --- |
| Web app and CORS proxy Worker | Latest `main` |
| `@free-api-list/mcp-server` (npm) | Latest published release |

Older releases do not receive fixes. Please upgrade.

## Scope

In scope:

- The web app (`packages/web`).
- The MCP server (`packages/mcp-server`) and the catalog loader/schema it uses.
- The CORS proxy Cloudflare Worker (`packages/cors-proxy`).
- The CI and release pipeline (GitHub Actions workflows, dependency and publishing configuration).

Out of scope:

- Vulnerabilities in third-party APIs listed in the catalog. Report those to the API provider. A listing is not an endorsement of an API's security.
- Reports that only affect unsupported versions, or that need a compromised user device.
- Automated scanner output without a demonstrated impact.

## About the CORS proxy

The CORS proxy is a **hostname allowlist**: it only forwards requests to hosts of APIs in the catalog, and only accepts requests from the project's own site and local development origins. It is not an open proxy and it is not a security boundary for the APIs behind it. How the allowlists work is explained in [`docs/explanation/security-model.md`](./docs/explanation/security-model.md). Bypasses of the host allowlist (for example through redirects, DNS tricks, or alternate host encodings) are in scope and welcome as reports.
