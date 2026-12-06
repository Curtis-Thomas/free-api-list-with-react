# Run a live QA session with `/qa`

This guide is for the maintainer. It runs a QA pass on the web app with Claude Code: you report UI problems one at a time, Claude fixes each in the source while you watch, and at the end it writes regression tests and runs the full suite once. What the skill does step by step is in [Agents and skills](../reference/agents-and-skills.md#qa).

## Before you start

- Claude Code, started from the repo root, so it loads `.claude/` and `.mcp.json`.
- Node and pnpm as in [Scripts](../reference/scripts.md).
- Playwright's Chromium for the end-of-session e2e run (once per machine):

  ```bash
  pnpm --filter @free-api-list/web exec playwright install chromium
  ```

- The first time, Claude Code asks you to approve the project's `playwright` MCP server from `.mcp.json`. Approve it; `/qa` drives the browser through it.

## Steps

1. Start the session, optionally with a focus area:

   ```text
   /qa mobile search
   ```

   Claude switches to a `qa/<date>` branch if you're on `main`, starts `pnpm dev` in the background, and opens a headed browser on the dev URL (normally `http://localhost:5173`). It ends setup with "QA is live at …".

2. Describe one problem at a time, in plain words:

   ```text
   the search box loses focus at mobile width
   ```

   You can click around in the same browser window. Claude reproduces the problem, names the cause, edits the source, and confirms the fix after Vite hot-reloads. Each fix ends with a short entry (cause, files, whether a regression spec is practical) and a tally such as `Tally: 3 fixed, 1 deferred.`

3. Repeat step 2 for each problem. To leave something for later, say so ("defer that"). Problems caused by catalog data are deferred to `catalog-curator` rather than patched in the UI.

4. Finish the session:

   ```text
   done
   ```

   Claude writes a Playwright spec in `packages/web/e2e/` for each fix where that's practical, runs `pnpm lint && pnpm typecheck && pnpm validate && pnpm test && pnpm build && pnpm test:e2e` once, fixes failures, and reports a table of fixes and the suite result.

5. Review the diff, then reply to the commit offer. Claude proposes one commit, `fix(web): qa session <date> — …`, and waits for your OK. It doesn't push.

6. Check the cleanup line: `Dev server stopped, browser closed. Log: .claude/today/qa/<date>.md`. The log is gitignored.

## If something goes wrong

- **Port 5173 is taken:** Vite picks the next free port and Claude uses the URL it prints.
- **The browser doesn't open:** check that the `playwright` MCP server is enabled (`/mcp` in Claude Code).
- **The suite fails twice:** Claude stops and reports. Failures that also happen on a clean checkout are reported, not fixed in the QA session.
- **You stop mid-session:** ask Claude to clean up; it stops the dev server and closes the browser even if the session was cut short.
