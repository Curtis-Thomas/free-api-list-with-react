# Free API List

[![CI](https://github.com/curtis-thomas/free-api-list-with-react/actions/workflows/ci.yml/badge.svg)](https://github.com/curtis-thomas/free-api-list-with-react/actions/workflows/ci.yml)
[![All Contributors](https://img.shields.io/github/all-contributors/Curtis-Thomas/free-api-list-with-react?color=ee8449&style=flat-square)](#contributors)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![npm](https://img.shields.io/npm/v/@free-api-list/mcp-server?label=npm%20%40free-api-list%2Fmcp-server)](https://www.npmjs.com/package/@free-api-list/mcp-server)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/Curtis-Thomas/free-api-list-with-react/badge)](https://scorecard.dev/viewer/?uri=github.com/Curtis-Thomas/free-api-list-with-react)

A community-maintained catalog of free public APIs, with an in-browser test harness and an MCP server that exposes the catalog to Claude (or any MCP-aware coding agent).

**Live site:** https://curtis-thomas.github.io/free-api-list-with-react/ (goes live once GitHub Pages is enabled for the repo).

## What's in the box

```
free-api-list/
├── packages/catalog/      # The Zod-validated API catalog. The source of truth.
├── packages/web/          # The website (Vite + React 19 + MUI 9).
└── packages/mcp-server/   # MCP server (npx @free-api-list/mcp-server).
```

The catalog is upstream of everything. Adding an API means editing one JSON file in `packages/catalog/apis/` — no TypeScript, no build system knowledge required.

## Contribute

Two clear tracks:

- **Want to add an API to the list?** Read [Track A of `CONTRIBUTING.md`](./CONTRIBUTING.md#track-a--add-an-api-no-coding-required). One JSON file, one PR.
- **Want to work on the code or the MCP server?** Read [Track B of `CONTRIBUTING.md`](./CONTRIBUTING.md#track-b--work-on-the-codebase) and [`AGENTS.md`](./AGENTS.md).

## Run the web app locally

```bash
pnpm install
pnpm dev
# open http://localhost:5173
```

## Use the MCP server with Claude

Add to your MCP client config (Claude Code, Claude Desktop, Cursor, …):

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

Then ask things like *"What free weather APIs are in the catalog?"* or *"Suggest 3 APIs I could use for a generative-art project."*

Tools exposed: `list_apis`, `search_apis`, `get_api`, `suggest_apis_for_task`. See [`packages/mcp-server/README.md`](./packages/mcp-server/README.md).

## Tech stack

| Layer | Choice |
| --- | --- |
| Package manager | pnpm + workspaces |
| Language | TypeScript strict |
| Web bundler | Vite 8 |
| UI framework | React 19 + MUI 9 |
| Schema | Zod |
| MCP SDK | `@modelcontextprotocol/sdk` |
| Testing | Vitest |
| Lint/format | Biome |
| Hosting | GitHub Pages (web) + Cloudflare Workers (CORS proxy) |

## Contributors

Thanks to everyone who has contributed ([emoji key](https://allcontributors.org/docs/en/emoji-key)). This project follows the [all-contributors](https://github.com/all-contributors/all-contributors) specification.

<!-- ALL-CONTRIBUTORS-LIST:START - Do not remove or modify this section -->
<!-- prettier-ignore-start -->
<!-- markdownlint-disable -->
<table>
  <tbody>
    <tr>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/abaiii168"><img src="https://avatars.githubusercontent.com/u/6301067?v=4?s=100" width="100px;" alt="abaiii168"/><br /><sub><b>abaiii168</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=abaiii168" title="Data">🔣</a></td>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/Abhay-Narayan"><img src="https://avatars.githubusercontent.com/u/95531539?v=4?s=100" width="100px;" alt="Abhay Narayan"/><br /><sub><b>Abhay Narayan</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=Abhay-Narayan" title="Code">💻</a> <a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=Abhay-Narayan" title="Data">🔣</a></td>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/acelanoit"><img src="https://avatars.githubusercontent.com/u/99729852?v=4?s=100" width="100px;" alt="Antonio Celano"/><br /><sub><b>Antonio Celano</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=acelanoit" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/aj-amanraj"><img src="https://avatars.githubusercontent.com/u/146916833?v=4?s=100" width="100px;" alt="Aman Raj"/><br /><sub><b>Aman Raj</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=aj-amanraj" title="Documentation">📖</a></td>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/AJ-KUSHWAH"><img src="https://avatars.githubusercontent.com/u/123800473?v=4?s=100" width="100px;" alt="Ajay Kushwah"/><br /><sub><b>Ajay Kushwah</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=AJ-KUSHWAH" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/AKrishnaKundan"><img src="https://avatars.githubusercontent.com/u/93312488?v=4?s=100" width="100px;" alt="A Krishna Kundan"/><br /><sub><b>A Krishna Kundan</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=AKrishnaKundan" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/anjali29singh"><img src="https://avatars.githubusercontent.com/u/94233830?v=4?s=100" width="100px;" alt="Anjali Kumari Singh"/><br /><sub><b>Anjali Kumari Singh</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=anjali29singh" title="Code">💻</a></td>
    </tr>
    <tr>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/Atharva-Nimbalkar"><img src="https://avatars.githubusercontent.com/u/113286938?v=4?s=100" width="100px;" alt="Atharva_Dev"/><br /><sub><b>Atharva_Dev</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=Atharva-Nimbalkar" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/Curtis-Thomas"><img src="https://avatars.githubusercontent.com/u/83663235?v=4?s=100" width="100px;" alt="Curtis Thomas"/><br /><sub><b>Curtis Thomas</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=Curtis-Thomas" title="Code">💻</a> <a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=Curtis-Thomas" title="Documentation">📖</a> <a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=Curtis-Thomas" title="Infrastructure (Hosting, Build-Tools, etc)">🚇</a></td>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/darshith-v"><img src="https://avatars.githubusercontent.com/u/120773600?v=4?s=100" width="100px;" alt="darshith-v"/><br /><sub><b>darshith-v</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=darshith-v" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/eshan-one"><img src="https://avatars.githubusercontent.com/u/108228113?v=4?s=100" width="100px;" alt="Eshan Shikarkhane"/><br /><sub><b>Eshan Shikarkhane</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=eshan-one" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/godwin-17"><img src="https://avatars.githubusercontent.com/u/98172807?v=4?s=100" width="100px;" alt="Godwin Agbleze"/><br /><sub><b>Godwin Agbleze</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=godwin-17" title="Code">💻</a> <a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=godwin-17" title="Data">🔣</a></td>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/IrfanSalim"><img src="https://avatars.githubusercontent.com/u/109443065?v=4?s=100" width="100px;" alt="Md Irfan Salim"/><br /><sub><b>Md Irfan Salim</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=IrfanSalim" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/itsjayway"><img src="https://avatars.githubusercontent.com/u/70596906?v=4?s=100" width="100px;" alt="itsjayway"/><br /><sub><b>itsjayway</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=itsjayway" title="Code">💻</a></td>
    </tr>
    <tr>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/Jaovitosr"><img src="https://avatars.githubusercontent.com/u/75400474?v=4?s=100" width="100px;" alt="João Vitor Rocha"/><br /><sub><b>João Vitor Rocha</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=Jaovitosr" title="Documentation">📖</a></td>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/karthickbharathi1"><img src="https://avatars.githubusercontent.com/u/54052847?v=4?s=100" width="100px;" alt="Karthick B"/><br /><sub><b>Karthick B</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=karthickbharathi1" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/kotkaravishkar"><img src="https://avatars.githubusercontent.com/u/94035734?v=4?s=100" width="100px;" alt="Avishkar Kotkar"/><br /><sub><b>Avishkar Kotkar</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=kotkaravishkar" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/MBOIRA"><img src="https://avatars.githubusercontent.com/u/189362171?v=4?s=100" width="100px;" alt="MBOIRA"/><br /><sub><b>MBOIRA</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=MBOIRA" title="Data">🔣</a></td>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/NehaNihar12"><img src="https://avatars.githubusercontent.com/u/100737929?v=4?s=100" width="100px;" alt="Neha Nihar"/><br /><sub><b>Neha Nihar</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=NehaNihar12" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/nopara73"><img src="https://avatars.githubusercontent.com/u/9156103?v=4?s=100" width="100px;" alt="nopara73"/><br /><sub><b>nopara73</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=nopara73" title="Data">🔣</a></td>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/pchawlaji"><img src="https://avatars.githubusercontent.com/u/58567694?v=4?s=100" width="100px;" alt="Prashaant Chawlaa"/><br /><sub><b>Prashaant Chawlaa</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=pchawlaji" title="Code">💻</a></td>
    </tr>
    <tr>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/pepoloco"><img src="https://avatars.githubusercontent.com/u/56348332?v=4?s=100" width="100px;" alt="Penyo Banchev"/><br /><sub><b>Penyo Banchev</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=pepoloco" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/prabeshstha11"><img src="https://avatars.githubusercontent.com/u/124156720?v=4?s=100" width="100px;" alt="Prabesh"/><br /><sub><b>Prabesh</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=prabeshstha11" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/Psychpsyo"><img src="https://avatars.githubusercontent.com/u/60073468?v=4?s=100" width="100px;" alt="Psychpsyo"/><br /><sub><b>Psychpsyo</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=Psychpsyo" title="Data">🔣</a></td>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/rajmishra-47"><img src="https://avatars.githubusercontent.com/u/81914386?v=4?s=100" width="100px;" alt="rajmishra-47"/><br /><sub><b>rajmishra-47</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=rajmishra-47" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/Silent-Watcher"><img src="https://avatars.githubusercontent.com/u/91375198?v=4?s=100" width="100px;" alt="Ali nazari"/><br /><sub><b>Ali nazari</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=Silent-Watcher" title="Documentation">📖</a></td>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/snehachitre-apps"><img src="https://avatars.githubusercontent.com/u/123415488?v=4?s=100" width="100px;" alt="Sneha Chitre"/><br /><sub><b>Sneha Chitre</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=snehachitre-apps" title="Data">🔣</a></td>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/somenisco"><img src="https://avatars.githubusercontent.com/u/79037839?v=4?s=100" width="100px;" alt="Somen Sahoo"/><br /><sub><b>Somen Sahoo</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=somenisco" title="Code">💻</a> <a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=somenisco" title="Data">🔣</a></td>
    </tr>
    <tr>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/SoyeonL"><img src="https://avatars.githubusercontent.com/u/80013522?v=4?s=100" width="100px;" alt="Soyeon Lee"/><br /><sub><b>Soyeon Lee</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=SoyeonL" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/SUE-GIA"><img src="https://avatars.githubusercontent.com/u/75113029?v=4?s=100" width="100px;" alt="Stefan__0"/><br /><sub><b>Stefan__0</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=SUE-GIA" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/SuyashOP-2"><img src="https://avatars.githubusercontent.com/u/104569186?v=4?s=100" width="100px;" alt="Suyash Shirtar"/><br /><sub><b>Suyash Shirtar</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=SuyashOP-2" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.29%"><a href="https://github.com/vikki9121"><img src="https://avatars.githubusercontent.com/u/111560544?v=4?s=100" width="100px;" alt="Vikki9121"/><br /><sub><b>Vikki9121</b></sub></a><br /><a href="https://github.com/Curtis-Thomas/free-api-list-with-react/commits?author=vikki9121" title="Code">💻</a></td>
    </tr>
  </tbody>
</table>

<!-- markdownlint-restore -->
<!-- prettier-ignore-end -->

<!-- ALL-CONTRIBUTORS-LIST:END -->

## License

MIT — see [`LICENSE`](./LICENSE).
