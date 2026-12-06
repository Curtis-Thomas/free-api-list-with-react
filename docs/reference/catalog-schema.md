# Catalog schema

Source: [`packages/catalog/src/schema.ts`](../../packages/catalog/src/schema.ts) (Zod) and the extra checks in [`packages/catalog/src/load.ts`](../../packages/catalog/src/load.ts). Run the checks with `pnpm validate`.

Each API is one JSON file at `packages/catalog/apis/<id>.json`, parsed with `ApiEntrySchema`. Categories are one JSON array at `packages/catalog/categories.json`, parsed with `CategoriesFileSchema`.

## API entry (`ApiEntrySchema`)

| Field | Type | Required | Constraint | Default |
| --- | --- | --- | --- | --- |
| `id` | string | yes | Matches `^[a-z0-9-]+$`. Must equal the filename without `.json`. Unique across the catalog. | — |
| `name` | string | yes | At least 1 character. | — |
| `description` | string | yes | 20 to 500 characters. | — |
| `category` | string | yes | Matches `^[a-z0-9-]+$`. Must be an `id` in `categories.json`. | — |
| `difficulty` | enum | yes | `"beginner"`, `"intermediate"` or `"advanced"`. | — |
| `baseUrl` | string | yes | A valid URL (`z.string().url()`). | — |
| `documentationUrl` | string | yes | A valid URL (`z.string().url()`). | — |
| `auth` | object | yes | See [Auth](#auth-authschema). | — |
| `endpoints` | array | yes | At least 1 item. See [Endpoint](#endpoint-endpointschema). | — |
| `tags` | string[] | no | Any strings. | `[]` |
| `cors` | enum | no | `"yes"`, `"no"` or `"unknown"`. | `"unknown"` |
| `https` | boolean | no | — | `true` |
| `pricing` | enum | no | `"free"`, `"freemium"` or `"trial"`. | `"free"` |
| `addedAt` | string | yes | An ISO date, `YYYY-MM-DD` (`z.string().date()`). | — |

Keys not listed here are not rejected. Zod drops them from the parsed entry, so the web app and the MCP server never see them.

Existing entries set every optional field explicitly. Keep doing that, so a reader can see the value without knowing the default.

### Auth (`AuthSchema`)

| Field | Type | Required | Constraint |
| --- | --- | --- | --- |
| `required` | boolean | yes | `true` if any listed endpoint needs credentials. |
| `type` | enum | no | `"none"`, `"api_key"`, `"oauth"`, `"bearer"` or `"basic"`. |
| `notes` | string | no | Free text: where the key goes, how to get one, usage limits. |

The schema doesn't tie `type` to `required`. By convention, `required: false` goes with `type: "none"`, and `required: true` goes with one of the other four.

### Endpoint (`EndpointSchema`)

| Field | Type | Required | Constraint |
| --- | --- | --- | --- |
| `path` | string | yes | At least 1 character. Appended to `baseUrl`. Path parameters are written `{id}` or `:id`. |
| `method` | enum | yes | `"GET"`, `"POST"`, `"PUT"`, `"PATCH"` or `"DELETE"`. |
| `description` | string | yes | At least 1 character. |
| `sampleRequest` | string | no | — |
| `sampleResponse` | string | no | — |

### Example

```json
{
  "id": "dog-api",
  "name": "Dog API",
  "description": "JSON API for dog breeds, groups, and facts. Browse the full catalog of breeds or look up a single breed by id.",
  "category": "animals",
  "difficulty": "beginner",
  "baseUrl": "https://dogapi.dog/api/v2",
  "documentationUrl": "https://dogapi.dog/docs/api-v2",
  "auth": { "required": false, "type": "none" },
  "endpoints": [
    { "path": "/breeds", "method": "GET", "description": "Retrieve a list of dog breeds" },
    { "path": "/breeds/{id}", "method": "GET", "description": "Retrieve details of a specific dog breed" }
  ],
  "tags": ["dogs", "breeds", "facts"],
  "cors": "yes",
  "https": true,
  "pricing": "free",
  "addedAt": "2023-06-01"
}
```

(Shortened from [`packages/catalog/apis/dog-api.json`](../../packages/catalog/apis/dog-api.json), which lists five endpoints.)

## Category (`CategorySchema`)

| Field | Type | Required | Constraint |
| --- | --- | --- | --- |
| `id` | string | yes | Matches `^[a-z0-9-]+$`. Unique in the file. |
| `label` | string | yes | At least 1 character. |
| `description` | string | no | — |

`categories.json` is an array of these objects. The current list is in [Categories](./categories.md).

## Checks outside the Zod schema

`loadCatalog()` in `load.ts` adds these, in this order, per file (files are read in alphabetical order):

1. The file must be valid JSON.
2. The entry must pass `ApiEntrySchema`.
3. `id` must equal the filename without `.json`.
4. `id` must not repeat an earlier file's `id`.
5. `category` must exist in `categories.json`.

Loading stops at the first failing file.

## Error messages

`pnpm validate` prints the file and one line per problem, then exits with code 1:

```text
✗ catalog validation failed in apis/advice-slip.json:
  - field `description` too small: expected string to have >=20 characters

Fix the entry and run `pnpm validate` again.
```

| Problem | Message |
| --- | --- |
| `id` not kebab-case | ``field `id` id must be kebab-case (lowercase letters, digits, hyphens)`` |
| Bad URL | ``field `baseUrl` invalid url`` |
| Bad date | ``field `addedAt` invalid iso date`` |
| `id` ≠ filename | ``field `id` is "x" but filename implies "y"`` |
| Duplicate | `duplicate id "x"` |
| Unknown category | ``field `category` "x" is not in categories.json`` |
| Broken JSON | `is not valid JSON (<parser message>)` |

On success it prints `catalog: validated <n> APIs across <m> categories`.

## TypeScript types

`@free-api-list/catalog` exports the schemas and their inferred types: `ApiEntry`, `Auth`, `Category`, `Cors`, `Difficulty`, `Endpoint`, `HttpMethod`, `Pricing`. `loadCatalog` and `CatalogValidationError` come from `@free-api-list/catalog/load` (Node only).
