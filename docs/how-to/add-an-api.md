# Add an API to the catalog

This guide adds one API entry and gets it merged. If you've never contributed here, do the [tutorial](../tutorials/first-catalog-contribution.md) first. Field rules are in the [catalog schema reference](../reference/catalog-schema.md).

## Before you start

- Search `packages/catalog/apis/` for the API's name and host, so you don't add a duplicate.
- Check that the API is free, freemium (a permanent free tier) or a trial. Paid-only APIs are out of scope.
- One API per pull request.

## Steps

1. Create `packages/catalog/apis/<id>.json`. The `id` is kebab-case and equals the filename without `.json`.
2. Copy the template from [`AGENTS.md`](../../AGENTS.md#adding-an-api-the-json-file-workflow) and replace every value.
3. Pick the `category` from the [categories reference](../reference/categories.md).
4. Set `auth`, `cors` and `pricing` from what you can verify (see below).
5. Run the schema check:

   ```bash
   pnpm validate
   ```

   On success the last line is `catalog: validated <n> APIs across <m> categories`. On failure it names the file and the field, for example ``field `documentationUrl` invalid url``. Fix that field and run it again.
6. Commit only the new file, push to a branch on your fork, and open a pull request. Tick the **Catalog PRs** boxes in the template.

You don't need a changeset for catalog-only PRs. The maintainer batches catalog updates into the next npm release.

## Keyed APIs

If any listed endpoint needs a key or token, set `required: true`, a `type`, and use `notes` to say where the key goes and how to get one:

```json
"auth": {
  "required": true,
  "type": "api_key",
  "notes": "Pass the key in the X-Api-Key header. Free key from the provider's dashboard."
}
```

`type` is one of `api_key`, `oauth`, `bearer` or `basic`. Set `difficulty` to at least `intermediate`.

## Checking CORS

`cors` says whether a browser page on another origin can call the API directly. Check it with an `Origin` header and look for `Access-Control-Allow-Origin` in the response:

```bash
curl -s -o /dev/null -D - -H "Origin: http://localhost:5173" "https://api.example.com/v1/things"
```

| What you see | Value |
| --- | --- |
| `access-control-allow-origin: *`, or the origin echoed back | `"yes"` |
| A normal response with no `access-control-allow-origin` header | `"no"` |
| A timeout, a 5xx, or you couldn't test it | `"unknown"` |

When `cors` is `"no"`, the API's page on the website turns on the CORS proxy toggle by default.

## Choosing `pricing`

| Value | Use it when |
| --- | --- |
| `free` | Everything listed works at no cost, without a credit card, indefinitely. Rate limits and a free key are fine, even if paid plans raise them. |
| `freemium` | A permanent free tier covers only part of the API: some endpoints, features or data need a paid plan. |
| `trial` | Free access ends after a time or after one-time credits, or the free tier needs a credit card. |

`pricing` is about cost, not licence terms. A restriction on how you may use the free access, such as non-commercial use only or required attribution, doesn't change the value. Choose by the table, then say what the restriction is in `auth.notes`.

## Adding a category

If no category fits, append an entry to `packages/catalog/categories.json` in the same PR and say why in the PR description:

```json
{ "id": "kebab-case-id", "label": "Title Case Label" }
```

Additions are fine in a contributor PR; removing or renaming a category is maintainer-only. Run `pnpm validate` afterwards.

## Fixing an existing entry

Edit the file in place, keep `id` and `addedAt` unchanged, and explain in the PR what was wrong and how you checked it (for example, the `curl` output for a CORS fix).
