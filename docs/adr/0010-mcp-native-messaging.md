# ADR 0010 · MCP native messaging bridge

**Status:** accepted  
**Date:** 2026-12-28

## Context

OCS Node clients (Cursor, Claude Code, other MCP hosts) need live Display state: open tabs, outlines, `ParseResult` records, and the local section index. A localhost HTTP or WebSocket server would expose a port on the machine. Chrome Native Messaging already gives an extension a stdio channel to a user-installed host, and MCP clients already launch stdio servers.

Those two stdio owners cannot be the same process. Chrome launches the native messaging host; the MCP client launches the MCP server.

## Decision

- Ship `integrations/mcp-bridge/` as a dual-mode Node host.
- Chrome launches `host.mjs` as native messaging host `com.ocs.display`. That process speaks length-prefixed JSON on stdio and listens on a user-private Unix socket or Windows named pipe.
- MCP clients launch `host.mjs --mcp`. That process speaks newline-delimited MCP JSON-RPC on stdio and relays tool calls to the socket.
- No `127.0.0.1` HTTP or WebSocket ports.
- `nativeMessaging` is an optional permission. The bridge, every action, and every site start denied.
- The native host manifest pins `allowed_origins` / `allowed_extensions` to the installed extension id.
- Profile id scopes the socket path so two browser profiles do not share a relay.
- Core display stays zero-network.

## Consequences

Users install the host once with `node integrations/mcp-bridge/install.mjs --extension-id <id>`, then opt in from the popup. MCP tools return chat text only after `get_parse` and the matching site are enabled. Spec 1.1.0-draft records the settings keys and bridge rules.
