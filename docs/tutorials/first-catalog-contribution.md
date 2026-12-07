# Your first catalog contribution

In this tutorial you add one free API to the catalog and open a pull request for it. By the end you will have a JSON file that passes the schema check, a PR on GitHub, and an idea of what the review looks like.

We'll add the [Advice Slip API](https://api.adviceslip.com/), a small API that returns a random piece of advice. It needs no key, which keeps the lesson focused. If Advice Slip is already in `packages/catalog/apis/` when you read this, pick another free API you like and use its details in the same places; every step stays the same.

It takes about 20 minutes.

## What you need

- A [GitHub account](https://github.com/signup).
- [Git](https://git-scm.com/downloads).
- [Node.js](https://nodejs.org) 24 or later. Check with `node -v`.
- [pnpm](https://pnpm.io/installation) 11 or later. Check with `pnpm -v`. The repo pins the exact pnpm version in `package.json`, and pnpm switches to it automatically.

## 1. Fork and clone the repository

Open <https://github.com/Curtis-Thomas/free-api-list-with-react> and click **Fork**, then **Create fork**. GitHub makes a copy of the repository under your account.

Clone your fork and install the dependencies. Replace `<your-username>` with your GitHub username:

```bash
git clone https://github.com/<your-username>/free-api-list-with-react.git
cd free-api-list-with-react
pnpm install
```

Create a branch for your change:

```bash
git switch -c add-advice-slip
```

## 2. Check that the catalog validates

Before changing anything, run the schema check:

```bash
pnpm validate
```

The last line looks like this (the numbers grow as people add APIs):

```text
catalog: validated 37 APIs across 51 categories
```

This is the same check CI runs on your pull request.

## 3. Try the API

Open <https://api.adviceslip.com/advice> in your browser. You get JSON back:

```json
{"slip": { "id": 8, "advice": "Happiness is a journey, not a destination."}}
```

That tells you three things you'll need: the API works without a key, it serves HTTPS, and it returns JSON.

## 4. Create the JSON file

Every API is one file in `packages/catalog/apis/`. The filename, without `.json`, is the API's `id`.

Create `packages/catalog/apis/advice-slip.json` with this content, but leave the description short for now, exactly as shown:

```json
{
  "id": "advice-slip",
  "name": "Advice Slip",
  "description": "Random advice.",
  "category": "entertainment",
  "difficulty": "beginner",
  "baseUrl": "https://api.adviceslip.com",
  "documentationUrl": "https://api.adviceslip.com/",
  "auth": { "required": false, "type": "none" },
  "endpoints": [
    { "path": "/advice", "method": "GET", "description": "Get one random piece of advice" }
  ],
  "tags": ["advice", "quotes", "random"],
  "cors": "yes",
  "https": true,
  "pricing": "free",
  "addedAt": "2026-12-06"
}
```

Change `addedAt` to today's date, in `YYYY-MM-DD` form.

## 5. Run the schema check and read the error

```bash
pnpm validate
```

This time it fails:

```text
✗ catalog validation failed in apis/advice-slip.json:
  - field `description` too small: expected string to have >=20 characters

Fix the entry and run `pnpm validate` again.
```

The message names the file and the field. Descriptions must be 20 to 500 characters, and lead with what the API does.

Replace the description with:

```json
  "description": "Returns a random piece of advice, or searches advice slips by keyword. No key and no sign-up needed.",
```

Run the check again:

```bash
pnpm validate
```

```text
catalog: validated 38 APIs across 51 categories
```

The count went up by one: your entry is in the catalog.

## 6. Commit and push

```bash
git add packages/catalog/apis/advice-slip.json
git commit -m "catalog: add Advice Slip API"
git push -u origin add-advice-slip
```

## 7. Open the pull request

Go to your fork on GitHub. A banner offers **Compare & pull request** for the branch you pushed. Click it.

GitHub fills the description with the project's PR template. Fill it in:

- Under **What does this PR do?**, write "Adds the Advice Slip API to the catalog."
- Under **Type of change**, tick **Catalog entry**.
- Under **Catalog PRs**, tick each box you've done: one file, `pnpm validate` passes, the docs URL is live, `cors` checked.
- Leave the **Code PRs** section empty.

Click **Create pull request**.

## 8. What happens next

Here is what you'll see on your pull request, in order:

1. **Labels appear.** A workflow adds `type:catalog` because you changed a file in `packages/catalog/apis/`.
2. **CI runs.** If this is your first PR to the repository, GitHub holds the workflows until the maintainer approves them, so you may see "workflows awaiting approval" for a while. Once CI runs, the first step is the same `pnpm validate` you ran.
3. **A review arrives.** The maintainer uses an AI-assisted first pass that checks the entry against the docs URL (is `cors` right? is it really free?), then edits and posts the review themselves. You'll get either an approval or a short, numbered list of changes, each with the reason.
4. **You respond.** If changes are requested, edit the file, run `pnpm validate`, commit and push to the same branch. The PR updates and CI runs again.
5. **Merge.** Once approved, the maintainer merges it. Your API appears on the website at the next deploy, and in the MCP server at the next npm release. You don't need to add a changeset.

You've added an API, used the schema check to find and fix a mistake, and opened a pull request in the shape reviewers expect.

## Where to go next

- [Add an API to the catalog](../how-to/add-an-api.md): the short version, with the cases this tutorial skipped (keyed APIs, CORS, new categories).
- [Catalog schema](../reference/catalog-schema.md): every field and its rules.
- [AI-assisted maintenance](../explanation/ai-assisted-maintenance.md): how the review in step 8 works, and why a human approves every action.
