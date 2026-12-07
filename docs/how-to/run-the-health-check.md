# Run the catalog health check

This guide checks every catalog entry for dead links and CORS drift, locally or in CI, and turns the findings into fixes. The check never edits catalog files.

## Run it locally

From the repo root:

```bash
pnpm health
```

It takes 30 to 50 seconds, because it makes real network requests (6 at a time, 10-second timeout, one retry after a timeout, 5xx or 429). It prints one line per entry, `ok` or `FLAG` with the finding types, and ends with a summary:

```text
health: 37 checked, 28 healthy, 11 finding(s) -> …/packages/catalog/health
```

It exits 0 even when it finds problems; a non-zero exit means the script itself crashed.

To write the report somewhere other than `packages/catalog/health/` (gitignored), pass `--out` with an absolute path. A relative path resolves against `packages/catalog/`, because pnpm runs the script there.

```bash
pnpm health --out "$PWD/health-out"
```

## Read the report

Open `packages/catalog/health/health-report.md`. Each row is one finding:

| Finding | Meaning |
| --- | --- |
| `base-url-down` | `baseUrl` returned a 5xx, timed out or didn't resolve. A 4xx counts as alive, because API roots often answer 401, 403 or 404. |
| `documentation-down` | `documentationUrl` returned 404 or 410, a 5xx, timed out or didn't resolve. |
| `cors-mismatch` | The entry's `cors` value disagrees with what a request from `https://curtis-thomas.github.io` received. |

A collapsible section lists entries marked `cors: "unknown"` where the probe suggests a value. `health-report.json` has the same data in full, and `health-summary.json` is the compact form the workflow embeds in the tracking issue.

## Run it in CI

The **Catalog health** workflow runs every Monday at 06:17 UTC. To run it now, open **Actions → Catalog health → Run workflow** on GitHub. It:

1. runs `pnpm health` and uploads the report as the `catalog-health` artifact (kept 30 days);
2. opens an issue titled **Catalog health report** with the `catalog-health` label if there are findings, or updates the open one;
3. comments and closes that issue when a run finds nothing.

`/today` reads the open issue and lists regressions as a bucket for `catalog-curator`.

## Act on a finding

1. Confirm it. One run can hit a temporary outage, so check the URL yourself, or ask `catalog-curator` to verify the entry ("use catalog-curator to verify gutendex; the health report says base-url-down").
2. Fix the entry in a PR, following [Add an API: Fixing an existing entry](./add-an-api.md#fixing-an-existing-entry): a new docs URL, a corrected `cors` value, or removal if the API is gone for good (say so in the PR).
3. The next scheduled run closes the issue once every entry passes.
