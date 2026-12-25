---
title: "MCP Server"
---

Latina Dev runs a public, read-only [Model Context Protocol](https://modelcontextprotocol.io) server at **`https://latina.dev/mcp`**. It lets AI assistants like Claude, ChatGPT, Cursor and VS Code search the directory of Latina software engineers and the resources on [latina.dev/resources](https://latina.dev/resources), then link people to the right profile or community.

No sign-in or API key is needed. It only returns what is already public on latina.dev.

## Tools

| Tool                       | What it does                                                                                                                                                                       |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `search_members`           | Find Latina engineers by keywords (name, title and company or school, location, countries of heritage, bio) and filter by level, country, or what they are open to                 |
| `get_member`               | Get one member's full public profile by slug, e.g. `frances-coronel`                                                                                                               |
| `search_resources`         | Find communities, student programs, scholarships, job boards, conferences, founder support, podcasts, newsletters and reports by keyword, category, type, career stage or audience |
| `list_resource_categories` | List the resource categories, career stages and types, with how many resources each has and the page that lists them                                                               |
| `search_ergs`              | Find Latinx employee resource groups (ERGs) by company or group name, each with a public source, plus the guide on making ERG work count toward promotion                          |
| `search_questions`         | Find career questions members asked and answered in the Latina Dev Slack, with every answer and who gave it                                                                        |
| `search_writing`           | Find blog posts members published on their own sites, by keyword or by member slug, newest first, each linking to the post and the author's profile                                |

The server also offers three MCP resources for assistants that load context instead of calling tools: `https://latina.dev/resources.md`, every resource in one Markdown document, `https://latina.dev/ergs.md`, every ERG, and `https://latina.dev/questions.md`, every answered community question.

Every keyword in a query must match. Matching ignores case and accents, so `mexico` finds `México`.

## Add it to your assistant

There is a step-by-step version of this section for non-developers at [latina.dev/use-with-ai](https://latina.dev/use-with-ai). Custom connectors depend on your plan: every Claude plan can add them (Free allows one), and ChatGPT offers them on Business, Enterprise and Edu, where an admin or owner may need to add the server.

**Claude (claude.ai and the desktop app):** go to Customize → Connectors → Add custom connector, name it Latina Dev, paste `https://latina.dev/mcp` and choose No sign-in if asked.

**Claude Code:**

```bash
claude mcp add --transport http latina-dev https://latina.dev/mcp
```

**ChatGPT (web):** go to Plugins → + → Add custom MCP server, paste `https://latina.dev/mcp`, choose No authentication, accept the warning, select Create as a plugin and install it. In a chat, type `@` and pick Latina Dev. These menu names follow [OpenAI's guide](https://help.openai.com/en/articles/12584461-developer-mode-and-mcp-apps-in-chatgpt) and may differ on your plan.

**Cursor** (`.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "latina-dev": { "url": "https://latina.dev/mcp" }
  }
}
```

**VS Code** (`.vscode/mcp.json`):

```json
{
  "servers": {
    "latina-dev": { "type": "http", "url": "https://latina.dev/mcp" }
  }
}
```

Then ask something like "Find Latina engineering leaders open to mentoring" or "What scholarships are there for Latina college students in computer science?" or "I'm a Latina engineer moving into management, what should I join?"

## How it works

- The server uses the Streamable HTTP transport in stateless mode, so each request is handled on its own. It is a Next.js route handler at `app/mcp/route.ts`, built with the official [TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk).
- Tools are defined in `lib/mcp/server.ts`, and the search logic is in `lib/mcp/directory.ts`.
- Member data comes from `data/members`, the same files as the site and [`/members.json`](/pages/members-feed). Resources come from `data/resources`. Both update whenever the site is redeployed.
- Results include each member's public profile fields and profile URL.

## Listings

The server is listed in the [official MCP Registry](https://registry.modelcontextprotocol.io) as `io.github.Latina-Dev/latina-dev`, from `server.json` at the root of the repo. The `Publish to MCP Registry` workflow publishes it whenever `server.json` changes on `main`. Bump `version` in `server.json` with every change, because the registry won't accept the same version twice.

See the [privacy policy](https://latina.dev/privacy) for what the server and site collect.

## Try it locally

Run `npm run dev`, then open the [MCP Inspector](https://github.com/modelcontextprotocol/inspector) and connect to `http://localhost:3000/mcp` with the Streamable HTTP transport:

```bash
npx @modelcontextprotocol/inspector
```
