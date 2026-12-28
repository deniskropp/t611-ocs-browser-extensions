# Chrome Extension

Manifest V3 browser extension for detecting and enhancing OCS Space-format content.

Migrated from [deniskropp/t611](https://github.com/deniskropp/t611). Current version: **1.1.0**.

Phase 3 adds theme presets, nested scope paths, copy/export, an opt-in OCS mode overlay, and per-site CSS. Settings stay in `chrome.storage.local`. Only U+2AFB opens a section. Version 1.1.0 adds an optional MCP bridge; install it from [`integrations/mcp-bridge/`](../../integrations/mcp-bridge/README.md).

Package Chrome/Edge and Firefox zips with `node scripts/pack-extension.mjs` from the repo root. Privacy notes are in [`PRIVACY.md`](../../PRIVACY.md).

## Load unpacked

1. Open `chrome://extensions`
2. Enable Developer mode
3. Load unpacked and select this directory (`extensions/chrome/`)
4. Reload the extension after changes, then refresh AI chat tabs

See the root README and ROADMAP for full status and feature list.
