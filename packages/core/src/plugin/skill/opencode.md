# DAK

This is an index of core DAK concepts. Before answering a question or
editing config, fetch the linked page at <https://opencode.ai/docs/> and use it
as the source of truth. Follow links from that page for detail, or fetch
<https://opencode.ai/docs/llms.txt> to find the right page.

## Version policy

Answer for DAK V2. Use <https://opencode.ai/docs/> for V2, and do not use
web search when the V2 docs cover the question. Consult
<https://opencode.ai/v1/docs/> (V1) only when the user asks about V1 or as
migration input, and still produce V2 output unless they ask for V1.
<https://opencode.ai/config.json> still accepts deprecated V1 fields; never
recommend fields it marks deprecated. If V2 docs are missing or contradictory,
say so instead of falling back to V1.

## [CLI](https://opencode.ai/docs/cli)

Terminal and TUI preferences (`run`, `mini`, themes, input, sessions, tabs,
diffs, alerts, keybindings, terminal plugins, debugging) live in global
`~/.config/dak/cli.json` (or `$XDG_CONFIG_HOME/dak/cli.json`).
There is no project-local CLI config. `DAK_CLI_CONFIG_CONTENT` merges
inline JSON over it. Most settings are also under `Ctrl+P` → **Open settings**.

- [CLI settings](https://opencode.ai/docs/cli/config): terminal-only settings;
  do not put these in `dak.json(c)`.
- [Keybinds](https://opencode.ai/docs/cli/keybinds): configured under
  `keybinds` in `cli.json` (`keybinds.leader` for the leader key,
  `leader.timeout` for timing; values can be a string, string array, or object
  with `preventDefault`; disable with `"none"` or `false`). Never guess
  command IDs, defaults, or key syntax.

## [DAK configuration](https://opencode.ai/docs/config)

Server and project configuration uses JSON or JSONC with the published schema:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
}
```

Global config lives at `~/.config/dak/dak.json(c)`. Project config
lives in any directory as `dak.json(c)` or `.dak/dak.json(c)`.
Discovery walks from the filesystem root down to the current Location directory,
merging direct `dak.json(c)` files first, then `.dak/dak.json(c)`
files — so any `.dak` config overrides any direct config, and both
override global config.

Common fields: `model`, `default_agent`, `permissions`, `agents`,
`commands`, `plugins`, `providers`, `mcp`, `skills`, `instructions`,
`references`, `formatter`, `lsp`.

Config changes apply live without a restart; DAK watches config files and
reloads agents, commands, skills, MCP servers, and plugins on save (and the TUI
watches `cli.json`). Use `/reload` to force a full reload. Don't tell the
user to restart DAK after editing config.

Preserve unrelated settings when editing, never guess field shapes, and keep
`$schema` in examples without fetching it as a V2 reference.

## [MCP servers](https://opencode.ai/docs/mcp-servers)

Configured under `mcp.servers`. Prefer the CLI so unrelated config is
preserved; pass `--global` unless the user wants project-local config:

```sh
dak mcp add <name> --global --url <remote-url>
dak mcp list
```

Remote servers use OAuth by default. If `mcp list` shows a server needs auth,
tell the user to run `/mcps`, select it, and sign in. Do not run
`dak mcp auth` through the shell tool (its interactive auth link can be
hidden). Report the server as awaiting sign-in until status confirms connected.

Do not ask for or store an API key when OAuth is supported. For header-based
auth, use `{env:MCP_API_KEY}` instead of inline secrets.

## [V1 to V2 migration](https://opencode.ai/docs/migrate-v1)

DAK reads only the DAK config names: V1 `opencode.json(c)` files and
`.opencode/` definitions are not picked up, so converting them to the V2 DAK
names (`dak.json(c)`, `.dak/`) is required, not optional. Only the
server API and plugin API have breaking changes beyond the rename.
When asked to migrate, inspect the full config, preserve behavior
and unrelated settings, and for plugins also follow the
[plugins guide](https://opencode.ai/docs/build/plugins). If non-API V1
functionality fails in V2, use the `report` skill to file a compatibility bug.

## [Plugins](https://opencode.ai/docs/build/plugins)

Covers hooks, transforms, tools, plugin context, and package entrypoints. Also
see [CLI plugins](https://opencode.ai/docs/build/plugins/cli) for TUI
extensions and [RPC](https://opencode.ai/docs/build/plugins/rpc) for custom
methods and events shared across plugins or clients.

## [Service](https://opencode.ai/docs/troubleshooting#check-the-background-service)

Clients such as the TUI connect to a shared background service that owns
sessions, config, plugins, permissions, and tool execution. It starts
automatically; only restart it if stuck or unhealthy, not for config changes:

```sh
dak service restart
dak service status
```

## [API](https://opencode.ai/docs/build/api)

The server exposes an HTTP API described at `/openapi.json` (and published at
<https://opencode.ai/docs/openapi.json>).

Use your built-in tools first (including `tools.opencode.*` and other Code Mode
namespaces in `search(...)`). Only fall back to `dak api` for things they
do not cover; it handles service discovery and auth and accepts either
`<method> <path>` or an OpenAPI operation ID:

```sh
dak api get /api/info
dak api post /api/example --data '{"key":"value"}'
dak api get /api/example --header 'X-Example:value'
```

Request bodies default to `Content-Type: application/json`. When connected to
an explicit server, reuse its configured server and auth context.

## [Client](https://opencode.ai/docs/build/client)

`@dak/client` is the generated TypeScript HTTP client. The default
entrypoint exposes Promise-based resource clients and async iterables for
streams; `@dak/client/effect` exposes typed Effects, Streams, decoded
schemas, and a `Service` API for managing the local background service from
Node.

## [SDK](https://opencode.ai/docs/build/sdk)

Embeds DAK in-process without an HTTP listener. See the
[Effect SDK](https://opencode.ai/docs/build/sdk/effect) and
[Cloudflare Durable Objects SDK](https://opencode.ai/docs/build/sdk/cloudflare)
guides.

## [Troubleshooting](https://opencode.ai/docs/troubleshooting)

First determine whether the problem is in the client, shared server, or one
project:

- Check `dak service status` and `dak api get /api/info`.
- Run `dak --standalone` (private server) to isolate shared-service issues.
- Inspect `~/.local/share/dak/log/dak.log` (`role=cli` for client
  startup, `role=server` for sessions, providers, plugins, permissions, tools).
- Reproduce once with `DAK_LOG_LEVEL=DEBUG` when normal logs aren't enough.
- Do not delete or edit the database, service registration, or service config
  while diagnosing; back up persistent data before inspecting externally.
- Redact API keys, auth headers, prompts, file contents, and other sensitive
  data before sharing diagnostics.
