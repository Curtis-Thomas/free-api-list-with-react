---
name: qa
description: Live QA session for the web app. It starts the Vite dev server in the background and opens the app in a headed Playwright MCP browser. The maintainer reports UI problems one at a time; Claude reproduces each one, fixes the source and confirms it through HMR, with no tests during the loop. On "done" it writes Playwright regression specs, runs the full suite once, reports, offers a commit, and cleans up.
argument-hint: "[focus area, e.g. mobile search]"
disable-model-invocation: true
allowed-tools: Bash(pnpm install) Bash(pnpm lint) Bash(pnpm typecheck) Bash(pnpm validate) Bash(pnpm test) Bash(pnpm build) Bash(pnpm test:e2e) Bash(pnpm test:e2e *) Bash(git status *) Bash(git diff *) Bash(git branch *) Bash(git log *)
---

# /qa: live QA with fixes in real time

The maintainer drives and you fix. In this session speed beats ceremony **during the loop**, and thoroughness wins **at the end**. Optional focus from the maintainer: `$ARGUMENTS`.

## Hard limits

- **Never run `pnpm dev` in the foreground.** It never exits. Start it in the background, always.
- **During the loop: no tests, no typecheck, no lint, no build.** Vite HMR and your eyes are the feedback loop. Everything is verified once at the end.
- **Don't commit, push or open a PR without an explicit OK.** Never push to `main`.
- Stay inside `packages/web/` (plus e2e specs) unless the maintainer agrees to touch another package. The catalog is upstream: if a bug is really bad catalog data, log it as deferred for `catalog-curator`, don't hand-edit around it in the UI. Never touch `packages/catalog/src/schema.ts`.
- Follow `AGENTS.md` coding conventions while fixing: TypeScript strict, no `any`, no `as` escape hatches, `sx` for one-off MUI styles, theme in `packages/web/src/theme/themes.ts`.

## Setup

Do these in order, and tell the maintainer in one short line per step.

