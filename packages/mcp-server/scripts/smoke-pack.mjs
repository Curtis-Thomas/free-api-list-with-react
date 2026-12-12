#!/usr/bin/env node
// Smoke test for the published shape of the MCP server.
//
// 1. Builds @free-api-list/mcp-server and its workspace dependencies.
// 2. `pnpm pack`s every publishable package it needs into a temp dir.
// 3. Installs the tarballs with npm into a fresh temp project (outside the repo).
// 4. Runs the installed `free-api-list-mcp` bin over stdio, sends an MCP
//    `initialize` + `tools/list`, and asserts the expected tools come back.
//
// Usage: pnpm --filter @free-api-list/mcp-server smoke [--no-build] [--keep]

import { spawn, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const EXPECTED_TOOLS = [
  "get_api",
  "list_apis",
  "random_api",
  "search_apis",
  "suggest_apis_for_task",
];
const PACKAGES = ["catalog", "mcp-server"];
const TIMEOUT_MS = 30_000;
const isWindows = process.platform === "win32";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..", "..", "..");
const args = new Set(process.argv.slice(2));

function log(message) {
  console.error(`[smoke] ${message}`);
}

// npm and pnpm are .cmd shims on Windows, and .bin links are .cmd files there too,
// so Windows goes through cmd.exe explicitly. Elsewhere the command runs directly.
function command(file, commandArgs) {
  if (!isWindows) return [file, commandArgs];
  const line = [file, ...commandArgs].map((part) => (/[\s"]/.test(part) ? `"${part}"` : part));
  return ["cmd.exe", ["/d", "/s", "/c", `"${line.join(" ")}"`]];
}

function run(file, commandArgs, cwd) {
  log(`$ ${file} ${commandArgs.join(" ")}  (in ${cwd})`);
  const [cmd, cmdArgs] = command(file, commandArgs);
  const result = spawnSync(cmd, cmdArgs, { cwd, stdio: "inherit", windowsVerbatimArguments: true });
  if (result.status !== 0) {
    throw new Error(`${file} ${commandArgs.join(" ")} exited with ${result.status}`);
  }
}

function killTree(child) {
  if (child.exitCode !== null || child.pid === undefined) return;
  if (isWindows)
    spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  else child.kill();
}

function talkToServer(binPath, cwd) {
  return new Promise((resolvePromise, reject) => {
    const [cmd, cmdArgs] = command(binPath, []);
    const child = spawn(cmd, cmdArgs, {
      cwd,
      stdio: ["pipe", "pipe", "pipe"],
      windowsVerbatimArguments: true,
    });
    let stdout = "";
    let stderr = "";
    let outcome = null;

    const timer = setTimeout(() => {
      outcome ??= {
        error: new Error(`timed out after ${TIMEOUT_MS}ms
stderr:
${stderr}`),
      };
      killTree(child);
    }, TIMEOUT_MS);

    // Record the result, then close stdin so the server shuts down on its own.
    // Settle once the process has exited, so the temp dir can be removed.
    const finish = (error, value) => {
      if (outcome) return;
      outcome = error ? { error } : { value };
      child.stdin.end();
      setTimeout(() => killTree(child), 5_000).unref();
    };

    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on("exit", (code) => {
      clearTimeout(timer);
      outcome ??= {
        error: new Error(`server exited early with code ${code}
stderr:
${stderr}`),
      };
      if (outcome.error) reject(outcome.error);
      else resolvePromise(outcome.value);
    });

    child.stdout.on("data", (chunk) => {
      stdout += chunk;
      let newline = stdout.indexOf("\n");
      while (newline !== -1) {
        const line = stdout.slice(0, newline).trim();
        stdout = stdout.slice(newline + 1);
        newline = stdout.indexOf("\n");
        if (!line) continue;
        let message;
        try {
          message = JSON.parse(line);
        } catch {
          finish(new Error(`server wrote non-JSON to stdout: ${line}`));
          return;
        }
        if (message.id === 1) {
          if (message.error) {
            finish(new Error(`initialize failed: ${JSON.stringify(message.error)}`));
            return;
          }
          log(`initialize ok: ${JSON.stringify(message.result.serverInfo)}`);
          send({ jsonrpc: "2.0", method: "notifications/initialized" });
          send({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} });
        } else if (message.id === 2) {
          if (message.error)
            finish(new Error(`tools/list failed: ${JSON.stringify(message.error)}`));
          else finish(null, { tools: message.result.tools, stderr });
          return;
        }
      }
    });

    function send(message) {
      child.stdin.write(`${JSON.stringify(message)}\n`);
    }

    send({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2025-06-18",
        capabilities: {},
        clientInfo: { name: "free-api-list-smoke", version: "0.0.0" },
      },
    });
  });
}

async function main() {
  if (!args.has("--no-build")) {
    run("pnpm", ["--filter", "@free-api-list/mcp-server...", "build"], repoRoot);
  }

  const workdir = mkdtempSync(join(tmpdir(), "free-api-list-smoke-"));
  const tarballDir = join(workdir, "tarballs");
  const projectDir = join(workdir, "project");
  mkdirSync(tarballDir);
  mkdirSync(projectDir);
  log(`workdir: ${workdir}`);

  try {
    for (const name of PACKAGES) {
      run("pnpm", ["pack", "--pack-destination", tarballDir], join(repoRoot, "packages", name));
    }
    const tarballs = readdirSync(tarballDir)
      .filter((file) => file.endsWith(".tgz"))
      .map((file) => join(tarballDir, file));
    if (tarballs.length !== PACKAGES.length) {
      throw new Error(`expected ${PACKAGES.length} tarballs, found: ${tarballs.join(", ")}`);
    }

    writeFileSync(
      join(projectDir, "package.json"),
      `${JSON.stringify({ name: "smoke-project", version: "0.0.0", private: true }, null, 2)}\n`,
    );
    run("npm", ["install", "--no-audit", "--no-fund", "--ignore-scripts", ...tarballs], projectDir);

    const installed = join(projectDir, "node_modules", "@free-api-list", "mcp-server");
    const entry = join(installed, "dist", "index.js");
    const firstLine = readFileSync(entry, "utf8").split("\n")[0];
    if (firstLine !== "#!/usr/bin/env node") {
      throw new Error(`${entry} has no node shebang (first line: ${firstLine})`);
    }
    const bin = join(
      projectDir,
      "node_modules",
      ".bin",
      isWindows ? "free-api-list-mcp.cmd" : "free-api-list-mcp",
    );
    if (!existsSync(bin)) throw new Error(`bin link not created: ${bin}`);

    const { tools, stderr } = await talkToServer(bin, projectDir);
    const names = tools.map((tool) => tool.name).sort();
    log(`server stderr: ${stderr.trim()}`);
    log(`tools/list returned: ${names.join(", ")}`);
    if (JSON.stringify(names) !== JSON.stringify(EXPECTED_TOOLS)) {
      throw new Error(`expected tools ${EXPECTED_TOOLS.join(", ")}, got ${names.join(", ")}`);
    }
    log("PASS");
  } finally {
    if (args.has("--keep")) log(`kept ${workdir}`);
    else rmSync(workdir, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 });
  }
}

main().catch((error) => {
  log(`FAIL: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
