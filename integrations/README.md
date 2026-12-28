# Integrations

Cross-platform adapters, export targets, and other extensions beyond the primary Chrome extension.

- `vscode/` — editor command that shares the C1 parser with `extensions/chrome`.
- `mcp-bridge/` — optional MCP native messaging bridge. OS stdio plus a local socket; no TCP ports. Deny-all until the user opts in.
- `../apps/android/` — Android WebView browser. OCS Display is the core renderer; Chrome content scripts are copied in at build time.

## Planned / Possible

- Additional browsers (Firefox, Edge, Safari)
- VS Code / editor integrations
- Desktop overlay or companion app
- Export connectors (Notion, Google Drive, Markdown, KickLang emission)
- Additional MCP tools beyond the shipped Display bridge

Contributions and specifications welcome under the monorepo conventions.
