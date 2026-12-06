# Labels

Source: [`.github/labels.yml`](../../.github/labels.yml). The `labels` workflow syncs this file to GitHub on every push to `main` that changes it. Agents may suggest only these labels.

| Label | Colour | Description | Applied by |
| --- | --- | --- | --- |
| `type:catalog` | `#0e8a16` | New or updated API catalog entry | Labeler (`packages/catalog/apis/**`); "Suggest an API" issue form |
| `type:bug` | `#d73a4a` | Something is broken | Bug report issue form |
| `type:feature` | `#a2eeef` | New feature or improvement | Feature request issue form |
| `type:docs` | `#0075ca` | Documentation changes | Labeler (`**/*.md`, `docs/**`) |
| `type:chore` | `#cfd3d7` | Maintenance, tooling, CI | Labeler (`.github/**`) |
| `status:needs-triage` | `#fbca04` | Waiting for the maintainer to look at it | All three issue forms |
| `status:needs-info` | `#d876e3` | Waiting for more information from the author | Maintainer |
| `status:ready-to-merge` | `#5319e7` | Reviewed and approved; waiting to be merged | Maintainer |
| `good first issue` | `#7057ff` | Good for newcomers | Maintainer |
| `help wanted` | `#008672` | Extra attention is welcome | Maintainer |
| `hacktoberfest-accepted` | `#ff7518` | Accepted for Hacktoberfest | Maintainer |
| `dependencies` | `#0366d6` | Dependency updates | Labeler (`pnpm-lock.yaml`, `package.json`, `packages/*/package.json`); Dependabot |
| `security` | `#b60205` | Security-related | Maintainer |
| `catalog-health` | `#e99695` | Automated catalog health report (dead links, CORS drift) | `catalog-health` workflow, on its tracking issue |

"Labeler" is the `Label PRs` workflow ([`.github/labeler.yml`](../../.github/labeler.yml)), which runs on pull requests only.

## Stale exemptions

The `stale` workflow marks issues and PRs stale after 60 days without activity and closes them 14 days later. Items labelled `security`, `status:ready-to-merge` or `good first issue` are exempt.
