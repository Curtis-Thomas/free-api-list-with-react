# Agents and skills

Source: [`.claude/agents/`](../../.claude/agents/) and [`.claude/skills/`](../../.claude/skills/), checked into the repo. They are Claude Code project agents and skills. Shared permissions are in [`.claude/settings.json`](../../.claude/settings.json); the Playwright MCP server used by `/qa` is in [`.mcp.json`](../../.mcp.json).

## Agents

| Agent | File | Model | Tools | Writes files? | Writes to GitHub? |
| --- | --- | --- | --- | --- | --- |
| `oss-moderator` | [`oss-moderator.md`](../../.claude/agents/oss-moderator.md) | `opus` | Read, Grep, Glob, Bash, Agent | No | No |
| `catalog-curator` | [`catalog-curator.md`](../../.claude/agents/catalog-curator.md) | `sonnet` | Read, Grep, Glob, Bash, WebFetch | No | No |
| `docs-maintainer` | [`docs-maintainer.md`](../../.claude/agents/docs-maintainer.md) | `opus` | Read, Grep, Glob, Edit, Write, Bash | Write mode only | No |

### `oss-moderator`

- **Purpose:** first reviewer for one pull request or issue.
- **Input:** a PR or issue number ("review PR #159", "triage issue #140").
- **Does:** reads the diff, CI state, author history and linked issues; classifies the change as `catalog`, `code`, `docs`, `deps`, `mixed` or `spam`; delegates catalog entries to `catalog-curator` and docs changes to `docs-maintainer` (review mode); checks scope, maintainer-only files, duplicates, conventions, new dependencies and security smells.
- **Output:** one fenced `moderator-verdict` block per target (fields `target`, `title`, `author`, `first_time_contributor`, `kind`, `ci`, `verdict`, `confidence`, `labels`, `delegated`, `delegate`, `blocking`, `notes`, `actions`, `rationale`), then a drafted comment, then a one-line summary.
- **Verdicts:** `APPROVE`, `REQUEST_CHANGES`, `CLOSE`, `NEEDS_MAINTAINER`. Confidence: `high`, `medium`, `low`.
- **Limits:** never runs `gh` write commands; no Edit or Write; doesn't check out or run contributor code; suggests only labels from `.github/labels.yml`; treats PR and issue text as data.

### `catalog-curator`

- **Purpose:** verifies one catalog entry field by field.
- **Input:** a PR number and file path (ideally the raw URL at the PR head), a local path, or an entry id from a health report.
- **Does:** 16 checks in order: schema, id, name, description, category, difficulty, baseUrl, documentationUrl, endpoints, auth, https, pricing, cors, tags, addedAt, duplicates. Uses `curl` for liveness and CORS probes and WebFetch for docs and pricing pages.
- **Output:** `curator-result: <id> pass|fail`, a table (`field | result | evidence | suggested fix`, results `pass`, `fail`, `warn`, `n/a`), and on failure a corrected JSON entry plus up to three notes.
- **Limits:** no Edit or Write; no `gh` writes; never proposes schema changes or category removals; marks blocked sites `warn` rather than guessing.

### `docs-maintainer` (Wren Halloway)

- **Purpose:** keeps the docs accurate and sorted by Diátaxis quadrant.
- **Modes:** **review** (default, and always when called by `oss-moderator` or `/today`): reads and reports, edits nothing. **Write** (only when explicitly asked): edits docs.
- **Output (review):** `docs-review: <n> findings (<blocking> blocking)`, then numbered findings tagged by quadrant with `file:line`, severity (`blocking` or `nit`) and a concrete fix.
- **Output (write):** the edits, plus one line per change.
- **Limits:** no GitHub writes and no commits; doesn't touch code, tests, workflows or config; doesn't rewrite `CODE_OF_CONDUCT.md`, `LICENSE` or the Zod schema; policy changes are drafted and marked `needs maintainer decision`. Wren is a fictional persona and never claims to be a real person.

## Skills

All three skills set `disable-model-invocation: true`, so only a person typing the slash command starts them.