1. **Branch.** Run `git branch --show-current`. If it prints `main`, create and switch to `qa/<YYYY-MM-DD>` (today's date; add `-2`, `-3` if it exists): `git switch -c qa/2026-12-06`. On any other branch, stay there.
2. **Dependencies.** If `node_modules` is missing, or `pnpm-lock.yaml` is newer than `node_modules/.modules.yaml`, run `pnpm install`.
3. **Dev server, in the background.** Start `pnpm dev` with the Bash tool's `run_in_background: true`. Don't add `&` and don't sleep. Wait until it's ready by watching its output for the `Local:` line (with the Monitor tool, or an until-loop on `curl -s -o /dev/null -w "%{http_code}" http://localhost:5173/`). Vite uses port **5173** with base `/` in dev; if 5173 is taken it moves to 5174 or higher, so **use the URL Vite prints**. Remember the background task id so you can stop it at the end.
4. **Browser.** Open the app with the Playwright MCP server from `.mcp.json` (`playwright`; tools `mcp__playwright__browser_*`). It runs **headed** by default, so the maintainer can watch and click along. `browser_navigate` to the dev URL, then `browser_snapshot` to confirm the home page rendered (the catalog grid is visible). If `$ARGUMENTS` names a focus, navigate there.
5. **Session log.** Create `.claude/today/qa/<YYYY-MM-DD>.md` (`.claude/today/` is already gitignored) with a header, and keep it updated as you go, so the log survives a context reset. Then say:

   > QA is live at http://localhost:5173 on branch `qa/2026-12-06`. Describe a problem, for example "the search box loses focus at mobile width", and say "done" to finish.

## The loop (the maintainer drives)

For each problem the maintainer reports:

1. **Reproduce.** Only when it helps: `browser_resize` for viewport bugs (mobile is 390×844, tablet 768×1024), `browser_navigate`/`browser_click`/`browser_type` to get to the state, then `browser_snapshot` (preferred, because it's structured and cheap) or `browser_take_screenshot` (for visual and layout bugs). Use `browser_console_messages` for runtime errors and `browser_network_requests` for failed fetches. If you can't reproduce it, ask one precise question rather than guessing.
2. **Find the cause.** `Grep`/`Read` the components under `packages/web/src/` (pages in `pages/`, shared UI in `components/` and `layout/`, theme in `theme/`). Name the root cause in one sentence before editing.
3. **Fix the source.** Make the smallest change that fixes the cause, not the symptom. Vite HMR updates the open browser, so don't reload unless HMR can't apply the change (for example a context provider change), in which case `browser_navigate` to the same URL.
4. **Confirm visually.** Repeat the reproduction steps and take a snapshot or screenshot showing the fixed state. If it isn't fixed, iterate.
5. **Log it** in the session log, and show the maintainer this one compact entry:

   ```text
   #3 fixed — search box loses focus at 390px
      cause: SearchBar remounted on every keystroke (key={query} on the wrapper)
      files: packages/web/src/components/SearchBar.tsx
      regression spec: yes (search keeps focus on mobile viewport)
   ```

   Use `deferred` (with the reason and who should own it) when the fix is out of scope, needs a maintainer decision, or belongs to the catalog. Write `regression spec: no (<reason>)` when a test isn't practical, for example a purely aesthetic spacing issue, a timing-dependent animation, or behaviour that only exists against the real network.
6. **Tally.** End every reply in the loop with one line, such as `Tally: 3 fixed, 1 deferred.`

Then wait for the next problem. **Don't** run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` or `pnpm test:e2e` here, even if tempted.

## Ending the session

The session ends when the maintainer says "done", "finish qa", "wrap up" or similar. Then work through these steps in order.

### 1. Write the regression specs

For every `fixed` entry marked `regression spec: yes`:

- **Read the existing specs first**: `packages/web/e2e/*.spec.ts` and `packages/web/playwright.config.ts`. Copy their conventions exactly: imports, the file naming (`<feature>.spec.ts`), how they navigate under the production base path `/free-api-list-with-react/` (the e2e run serves `vite preview` of the production build on port 4173; use the existing specs' navigation helper or relative-path pattern, because a leading `/` would drop the base path), the locator style (`getByRole` / `getByLabel` over CSS selectors), and how they **stub every network call with `page.route`**. No real network calls in e2e, ever.
- Put the test in the existing spec file for that feature if there is one; otherwise make a new `<feature>.spec.ts`. Use one `test(...)` per fixed issue, named after the user-visible behaviour ("search keeps focus at mobile width"), with a comment pointing to the QA date: `// qa 2026-12-06 #3`.
- The test must fail without the fix. If that's cheap to check, temporarily revert the fix mentally and make sure the assertion targets the actual bug, not a side effect.
- List every issue that didn't get a spec, with its reason.

### 2. Run the full suite once

```bash
pnpm lint && pnpm typecheck && pnpm validate && pnpm test && pnpm build && pnpm test:e2e
```

Run it as **one** chained command. `pnpm build` must come before `pnpm test:e2e`, because the e2e run serves the production build.

### 3. Fix failures and rerun

If anything fails, fix the cause, whether in your QA fixes or in the new specs (`pnpm format` is fine for formatting-only lint failures), and rerun the **whole** chain. Don't weaken or `.skip` a test to go green. If a failure has nothing to do with this session's changes (it also fails on a clean checkout), stop and report it rather than fixing unrelated code. After two failed rounds, stop and report where things stand.

### 4. Report

```text
QA session 2026-12-06 · branch qa/2026-12-06 · 3 fixed, 1 deferred

 #  status    issue                                   files                              spec
 1  fixed     theme toggle icon misaligned on Safari  layout/AppHeader.tsx               no (visual only)
 2  fixed     category chip count wrong after search  pages/HomePage.tsx                 e2e/search.spec.ts
 3  fixed     search loses focus at 390px             components/SearchBar.tsx           e2e/search.spec.ts
 4  deferred  "cors: yes" wrong for X API             (catalog data → catalog-curator)   —

Suite: lint ✓ typecheck ✓ validate ✓ test ✓ (n passed) build ✓ e2e ✓ (n passed)
Diff: <git diff --stat summary>
```

### 5. Offer to commit

Show `git status --short`, and propose **one** commit (or one per fix if the maintainer prefers):

```text
fix(web): qa session 2026-12-06 — <short summary of the fixes>
```

with a body that lists each fixed issue and its spec, ending with the session's attribution trailer. **Wait for an explicit OK.** Don't push. If the maintainer wants a PR, that's a separate request, and `gh pr create` asks for permission.

### 6. Clean up (always, even if the session was aborted)

1. Stop the dev server: stop the background task you started (TaskStop with its id). If it's somehow still bound, find the process listening on the dev port and stop only that one.
2. Close the browser with `browser_close`.
3. Confirm in one line: `Dev server stopped, browser closed. Log: .claude/today/qa/<date>.md`.
