---
"@free-api-list/mcp-server": minor
"@free-api-list/catalog": minor
---

First public release. `npx -y @free-api-list/mcp-server` starts an MCP server over stdio with four tools (`list_apis`, `search_apis`, `get_api`, `suggest_apis_for_task`) backed by the free-api-list catalog. `@free-api-list/catalog` ships the catalog JSON, its Zod schema and a loader, and is what the server reads at runtime.
