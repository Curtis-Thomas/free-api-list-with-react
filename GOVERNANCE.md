# Governance

Free API List is a small project with one maintainer. This document says plainly how it is run, so contributors know what to expect.

## Model

The project follows a **benevolent dictator for life (BDFL)** model. [@Curtis-Thomas](https://github.com/Curtis-Thomas) is the maintainer and has the final say on scope, direction, releases and what gets merged. That is a statement of how things work today, not a claim of infallibility. Contributors are encouraged to disagree, in public and with reasons.

## How decisions are made

- **Everyday changes** (catalog entries, bug fixes, small improvements): reviewed against [`CONTRIBUTING.md`](./CONTRIBUTING.md) and [`AGENTS.md`](./AGENTS.md). If CI is green and the change fits, it gets merged.
- **Larger changes** (new features, new MCP tools, anything touching the schema, build or CI): open an issue or a Discussion first. The maintainer decides after discussion; consensus is welcome but not required.
- **Maintainer-only areas** are listed in `AGENTS.md` ("What not to touch in a contributor PR"). The Zod schema, workflows and lockfile are changed by the maintainer.
- Decisions and their reasons are written down in the issue or PR where they were made. A closed PR comes with a reason.
- The [Code of Conduct](./CODE_OF_CONDUCT.md) applies to everyone, including the maintainer.

## Becoming a maintainer

There is no formal process yet, because there has been no need. A path that works:

1. Contribute regularly over a few months: merged PRs, helpful reviews, patient answers to newcomers.
2. Show good judgement on scope and quality, and follow the conventions without being reminded.
3. Ask, or be invited. The maintainer may offer triage rights first (labels and issue management), then commit access.

Someone who takes on catalog review can be added as a curator for `packages/catalog/apis/` through [`CODEOWNERS`](./.github/CODEOWNERS). The maintainer can also step down or hand the project to someone else, with notice in the repository.

## AI agents

The maintainer uses AI agents (Claude Code) to help triage issues, review pull requests and keep documentation tidy. Their configuration is checked into the repository.

- Agents **recommend**; they draft reviews, labels and verdicts.
- **A human approves every merge, close, label change and comment** before it happens on GitHub. Agents never merge or close anything on their own.
- Contributors are welcome to use AI tools, but you are responsible for what you submit. Unreviewed, low-effort or spammy AI-generated PRs will be closed.

## Changes to this document

Open a PR or an issue. The maintainer decides.
