#!/usr/bin/env node
// Read-only data gathering for the /today skill.
//
//   node .claude/skills/today/gather.mjs                 # gh pr/issue/run/repo only
//   node .claude/skills/today/gather.mjs --api           # also GET-only `gh api` calls (security, traffic)
//   node .claude/skills/today/gather.mjs --commit-snapshot  # promote current-run.json to last-run.json
//
// Prints one JSON object on stdout. Never writes to GitHub. Writes only to .claude/today/ (gitignored).

import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SKILL_DIR = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(SKILL_DIR, "..", "..", "..");
const STATE_DIR = join(ROOT, ".claude", "today");
const LAST_RUN = join(STATE_DIR, "last-run.json");
const CURRENT_RUN = join(STATE_DIR, "current-run.json");
const NPM_PACKAGES = ["@free-api-list/mcp-server", "@free-api-list/catalog"];
const MAIN_WORKFLOWS = {
  ci: "ci.yml",
  deployPages: "deploy-pages.yml",
  codeql: "codeql.yml",
  scorecard: "scorecard.yml",
  catalogHealth: "catalog-health.yml",
  release: "release.yml",
};
const DAY_MS = 86_400_000;

const args = new Set(process.argv.slice(2));
const repoArgIndex = process.argv.indexOf("--repo");
const repoOverride = repoArgIndex > -1 ? process.argv[repoArgIndex + 1] : undefined;
const withApi = args.has("--api");
const errors = [];

function run(cmd, cmdArgs) {
  return new Promise((resolvePromise) => {
    execFile(
      cmd,
      cmdArgs,
      { cwd: ROOT, maxBuffer: 64 * 1024 * 1024, windowsHide: true },
      (error, stdout, stderr) => {
        resolvePromise({
          ok: !error,
          code: error ? (error.code ?? 1) : 0,
          stdout: stdout.toString(),
          stderr: stderr.toString().trim(),
        });
      },
    );
  });
}

function firstLine(text) {
  return (
    text
      .split("\n")
      .map((line) => line.trim())
      .find((line) => line && !line.startsWith("hint:")) ?? ""
  );
}

async function ghJson(label, ghArgs) {
  const result = await run("gh", ghArgs);
  if (!result.ok) {
    errors.push({ source: label, message: firstLine(result.stderr) || `exit ${result.code}` });
    return { unavailable: true, reason: firstLine(result.stderr) || `exit ${result.code}` };
  }
  try {
    return JSON.parse(result.stdout || "null");
  } catch {
    errors.push({ source: label, message: "could not parse gh output as JSON" });
    return { unavailable: true, reason: "unparseable output" };
  }
}

const isUnavailable = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value) && value.unavailable;

const ageDays = (iso) => Math.floor((Date.now() - Date.parse(iso)) / DAY_MS);
const labelNames = (labels) => (labels ?? []).map((label) => label.name);

// Precedence: failing > action_required > pending > passing.
// `runs` is every workflow run for the PR's head commit. A run held for approval
// (fork PR from a first-time contributor) creates no check suite in the rollup,
// so it has to come from the run list. Otherwise a PR where only the labeler ran
// shows as "passing".
function summarizeChecks(rollup, runs = []) {
  const items = rollup ?? [];
  let held = runs.some((run) => run.conclusion === "action_required");
  let pending = false;
  for (const item of items) {
    const conclusion = (item.conclusion ?? "").toUpperCase();
    const state = (item.state ?? "").toUpperCase();
    const status = (item.status ?? "").toUpperCase();
    if (
      ["FAILURE", "TIMED_OUT", "CANCELLED", "STARTUP_FAILURE"].includes(conclusion) ||
      ["FAILURE", "ERROR"].includes(state)
    ) {
      return "failing";
    }
    if (conclusion === "ACTION_REQUIRED") held = true;
    if ((status && status !== "COMPLETED") || ["PENDING", "EXPECTED"].includes(state)) {
      pending = true;
    }
  }
  if (items.length === 0) {
    if (runs.some((run) => run.conclusion === "failure")) return "failing";
    if (held) return "action_required";
    if (runs.some((run) => run.status !== "completed")) return "pending";
    return "none";
  }
  if (held) return "action_required";
  return pending ? "pending" : "passing";
}

