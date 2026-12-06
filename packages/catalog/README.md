# @free-api-list/catalog

The data behind [free-api-list](https://github.com/Curtis-Thomas/free-api-list-with-react): one JSON file per free public API, the Zod schema they're validated against, and a loader. [`@free-api-list/mcp-server`](https://www.npmjs.com/package/@free-api-list/mcp-server) depends on it.

```bash
npm install @free-api-list/catalog
```

```ts
import { ApiEntrySchema, type ApiEntry } from "@free-api-list/catalog";
import { loadCatalog } from "@free-api-list/catalog/load"; // Node only, reads the bundled JSON

const { apis, categories } = loadCatalog();
```

The raw files are exported too: `@free-api-list/catalog/categories.json` and `@free-api-list/catalog/apis/<id>.json`.

To add or fix an API, open a pull request that edits one file in `packages/catalog/apis/`. See [CONTRIBUTING.md](https://github.com/Curtis-Thomas/free-api-list-with-react/blob/main/CONTRIBUTING.md).
