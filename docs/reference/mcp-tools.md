# MCP tools

Source: [`packages/mcp-server/src/tools/`](../../packages/mcp-server/src/tools/) (one file per tool) and [`packages/mcp-server/src/server.ts`](../../packages/mcp-server/src/server.ts) (registration).

The server is `@free-api-list/mcp-server`. It speaks MCP over stdio, registers as `free-api-list`, and reports its `package.json` version. It loads the catalog once at startup and never calls the catalogued APIs.

Every tool returns one MCP `text` content item containing pretty-printed JSON (`JSON.stringify(value, null, 2)`).

## `ApiSummary`

`list_apis`, `search_apis`, `random_api` and `suggest_apis_for_task` return summaries rather than full entries:

| Field | Type | From the entry |
| --- | --- | --- |
| `id` | string | `id` |
| `name` | string | `name` |
| `description` | string | `description` |
| `category` | string | `category` |
| `difficulty` | `"beginner" \| "intermediate" \| "advanced"` | `difficulty` |
| `authRequired` | boolean | `auth.required` |
| `tags` | string[] | `tags` |
| `documentationUrl` | string | `documentationUrl` |

## `list_apis`

Lists catalog APIs, optionally filtered. Source: `list-apis.ts`.

| Input | Type | Required | Behaviour |
| --- | --- | --- | --- |
| `category` | string | no | Exact match on the category id. |
| `difficulty` | `"beginner" \| "intermediate" \| "advanced"` | no | Exact match. |
| `auth_required` | boolean | no | Matches `auth.required`. |
| `tags` | string[] | no | The entry must have **all** listed tags (exact, case-sensitive). An empty array doesn't filter. |

Output: `ApiSummary[]`, in catalog order (alphabetical by filename). With no inputs it returns every API.

## `search_apis`

Free-text search. Source: `search-apis.ts` and `scoreMatch` in `common.ts`.

| Input | Type | Required | Constraint |
| --- | --- | --- | --- |
| `query` | string | yes | At least 1 character. |
| `limit` | integer | no | 1 to 50. Default 10. |

Scoring: the query is lowercased and split on non-alphanumeric characters, and tokens shorter than 2 characters are dropped. For each token, an entry scores:

- +1 if the token appears anywhere in its name, description, category or tags;
- +2 more if it appears in the name;
- +2 more if it equals one of the tags (case-insensitive).

Output: up to `limit` `ApiSummary` objects with a score above 0, highest first. No match returns `[]`.

## `random_api`

Pick one API at random. Pass `{}` to sample the full catalog or a category ID to narrow the selection. Source: `random-api.ts`.

```json
{ "category": "animals" }
```

Returns one [`ApiSummary`](#apisummary) or `null` if the catalog is empty or no entry matches the category.

## `get_api`

Returns one full entry. Source: `get-api.ts`.

| Input | Type | Required | Constraint |
| --- | --- | --- | --- |
| `id` | string | yes | At least 1 character. |

Output: the full `ApiEntry` (every field in the [catalog schema](./catalog-schema.md#api-entry-apientryschema)), re-parsed through `ApiEntrySchema`.

Error: an unknown id returns `isError: true` with the text `No API in the catalog with id "<id>"`.

## `suggest_apis_for_task`

Suggests APIs for a plain-English task. Source: `suggest-apis.ts`.

| Input | Type | Required | Constraint |
| --- | --- | --- | --- |
| `task_description` | string | yes | At least 5 characters. |

The description is tokenized as in `search_apis`, then these stop words are removed: `the and for with that this want need build make create use using find show list get data api apis`. The remaining keywords are scored with the same rules as `search_apis`.

Output: an array of **up to 5** objects, highest score first, or `[]` if nothing matches:

| Field | Type | Contents |
| --- | --- | --- |
| `api` | `ApiSummary` | The suggested API. |
| `rationale` | string | Up to three reasons joined with `; `, such as `name mentions "weather"`, `tagged "dogs"`, `category is "animals"`, `description mentions "art"`. If no keyword explains the match: `Listed under <category>; may apply to this task.` |

The server tells clients it suggests "up to 5" APIs; it can return fewer, including none.

## Connecting a client

```bash
claude mcp add free-api-list -- npx -y @free-api-list/mcp-server
```

Other clients and the global install are covered in [`packages/mcp-server/README.md`](../../packages/mcp-server/README.md). To run from a clone: `pnpm --filter @free-api-list/mcp-server start`.
