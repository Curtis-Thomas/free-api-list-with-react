#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { loadCatalog } from "@free-api-list/catalog/load";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { buildServer } from "./server.js";

// package.json sits one level above both src/ (dev) and dist/ (published).
function readPackageVersion(): string {
  const pkg: unknown = JSON.parse(
    readFileSync(new URL("../package.json", import.meta.url), "utf8"),
  );
  return typeof pkg === "object" &&
    pkg !== null &&
    "version" in pkg &&
    typeof pkg.version === "string"
    ? pkg.version
    : "0.0.0";
}

async function main() {
  const { apis } = loadCatalog();
  const server = buildServer({ apis, serverVersion: readPackageVersion() });
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(`free-api-list-mcp: serving ${apis.length} APIs over stdio`);
}

main().catch((error: unknown) => {
  console.error("free-api-list-mcp fatal:", error);
  process.exit(1);
});
