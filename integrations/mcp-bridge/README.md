# OCS/Display MCP bridge

Local MCP server for live Display state. Transport is OS native messaging plus a user-private socket. The bridge opens no localhost HTTP, WebSocket, or TCP ports.

## Install the native host

1. Load the unpacked extension and copy its id from `chrome://extensions`.
2. From the repo root:

```bash
node integrations/mcp-bridge/install.mjs --extension-id <chrome-extension-id>
```

3. Reload the extension.
4. Open the popup, enable **Enable local MCP bridge**, grant native messaging, then opt in the actions and sites you want to expose.

The installer writes user-level native messaging manifests for Chrome, Chromium, Edge, and Firefox, pins the extension id, and stores bridge config under the user config directory.

If Chrome was started with `--user-data-dir`, copy `com.ocs.display.json` into `<user-data-dir>/NativeMessagingHosts/` as well. Chrome looks there instead of the default profile path.

The permission prompt can close the popup. The enable switch is saved before the prompt, so Allow is enough; reopen the popup to confirm the host connected.

## MCP client config

```json
{
  "mcpServers": {
    "ocs-display": {
      "command": "node",
      "args": ["integrations/mcp-bridge/host.mjs", "--mcp"]
    }
  }
}
```

Use an absolute path to `host.mjs` if the client does not start in the repo root.

## Tools

| Tool | Returns |
|---|---|
| `ocs_status` | Bridge switch, connection, allow-lists |
| `ocs_list_tabs` | Opted-in tabs |
| `ocs_get_outline` | Section labels for one tab |
| `ocs_get_parse` | `ParseResult` records, including bodies |
| `ocs_search_index` | Local section index rows |

Every tool is denied until the matching popup switch is on. Chat text leaves the page only through `ocs_get_parse` after that opt-in.

## Tests

```bash
node --test integrations/mcp-bridge/*.test.mjs
```
