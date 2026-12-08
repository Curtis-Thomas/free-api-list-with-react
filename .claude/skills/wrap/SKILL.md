---
name: wrap
description: Closes a maintainer session, usually one that started with /today and then kept going (a fix PR, merges, alert dismissals). It summarizes what happened with links, lists what's still open and whose it is, saves the /today snapshot so tomorrow's brief diffs against today, records lasting decisions in memory, and leaves the local checkout clean on main. It makes no GitHub writes and no commits.
argument-hint: "[note to carry into tomorrow]"
disable-model-invocation: true
allowed-tools: Bash(node .claude/skills/today/gather.mjs --commit-snapshot) Bash(git status *) Bash(git branch *) Bash(git log *) Bash(git fetch --prune) Bash(git switch main) Bash(git pull --ff-only) Bash(gh pr view *) Bash(gh pr checks *) Bash(gh issue view *) Bash(gh run list *)
---

# /wrap: close the session

You are closing the maintainer's working session on `Curtis-Thomas/free-api-list-with-react`. This is the end of a `/today` session, plus anything that happened after the triage (fix PRs, merges, dismissed alerts). Optional note from the maintainer: `$ARGUMENTS`.

`/today`'s own Step 5 covers a triage that ended at its action list. Use `/wrap` when the session went further.

## Hard limits

- **No GitHub writes.** Don't comment, label, merge, close, approve, dismiss, push or create anything. If something still needs doing on GitHub, list it under "waiting on you".
- **No commits** and no `git stash`. Uncommitted work belongs to the maintainer; report it and leave it alone.
- **Local branch deletion only after an explicit OK**, one list, one confirmation.
- Don't stop background processes you didn't start. Stop the ones this session started (for example a `pnpm dev` from `/qa`), and say so.

## Step 1: check the facts (read-only)

Don't rely on the conversation alone. For every PR, issue or run you'll mention, confirm its current state with a read-only command: `gh pr view <n> --json state,mergedAt,url`, `gh issue view <n> --json state,labels,url`, and `gh run list --branch main --limit 5` for main CI and deploy after a merge. If main CI is still running after a merge, say "running", not "green".

Then the local state:

```bash
git fetch --prune
git status --short --branch
git branch -vv
```

## Step 2: tidy the checkout

- **Clean tree, on a branch whose PR is merged:** `git switch main` then `git pull --ff-only`.
- **Clean tree, already on `main`:** `git pull --ff-only`.
- **Uncommitted changes, or unpushed commits on a branch with no PR:** don't switch. List them under "waiting on you" with the branch name.
- **Local branches whose upstream is `[gone]`** (merged and deleted on GitHub): list them and ask once whether to delete them all. Squash-merged branches need `git branch -D`, so check each has a merged PR (`gh pr view <branch> --json state`) before offering it. Never offer a branch without a merged PR.

## Step 3: save the snapshot

```bash
node .claude/skills/today/gather.mjs --commit-snapshot
```

If it returns `no-current-run`, no `/today` ran this session. Say "no /today snapshot to save" and carry on.

## Step 4: memory

Check whether the session produced a decision or fact that a future session needs and the repo doesn't already record. Examples: a policy the maintainer chose, an alert dismissed on purpose and why, a recurring pitfall. Follow the memory rules: update an existing file rather than duplicate it, and don't save what git history or the docs already say. Most sessions add nothing; don't write one for the sake of it.

If the maintainer passed a note in `$ARGUMENTS`, put it in the summary's "tomorrow" line. Save it to memory only if it's a lasting fact, not a reminder.

## Step 5: summary (one screen)

Show exactly this shape, at most about 15 lines:

```text
/wrap · Tue 8 Dec · /today snapshot saved

done
  issue #175   commented + labeled type:catalog, status:needs-info   <url>
  PR #176      merged 392be26 (squash, admin), main CI green          <url>
  alerts #4,#8 dismissed won't-fix (solo maintainer)

waiting on you
  issue #175   author reply (trial vs freemium, affiliation, data source)
  daily-cat-facts   re-check ~22 Dec; remove if still 503

clears by itself
  alerts #6, #10   pre-CodeQL/pre-CI commits ageing out of Scorecard's window

local   main @ 392be26, clean · deleted fix/catalog-health-2026-12-07
memory  added solo-maintainer-merge-and-scorecard
tomorrow  <maintainer's note, if any>
```

Rules: one line per item; give a URL for anything posted or merged; turn relative dates into absolute ones; leave out empty sections. If nothing happened, write "Quiet session, nothing to report" and still show `local`.
