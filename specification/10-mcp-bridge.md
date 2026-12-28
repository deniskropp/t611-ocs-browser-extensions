# 10 · MCP native messaging bridge

Normative for the optional local bridge in `integrations/mcp-bridge/`. Core display remains zero-network (S-5).

## 1. Transport

- **M-1** The MCP client MUST launch `host.mjs --mcp`. That process speaks MCP JSON-RPC on stdio with newline-delimited UTF-8 messages and MUST NOT open a TCP port.
- **M-2** The browser MUST launch the same host as native messaging host `com.ocs.display`. That process speaks Chrome native messaging (32-bit native-endian length prefix + JSON) on stdio.
- **M-3** The two processes MUST relay through a user-private Unix domain socket, or a Windows named pipe. The path MUST include a profile id. The relay MUST NOT bind `127.0.0.1` or any other TCP address.
- **M-4** The native host MUST reject a caller whose origin is not pinned in the installed host manifest / bridge config.

## 2. Opt-in

- **M-5** `nativeMessaging` is an optional permission. The extension MUST NOT request it until the user enables the bridge.
- **M-6** Defaults are deny-all: `mcpBridgeEnabled` is `false`; every `mcpAllowedActions` flag is `false`; every `mcpAllowedSites` flag is `false`.
- **M-7** `ocs_status` requires the bridge switch. Every other tool requires its action flag. Tab, outline, parse, and index results MUST be filtered to opted-in sites.
- **M-8** `ocs_get_parse` is the only tool that returns section bodies. Outline and tab listing MUST NOT include message text.

## 3. Tools

| Tool | Action | Result |
|---|---|---|
| `ocs_status` | `status` | enabled, connected, allow-lists; no chat text |
| `ocs_list_tabs` | `list_tabs` | tab id, host, title, path |
| `ocs_get_outline` | `get_outline` | per-message section labels, types, depth |
| `ocs_get_parse` | `get_parse` | `ParseResult` records from spec 02 |
| `ocs_search_index` | `search_index` | IndexedDB index rows for opted-in hosts |

A native message that would exceed 1 MB MUST be refused or truncated with `truncated: true`.
