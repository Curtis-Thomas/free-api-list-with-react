# @free-api-list/mcp-server

[![npm](https://img.shields.io/npm/v/@free-api-list/mcp-server)](https://www.npmjs.com/package/@free-api-list/mcp-server)

An MCP server that exposes the [free-api-list](https://github.com/Curtis-Thomas/free-api-list) catalog as five tools any MCP client (Claude Desktop, Claude Code, Cursor, etc.) can call.

## Tools

| Tool | Input | Output |
| --- | --- | --- |
| `list_apis` | `category?`, `difficulty?`, `auth_required?`, `tags?` | Array of API summaries |
| `search_apis` | `query`, `limit?` | Top matches scored by name/description/tag overlap |
| `random_api` | `category?` | One random API summary, or `null` if none match |
| `get_api` | `id` | The full validated `ApiEntry` |
| `suggest_apis_for_task` | `task_description` | Up to 5 APIs with a one-line rationale each |

The server does **not** make HTTP calls to the cataloged APIs — that is the consuming agent's job. Full input and output details: [MCP tools reference](https://github.com/Curtis-Thomas/free-api-list/blob/main/docs/reference/mcp-tools.md).

## Install (stdio)

Requires Node.js 24 or later. Most MCP clients start the server for you with `npx`, which downloads the latest version on first use:

```bash
npx -y @free-api-list/mcp-server
```

The catalog data ships inside the package (through its dependency `@free-api-list/catalog`), so the server works offline once installed and never reads files from this repository. To pin a version or skip the `npx` download, install it globally and use the `free-api-list-mcp` command instead:

```bash
npm install -g @free-api-list/mcp-server
free-api-list-mcp   # speaks MCP over stdio; logs go to stderr
```

### Claude Code

```bash
claude mcp add free-api-list -- npx -y @free-api-list/mcp-server
```

Or, to share it with everyone working in a project, add it to the project's `.mcp.json`:

```jsonc
{
  "mcpServers": {
    "free-api-list": {
      "command": "npx",
      "args": ["-y", "@free-api-list/mcp-server"]
    }
  }
}
```

### Claude Desktop

Open the Claude Desktop config (Settings → Developer → Edit Config) and add the same `mcpServers` block.

### Cursor / Cline / other MCP clients

Use the same `command: "npx"`, `args: ["-y", "@free-api-list/mcp-server"]` pattern. With a global install, use `command: "free-api-list-mcp"` and no args.

## Try it on Glama

The server is listed on [Glama](https://glama.ai/mcp/servers/Curtis-Thomas/free-api-list). There you can:

- browse its tools and see its quality score
- try it online with the [MCP Inspector](https://glama.ai/mcp/inspector)

## Running from source

```bash
pnpm --filter @free-api-list/mcp-server start
```

This runs `src/index.ts` directly via `tsx`, reads the catalog from `packages/catalog/apis/`, and serves the tools over stdio.

To check the package as npm users get it, run the pack smoke test. It builds, `pnpm pack`s the server and the catalog, installs the tarballs with npm in a temp folder, and lists the tools over stdio:

```bash
pnpm --filter @free-api-list/mcp-server smoke
```

Releases are cut with Changesets. See [`DEPLOY.md`](https://github.com/Curtis-Thomas/free-api-list/blob/main/DEPLOY.md#npm-mcp-server).

## Remote HTTP endpoint

A skeleton Cloudflare Worker entry lives at `src/worker.ts` for the eventual `freeapilist.com/mcp` hosted endpoint. Full HTTP transport wiring is a follow-up.