function classifyFiles(paths) {
  if (paths.length === 0) return "unknown";
  const kinds = new Set(
    paths.map((path) => {
      if (path.startsWith("packages/catalog/apis/") || path === "packages/catalog/categories.json")
        return "catalog";
      if (path.endsWith(".md") || path.startsWith("docs/") || path.endsWith("DocsPage.tsx"))
        return "docs";
      if (path.endsWith("pnpm-lock.yaml") || path.startsWith(".github/workflows/")) return "chore";
      return "code";
    }),
  );
  return kinds.size === 1 ? [...kinds][0] : "mixed";
}

async function checkAuth() {
  const result = await run("gh", ["auth", "status"]);
  if (result.code === "ENOENT") {
    return { ok: false, error: "gh-not-installed", message: "The GitHub CLI (gh) is not on PATH." };
  }
  if (!result.ok) {
    return {
      ok: false,
      error: "gh-not-authenticated",
      message: firstLine(result.stderr) || "Run `gh auth login` and try again.",
    };
  }
  return { ok: true };
}

async function gatherPrs(repo, owner) {
  const fields = [
    "number",
    "title",
    "author",
    "createdAt",
    "updatedAt",
    "isDraft",
    "labels",
    "mergeable",
    "mergeStateStatus",
    "reviewDecision",
    "statusCheckRollup",
    "files",
    "headRefName",
    "headRefOid",
    "url",
  ].join(",");
  const [prs, prRuns] = await Promise.all([
    ghJson("pr list", [
      "pr",
      "list",
      "--repo",
      repo,
      "--state",
      "open",
      "--limit",
      "100",
      "--json",
      fields,
    ]),
    ghJson("run list (pull_request)", [
      "run",
      "list",
      "--repo",
      repo,
      "--event",
      "pull_request",
      "--limit",
      "100",
      "--json",
      "headSha,status,conclusion,workflowName,databaseId",
    ]),
  ]);
  if (isUnavailable(prs)) return prs;
  const runsBySha = new Map();
  if (Array.isArray(prRuns)) {
    for (const prRun of prRuns) {
      const list = runsBySha.get(prRun.headSha);
      if (list) list.push(prRun);
      else runsBySha.set(prRun.headSha, [prRun]);
    }
  }

  const humanAuthors = [
    ...new Set(
      prs
        .filter((pr) => !pr.author?.is_bot && pr.author?.login !== owner)
        .map((pr) => pr.author.login),
    ),
  ];
  const mergedCounts = new Map(
    await Promise.all(
      humanAuthors.map(async (login) => {
        const merged = await ghJson(`merged PRs by ${login}`, [
          "pr",
          "list",
          "--repo",
          repo,
          "--state",
          "merged",
          "--author",
          login,
          "--limit",
          "5",
          "--json",
          "number",
        ]);
        return [login, Array.isArray(merged) ? merged.length : null];
      }),
    ),
  );

  const human = [];
  const bots = [];
  for (const pr of prs) {
    const login = pr.author?.login ?? "unknown";
    const isBot = Boolean(pr.author?.is_bot) || login.startsWith("app/");
    const paths = (pr.files ?? []).map((file) => file.path);
    const entry = {
      number: pr.number,
      title: pr.title,
      author: login,
      url: pr.url,
      ageDays: ageDays(pr.createdAt),
      updatedDaysAgo: ageDays(pr.updatedAt),
      isDraft: pr.isDraft,
      labels: labelNames(pr.labels),
      mergeable: pr.mergeable,
      mergeState: pr.mergeStateStatus,
      reviewDecision: pr.reviewDecision || "NONE",
      ci: summarizeChecks(pr.statusCheckRollup, runsBySha.get(pr.headRefOid) ?? []),
      kind: classifyFiles(paths),
      files: paths.slice(0, 20),
      changedFiles: paths.length,
    };
    if (isBot) {
      bots.push({ ...entry, bot: login.replace(/^app\//, "") });
    } else {
      const merged = mergedCounts.get(login);
      human.push({
        ...entry,
        firstTimeContributor: login === owner ? false : merged === null ? "unknown" : merged === 0,
      });
    }
  }
  human.sort(
    (a, b) =>
      Number(b.firstTimeContributor === true) - Number(a.firstTimeContributor === true) ||
      b.ageDays - a.ageDays,
  );
  return {
    human,
    dependabot: bots.filter((pr) => pr.bot.startsWith("dependabot")),
    otherBots: bots.filter((pr) => !pr.bot.startsWith("dependabot")),
  };
}

async function gatherIssues(repo, owner, lastRunAt) {
  const issues = await ghJson("issue list", [
    "issue",
    "list",
    "--repo",
    repo,
    "--state",
    "open",
    "--limit",
    "200",
    "--json",
    "number,title,author,createdAt,updatedAt,labels,comments,url",
  ]);
  if (isUnavailable(issues)) return issues;
  const since = lastRunAt ? Date.parse(lastRunAt) : Date.now() - 7 * DAY_MS;
  const slim = issues.map((issue) => {
    const comments = issue.comments ?? [];
    const last = comments.at(-1);
    return {
      number: issue.number,
      title: issue.title,
      author: issue.author?.login ?? "unknown",
      url: issue.url,
      ageDays: ageDays(issue.createdAt),
      updatedDaysAgo: ageDays(issue.updatedAt),
      labels: labelNames(issue.labels),
      comments: comments.length,
      lastCommentBy: last?.author?.login ?? null,
      lastCommentDaysAgo: last ? ageDays(last.createdAt) : null,
      createdAt: issue.createdAt,
    };
  });
  const hasLabel = (issue, name) => issue.labels.includes(name);
  return {
    open: slim.length,
    newSinceLastRun: slim.filter((issue) => Date.parse(issue.createdAt) > since),
    unlabeled: slim.filter((issue) => issue.labels.length === 0),
    needsTriage: slim.filter((issue) => hasLabel(issue, "status:needs-triage")),
    needsInfoAuthorReplied: slim.filter(
      (issue) => hasLabel(issue, "status:needs-info") && issue.lastCommentBy === issue.author,
    ),
    roadmap: slim.filter(
      (issue) =>
        hasLabel(issue, "type:feature") ||
        hasLabel(issue, "good first issue") ||
        hasLabel(issue, "help wanted") ||
        issue.author === owner,
    ),
    all: slim,
  };
}

async function gatherMainHealth(repo) {
  const entries = await Promise.all(
    Object.entries(MAIN_WORKFLOWS).map(async ([key, file]) => {
      const result = await run("gh", [
        "run",
        "list",
        "--repo",
        repo,
        "--workflow",
        file,
        "--branch",
        "main",
        "--limit",
        "1",
        "--json",
        "status,conclusion,createdAt,event,url,displayTitle,headSha",
      ]);
      if (!result.ok) {
        const reason = firstLine(result.stderr);
        const notFound = /could not find any workflows|not found/i.test(reason);
        return [key, { workflow: file, status: notFound ? "not-found" : "unavailable", reason }];
      }
      const runs = JSON.parse(result.stdout || "[]");
      const latest = runs[0];
      if (!latest) return [key, { workflow: file, status: "no-runs-on-main" }];
      return [
        key,
        {
          workflow: file,
          status: latest.status,
          conclusion: latest.conclusion || null,
          ageDays: ageDays(latest.createdAt),
          event: latest.event,
          title: latest.displayTitle,
          sha: latest.headSha.slice(0, 7),
          url: latest.url,
        },
      ];
    }),
  );
  const health = Object.fromEntries(entries);
  const broken = Object.entries(health)
    .filter(([, value]) => ["failure", "timed_out", "startup_failure"].includes(value.conclusion))
    .map(([key]) => key);
  return { ...health, broken };
}

async function gatherCatalogHealth(repo) {
  const issues = await ghJson("catalog-health issue", [
    "issue",
    "list",
    "--repo",
    repo,
    "--state",
    "open",
    "--label",
    "catalog-health",
    "--limit",
    "5",
    "--json",
    "number,title,body,updatedAt,url",
  ]);
  if (isUnavailable(issues)) return { status: "unavailable", reason: issues.reason };
  const issue =
    issues.find((candidate) => candidate.title === "Catalog health report") ?? issues[0];
  if (!issue) return { status: "no-report", reason: "no open issue labelled catalog-health" };
  const match = /<!--\s*health-json\s*([\s\S]*?)-->/.exec(issue.body ?? "");
  let summary = null;
  let parseError = null;
  if (match) {
    try {
      summary = JSON.parse(match[1]);
    } catch (error) {
      parseError = String(error.message ?? error);
    }
  }
  return {
    status: summary ? "ok" : "unparsed",
    issue: { number: issue.number, url: issue.url, updatedDaysAgo: ageDays(issue.updatedAt) },
    summary,
    ...(parseError ? { parseError } : {}),
    ...(match ? {} : { reason: "issue body has no <!-- health-json ... --> block" }),
  };
}

async function gatherCounts(repo) {
  const [repoInfo, closedIssues, mergedPrs, closedPrs] = await Promise.all([
    ghJson("repo view", [
      "repo",
      "view",
      repo,
      "--json",
      "stargazerCount,forkCount,watchers,issues,pullRequests",
    ]),
    ghJson("closed issues", [
      "issue",
      "list",
      "--repo",
      repo,
      "--state",
      "closed",
      "--limit",
      "1000",
      "--json",
      "number",
    ]),
    ghJson("merged PRs", [
      "pr",
      "list",
      "--repo",
      repo,
      "--state",
      "merged",
      "--limit",
      "1000",
      "--json",
      "number",
    ]),
    ghJson("closed PRs", [
      "pr",
      "list",
      "--repo",
      repo,
      "--state",
      "closed",
      "--limit",
      "1000",
      "--json",
      "number",
    ]),
  ]);
  const count = (value) => (Array.isArray(value) ? value.length : null);
  const info = isUnavailable(repoInfo) ? {} : repoInfo;
  return {
    stars: info.stargazerCount ?? null,
    forks: info.forkCount ?? null,
    watchers: info.watchers?.totalCount ?? null,
    openIssues: info.issues?.totalCount ?? null,
    closedIssues: count(closedIssues),
    openPrs: info.pullRequests?.totalCount ?? null,
    mergedPrs: count(mergedPrs),
    closedUnmergedPrs:
      count(closedPrs) !== null && count(mergedPrs) !== null
        ? count(closedPrs) - count(mergedPrs)
        : null,
  };
}

async function gatherNpm() {
  const entries = await Promise.all(
    NPM_PACKAGES.map(async (name) => {
      try {
        const response = await fetch(`https://api.npmjs.org/downloads/point/last-week/${name}`, {
          signal: AbortSignal.timeout(8000),
          headers: { "user-agent": "free-api-list-today" },
        });
        if (response.status === 404) return [name, { published: false }];
        if (!response.ok)
          return [name, { status: "unavailable", reason: `HTTP ${response.status}` }];
        const body = await response.json();
        return [name, { published: true, weeklyDownloads: body.downloads ?? 0 }];
      } catch (error) {
        return [name, { status: "unavailable", reason: String(error.message ?? error) }];
      }
    }),
  );
  return Object.fromEntries(entries);
}

const SKIPPED = {
  status: "skipped",
  reason: "needs `gh api`; rerun with --api (approve the gh api prompt) to include it",
};

async function apiGet(label, path) {
  const result = await run("gh", ["api", "--method", "GET", path]);
  if (!result.ok) {
    return { status: "unavailable", reason: firstLine(result.stderr) || `exit ${result.code}` };
  }
  try {
    return { status: "ok", data: JSON.parse(result.stdout) };
  } catch {
    errors.push({ source: label, message: "could not parse gh api output" });
    return { status: "unavailable", reason: "unparseable output" };
  }
}

function summarizeAlerts(result, severityOf) {
  if (result.status !== "ok") return result;
  const alerts = Array.isArray(result.data) ? result.data : [];
  const bySeverity = {};
  for (const alert of alerts) {
    const severity = severityOf(alert) ?? "unknown";
    bySeverity[severity] = (bySeverity[severity] ?? 0) + 1;
  }
  return {
    status: "ok",
    open: alerts.length,
    bySeverity,
    items: alerts.slice(0, 10).map((alert) => ({
      number: alert.number,
      severity: severityOf(alert) ?? "unknown",
      summary:
        alert.security_advisory?.summary ??
        alert.rule?.description ??
        alert.secret_type_display_name ??
        "",
      package: alert.dependency?.package?.name,
      url: alert.html_url,
    })),
  };
}

async function gatherApi(repo) {
  if (!withApi) {
    return {
      security: { dependabotAlerts: SKIPPED, codeScanning: SKIPPED, secretScanning: SKIPPED },
      traffic: SKIPPED,
    };
  }
  const base = `repos/${repo}`;
  const [dependabot, codeScanning, secretScanning, views, clones, referrers] = await Promise.all([
    apiGet("dependabot alerts", `${base}/dependabot/alerts?state=open&per_page=100`),
    apiGet("code scanning alerts", `${base}/code-scanning/alerts?state=open&per_page=100`),
    apiGet("secret scanning alerts", `${base}/secret-scanning/alerts?state=open&per_page=100`),
    apiGet("traffic views", `${base}/traffic/views`),
    apiGet("traffic clones", `${base}/traffic/clones`),
    apiGet("traffic referrers", `${base}/traffic/popular/referrers`),
  ]);
  const traffic =
    views.status === "ok" || clones.status === "ok" || referrers.status === "ok"
      ? {
          status: "ok",
          views14d:
            views.status === "ok"
              ? { count: views.data.count, uniques: views.data.uniques }
              : views,
          clones14d:
            clones.status === "ok"
              ? { count: clones.data.count, uniques: clones.data.uniques }
              : clones,
          topReferrers:
            referrers.status === "ok"
              ? referrers.data.slice(0, 5).map((ref) => ({
                  referrer: ref.referrer,
                  count: ref.count,
                  uniques: ref.uniques,
                }))
              : referrers,
        }
      : { status: "unavailable", reason: views.reason };
  return {
    security: {
      dependabotAlerts: summarizeAlerts(
        dependabot,
        (alert) => alert.security_advisory?.severity ?? alert.security_vulnerability?.severity,
      ),
      codeScanning: summarizeAlerts(
        codeScanning,
        (alert) => alert.rule?.security_severity_level ?? alert.rule?.severity,
      ),
      secretScanning: summarizeAlerts(secretScanning, () => "secret"),
    },
    traffic,
  };
}

async function readJson(path) {
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(await readFile(path, "utf8"));
  } catch {
    return null;
  }
}

function delta(current, previous) {
  if (typeof current !== "number" || typeof previous !== "number") return null;
  return current - previous;
}

function buildSnapshot(result) {
  const prNumbers = [
    ...(result.prs.human ?? []),
    ...(result.prs.dependabot ?? []),
    ...(result.prs.otherBots ?? []),
  ].map((pr) => pr.number);
  const sec = result.security;
  const openOf = (value) => (value?.status === "ok" ? value.open : null);
  return {
    generatedAt: result.generatedAt,
    repo: result.repo,
    stats: result.stats.counts,
    npm: result.stats.npm,
    traffic:
      result.stats.traffic?.status === "ok"
        ? {
            views: result.stats.traffic.views14d?.count ?? null,
            clones: result.stats.traffic.clones14d?.count ?? null,
          }
        : null,
    security: {
      dependabotAlerts: openOf(sec.dependabotAlerts),
      codeScanning: openOf(sec.codeScanning),
      secretScanning: openOf(sec.secretScanning),
    },
    openPrNumbers: prNumbers.sort((a, b) => a - b),
    openIssueNumbers: (result.issues.all ?? []).map((issue) => issue.number).sort((a, b) => a - b),
  };
}

function buildDiff(snapshot, previous) {
  if (!previous) return { firstRun: true };
  const stats = {};
  for (const key of Object.keys(snapshot.stats ?? {})) {
    stats[key] = delta(snapshot.stats[key], previous.stats?.[key]);
  }
  const npm = {};
  for (const name of Object.keys(snapshot.npm ?? {})) {
    npm[name] = delta(snapshot.npm[name]?.weeklyDownloads, previous.npm?.[name]?.weeklyDownloads);
  }
  const before = (list) => new Set(list ?? []);
  const prevPrs = before(previous.openPrNumbers);
  const prevIssues = before(previous.openIssueNumbers);
  const nowPrs = before(snapshot.openPrNumbers);
  const nowIssues = before(snapshot.openIssueNumbers);
  return {
    firstRun: false,
    since: previous.generatedAt,
    stats,
    npmWeeklyDownloads: npm,
    traffic: {
      views: delta(snapshot.traffic?.views, previous.traffic?.views),
      clones: delta(snapshot.traffic?.clones, previous.traffic?.clones),
    },
    security: {
      dependabotAlerts: delta(
        snapshot.security.dependabotAlerts,
        previous.security?.dependabotAlerts,
      ),
      codeScanning: delta(snapshot.security.codeScanning, previous.security?.codeScanning),
      secretScanning: delta(snapshot.security.secretScanning, previous.security?.secretScanning),
    },
    newPrs: [...nowPrs].filter((n) => !prevPrs.has(n)),
    gonePrs: [...prevPrs].filter((n) => !nowPrs.has(n)),
    newIssues: [...nowIssues].filter((n) => !prevIssues.has(n)),
    goneIssues: [...prevIssues].filter((n) => !nowIssues.has(n)),
  };
}

async function commitSnapshot() {
  if (!existsSync(CURRENT_RUN)) {
    return { ok: false, error: "no-current-run", message: "Run gather.mjs first." };
  }
  await copyFile(CURRENT_RUN, LAST_RUN);
  return { ok: true, snapshot: LAST_RUN };
}

async function main() {
  if (args.has("--commit-snapshot")) {
    const result = await commitSnapshot();
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    process.exitCode = result.ok ? 0 : 1;
    return;
  }

  const auth = await checkAuth();
  if (!auth.ok) {
    process.stdout.write(`${JSON.stringify(auth, null, 2)}\n`);
    process.exitCode = 2;
    return;
  }

  let repo = repoOverride;
  if (!repo) {
    const info = await ghJson("repo detect", ["repo", "view", "--json", "nameWithOwner"]);
    repo = isUnavailable(info) ? undefined : info.nameWithOwner;
  }
  if (!repo) {
    process.stdout.write(
      `${JSON.stringify({ ok: false, error: "repo-not-detected", errors }, null, 2)}\n`,
    );
    process.exitCode = 2;
    return;
  }
  const owner = repo.split("/")[0];
  const previous = await readJson(LAST_RUN);

  const [prs, issues, mainHealth, catalogHealth, counts, npm, api] = await Promise.all([
    gatherPrs(repo, owner),
    gatherIssues(repo, owner, previous?.generatedAt),
    gatherMainHealth(repo),
    gatherCatalogHealth(repo),
    gatherCounts(repo),
    gatherNpm(),
    gatherApi(repo),
  ]);

  const result = {
    ok: true,
    generatedAt: new Date().toISOString(),
    repo,
    apiMode: withApi,
    lastRunAt: previous?.generatedAt ?? null,
    security: api.security,
    mainHealth,
    prs,
    issues,
    catalogHealth,
    stats: { counts, traffic: api.traffic, npm },
    errors,
  };
  const snapshot = buildSnapshot(result);
  result.diff = buildDiff(snapshot, previous);

  await mkdir(STATE_DIR, { recursive: true });
  await writeFile(CURRENT_RUN, `${JSON.stringify(snapshot, null, 2)}\n`);
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}

main().catch((error) => {
  process.stdout.write(
    `${JSON.stringify({ ok: false, error: "unexpected", message: String(error?.stack ?? error) }, null, 2)}\n`,
  );
  process.exitCode = 1;
});
