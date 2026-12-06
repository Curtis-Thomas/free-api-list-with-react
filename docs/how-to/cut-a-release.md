# Cut a release

This guide is for the maintainer. It publishes new versions of `@free-api-list/mcp-server` and `@free-api-list/catalog` to npm through Changesets. It assumes the one-time npm bootstrap is done; if the packages have never been published, follow [DEPLOY.md: One-time setup](../../DEPLOY.md#one-time-setup-maintainer) first.

## 1. Make sure changesets are on `main`

Each merged PR that changed `packages/mcp-server/src` or `packages/catalog/src` should have added a `.changeset/*.md` file. List what's pending:

```bash
pnpm changeset status
```

To release catalog-only changes (merged API entries don't carry changesets), add one by hand on a branch:

```bash
pnpm changeset
```

Select both `@free-api-list/catalog` and `@free-api-list/mcp-server`, choose `patch`, and write a summary such as "Catalog update: adds 4 APIs". The server pins the exact catalog version, so both packages move together. Commit the file, open a PR and merge it.

## 2. Review the Version Packages PR

On every push to `main`, `.github/workflows/release.yml` opens or updates a PR titled **Version Packages** from the branch `changeset-release/main`. It bumps the versions and writes each package's `CHANGELOG.md`.

Check that:

- the version bumps are what you expect (`patch`, `minor`; while on `0.x`, breaking changes are `minor`);
- the changelog lines read well to a user.

CI doesn't run on this PR by itself, because it's opened with the default `GITHUB_TOKEN`. To run it anyway, close and reopen the PR.

## 3. Merge it

**Merging the Version Packages PR is the release.** The next `release.yml` run on `main` finds versions not yet on npm and:

1. builds every package and runs the pack smoke test;
2. packs the tarballs;
3. publishes them from the `npm` environment with npm trusted publishing (OIDC; no token), with provenance;
4. pushes git tags and creates a GitHub release per package.

If you added required reviewers to the `npm` environment, approve the deployment in the run.

## 4. Check the result

```bash
npm view @free-api-list/mcp-server version
npm view @free-api-list/catalog version
npx -y @free-api-list/mcp-server@latest
```

The last command starts the server and prints `free-api-list-mcp: serving <n> APIs over stdio` to stderr; stop it with Ctrl+C. On npmjs.com each version shows a provenance badge.

## Checking a release before merging

```bash
pnpm --filter @free-api-list/mcp-server smoke
pnpm --filter @free-api-list/catalog publish --dry-run --no-git-checks
pnpm --filter @free-api-list/mcp-server publish --dry-run --no-git-checks
```

Don't publish from your machine. `publishConfig.provenance` is `true`, and provenance is only generated in CI.

## If the publish job fails

- **npm rejects the publish with an authentication or permission error:** the trusted publisher config probably doesn't match. Check the organization, repository, workflow filename (`release.yml`) and environment (`npm`) in each package's npm settings; they are case-sensitive. See [DEPLOY.md](../../DEPLOY.md#one-time-setup-maintainer).
- **Smoke test fails:** fix it on a branch and merge. The next push to `main` retries the publish, because the versions still aren't on npm.

Why the flow looks like this is covered in [Security model](../explanation/security-model.md#releases-and-trusted-publishing).