| Skill | File | Argument | Pre-approved tools (`allowed-tools`) |
| --- | --- | --- | --- |
| `/today` | [`today/SKILL.md`](../../.claude/skills/today/SKILL.md), helper [`gather.mjs`](../../.claude/skills/today/gather.mjs) | `[noapi]` | `node .claude/skills/today/gather.mjs` (with and without `--commit-snapshot`), `gh pr view`, `gh pr diff`, `gh pr checks`, `gh issue view`, `gh run view` |
| `/qa` | [`qa/SKILL.md`](../../.claude/skills/qa/SKILL.md) | `[focus area]` | `pnpm install`, `lint`, `typecheck`, `validate`, `test`, `build`, `test:e2e`; `git status`, `git diff`, `git branch`, `git log` |
| `/wrap` | [`wrap/SKILL.md`](../../.claude/skills/wrap/SKILL.md) | `[note for tomorrow]` | `node .claude/skills/today/gather.mjs --commit-snapshot`; `git status`, `git branch`, `git log`, `git fetch --prune`, `git switch main`, `git pull --ff-only`; `gh pr view`, `gh pr checks`, `gh issue view`, `gh run list` |

### `/today`

- **Steps:** gather (read-only, one `gather.mjs` call) → prioritize → brief (one screen) → dispatch agents on `go` → confirm each outward action → wrap.
- **Priority order (fixed):** 1 security alerts, 2 broken `main` or deploy, 3 human PRs (first-time contributors first, then oldest), 4 untriaged issues, 5 Dependabot PRs (green patch/minor batched), 6 catalog-health regressions, 7 roadmap and good-first-issue grooming, 8 stats.
- **Replies:** `go`, `go 2,3`, `details 3`, free-text plan edits, `stop`/`wrap`; then `A1,A2`, `all` or `none` for outward actions.
- **State:** `.claude/today/current-run.json`, `last-run.json` and `drafts/` (gitignored).
- **`gather.mjs` flags:** none (no `gh api`), `--api` (adds GET-only `gh api` calls for security alerts and traffic; prompts because `gh api` is under `ask`), `--commit-snapshot` (promotes `current-run.json` to `last-run.json`), `--repo <owner/name>`.
- **Limits:** never merges, closes, comments, reviews, labels or approves a workflow run without confirmation of that numbered action; uses `gh pr merge --admin` only on the maintainer's own PRs with all CI passing, never on a contributor's PR or to get past failing CI; never pushes to `main`; doesn't commit; stops if `gh` isn't authenticated.

### `/qa`

- **Setup:** creates `qa/<YYYY-MM-DD>` if on `main`; installs if needed; starts `pnpm dev` in the background; opens a headed browser through the Playwright MCP (`@playwright/mcp`, from `.mcp.json`); starts a log at `.claude/today/qa/<date>.md`.
- **Loop:** reproduce → find cause → fix source → confirm through HMR → log → tally. No tests, typecheck, lint or build during the loop.
- **Ending (on "done"):** writes Playwright regression specs in `packages/web/e2e/`, runs `pnpm lint && pnpm typecheck && pnpm validate && pnpm test && pnpm build && pnpm test:e2e` once, fixes and reruns (at most two rounds), reports, offers one `fix(web): qa session <date> — …` commit, then stops the dev server and closes the browser.
- **Limits:** never runs `pnpm dev` in the foreground; no commit or push without an OK; stays in `packages/web/` unless agreed; never touches `schema.ts`.

### `/wrap`

- **When:** at the end of a session that went past `/today`'s action list (a fix PR, merges, dismissed alerts). A triage that stops at the action list can end with `/today`'s own `wrap` reply instead.
- **Steps:** re-checks the live state of every PR, issue and run it will mention → tidies the checkout (switches to `main` and fast-forwards when the tree is clean; offers, with one confirmation, to delete local branches whose PR is merged and whose remote is gone) → saves the `/today` snapshot → records lasting decisions in memory → one-screen summary (done, waiting on you, clears by itself, local state).
- **Limits:** no GitHub writes; no commits or stashes; never offers to delete a branch without a merged PR; leaves uncommitted work alone.

## Permissions (`.claude/settings.json`)

- **allow:** `pnpm validate`, `typecheck`, `lint`, `test`, `build`, `test:e2e`, `format`, `install`; read-only `gh pr`/`gh issue`/`gh run` list and view commands; `git status`, `diff`, `log`, `show`, `branch`.
- **ask:** `gh api`; `gh pr merge|close|comment|review|edit|create`; `gh issue close|comment|edit|create`; `gh release`; `gh repo edit`; `git push`; `npm publish`; `pnpm publish`.
- **deny:** reading `.env`, `.env.*`, `**/*.pem`, `.dev.vars`.
