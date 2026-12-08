# Triage the repo with `/today`

This guide is for the maintainer. `/today` gathers the repo's state, shows a prioritized one-screen plan, runs the review agents on the items you pick, and posts to GitHub only the actions you confirm one by one. The full step list, priority order and reply syntax are in [Agents and skills](../reference/agents-and-skills.md#today).

## Before you start

- Claude Code, started from the repo root.
- The GitHub CLI, authenticated: `gh auth status` should show you logged in. If it isn't, `/today` says so and stops.
- Optional: to skip the daily permission prompt for security and traffic data, add `Bash(node .claude/skills/today/gather.mjs --api)` to the `allow` list in your own `.claude/settings.local.json` (gitignored).

## Steps

1. Start it:

   ```text
   /today
   ```

   To skip `gh api` calls entirely (no security alerts, no traffic), run `/today noapi`.

2. Approve or deny the one `gather.mjs --api` prompt. It only makes GET requests. If you deny it, the security and traffic lines show as unavailable and the rest still works.

3. Read the brief. It's one screen: a header with `main` health and security status, then numbered items with an owner (`you` or an agent) and an estimate of your time, then stats.

4. Reply with what to dispatch:

   | Reply | Effect |
   | --- | --- |
   | `go` | Run the agents on every agent-owned item. |
   | `go 2,3` | Run them on items 2 and 3 only. |
   | `details 3` | Expand item 3 without dispatching. |
   | `skip 1`, `4 → oss-moderator` | Edit the plan; Claude shows it again and waits. |
   | `wrap` | Skip to the summary. |

5. Read the results. Claude shows a table of verdicts (`APPROVE`, `REQUEST_CHANGES`, `CLOSE`, `NEEDS_MAINTAINER`), every drafted comment in full, and a numbered list of outward actions (`A1`, `A2`, …) with the exact `gh` command for each. Nothing has been sent yet.

6. Confirm actions:

   ```text
   A1,A3
   ```

   Or `all`, `none`, or edit a draft ("A4: soften the second point"). Each confirmed command also triggers Claude Code's own permission prompt, because `gh pr comment`, `gh pr merge` and the like are under `ask` in `.claude/settings.json`. Deny a prompt to skip that action.

7. Read the wrap-up: what was done (with links), what was deferred, and what's still yours. Claude then saves the snapshot, so tomorrow's brief shows changes since today.

   If you kept working after the action list (opened a fix PR, merged, dismissed alerts), finish with `/wrap` instead. It re-checks everything that happened, puts your checkout back on an up-to-date `main`, saves the snapshot and lists what's still yours.

## Tips

- Comments are posted under your name. Edit drafts until they sound like you.
- A `low` confidence or `NEEDS_MAINTAINER` verdict is a request for your judgement, not a recommendation to merge.
- Drafts stay in `.claude/today/drafts/` (gitignored) if you need to re-post one.
- To run one agent outside `/today`, ask for it by name: "use oss-moderator to review PR #160".
