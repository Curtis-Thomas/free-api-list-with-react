# Free API List documentation

These docs follow the [Diátaxis](https://diataxis.fr/) framework (diataxis.fr): each page has one job, and sits in the quadrant that matches it. Pick the quadrant that matches what you need right now.

The root files stay short and point here: [`README.md`](../README.md) (what the project is), [`CONTRIBUTING.md`](../CONTRIBUTING.md) (how to take part), [`AGENTS.md`](../AGENTS.md) (conventions for AI coding agents), [`CLAUDE.md`](../CLAUDE.md) (Claude Code notes) and [`DEPLOY.md`](../DEPLOY.md) (the maintainer's deploy and bootstrap reference).

## Tutorials: learn by doing

For newcomers. Follow one from start to finish and you end up with something that works.

| Page | Who it's for |
| --- | --- |
| [Your first catalog contribution](./tutorials/first-catalog-contribution.md) | Someone who has never contributed here. Adds one API end to end: fork, JSON file, `pnpm validate`, pull request, review. |

## How-to guides: get a task done

For people who know the basics and have a specific goal.

| Page | Who it's for |
| --- | --- |
| [Add an API to the catalog](./how-to/add-an-api.md) | Contributors adding or fixing a catalog entry. |
| [Add an MCP tool](./how-to/add-an-mcp-tool.md) | Contributors extending the MCP server. |
| [Run a live QA session with `/qa`](./how-to/run-a-qa-session.md) | The maintainer, fixing UI problems with Claude Code. |
| [Triage the repo with `/today`](./how-to/triage-with-today.md) | The maintainer, working through PRs and issues each day. |
| [Cut a release](./how-to/cut-a-release.md) | The maintainer, publishing the MCP server and catalog to npm. |
| [Deploy the CORS proxy Worker](./how-to/deploy-the-cors-worker.md) | The maintainer, publishing `packages/cors-proxy` to Cloudflare. |
| [Run the catalog health check](./how-to/run-the-health-check.md) | Anyone checking for dead links and CORS drift in the catalog. |

## Reference: look something up

Dry, complete facts, structured like the code.

| Page | What it covers |
| --- | --- |
| [Catalog schema](./reference/catalog-schema.md) | Every field of an API entry: type, constraint, default, example. |
| [Categories](./reference/categories.md) | Every category id and label. |
| [MCP tools](./reference/mcp-tools.md) | The five MCP tools: inputs, outputs, errors. |
| [Scripts](./reference/scripts.md) | Every root and package `pnpm` script. |
| [Labels](./reference/labels.md) | Every GitHub label and what applies it. |
| [Agents and skills](./reference/agents-and-skills.md) | The three Claude Code agents and three skills: purpose, tools, model, limits. |

## Explanation: understand the design

Background reading, away from the keyboard.

| Page | What it explains |
| --- | --- |
| [Architecture](./explanation/architecture.md) | The four packages, the one-way catalog rule, and why. |
| [AI-assisted maintenance](./explanation/ai-assisted-maintenance.md) | How the moderator, curator, docs agent, `/today` and `/qa` fit together, and why a human approves everything. |
| [Security model](./explanation/security-model.md) | The CORS proxy allowlists, supply-chain choices and trusted publishing. |
