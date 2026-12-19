# OCS Browser Extensions — Feature Roadmap

**Project:** t611-ocs-browser-extensions  
**Version:** 0.3.0 (canonical monorepo)  
**Date:** 2026-12-19  
**Status:** Phase 3 source is in `extensions/chrome/`. Preview workbench is in `apps/preview/`.

## 1. Purpose

A Manifest V3 browser extension (and supporting monorepo) that detects structured chat messages across multiple AI platforms, highlights OCS Space-format section headers (lines beginning with `⫻`, U+2AFB), and progressively enables richer visual rendering, navigation, and interaction with OCS-structured content.

Primary value: make long, multi-section OCS responses (and any similarly structured AI output) easier to scan, navigate, and work with inside existing chat UIs.

This monorepo also hosts specification development, a preview/testing app, and integration points.

## 2. Target Platforms (Initial)

- Grok / xAI chat interfaces (`grok.com`, `grok.x.ai`)
- ChatGPT (`chatgpt.com`)
- Claude (`claude.ai`)
- Gemini (`gemini.google.com`)

Approach: content scripts with a shared core parser + thin site adapters for DOM selectors and message containers. The innermost matching container wins.

## 3. Feature Tiers

### MVP (Phase 1) — done in v0.1.4.1 (t611)
- Detect chat message containers on supported sites
- Parse message text for lines starting with `⫻` (U+2AFB) (section headers)
- Visually highlight section headers (type-aware CSS classes)
- Floating outline panel with click-to-jump (type-coloured)
- Basic on/off toggle via extension popup + chrome.storage
- Manifest V3 content-script injection on major chat domains
- Known-type filter to reduce prose false positives
- Debounced MutationObserver for dynamic chats

### Core (Phase 2) — done in v0.2.0 (t611)
- Full section parser (header + body, type / scope / value)
- Collapse/expand individual sections
- Persistent user settings (highlight, fold-by-default, legacy normalisation, unknown types, per-site)
- Site adapters for Grok, ChatGPT, Claude, and Gemini
- Keyboard shortcuts for navigation and folding (Alt+J / Alt+K / Alt+[ / Alt+] / Alt+O)
- Persist outline open/closed state, with a reopen button

### Enhanced (Phase 3) — done in v0.3.0
- Theming system aligned with OCS visual language: presets `ocs`, `mono`, `high-contrast`, `host`, persisted in `chrome.storage.local`. No Shadow DOM; prefixed classes; header text still inherits host colour.
- Nested / multi-level sections via scope paths (`⫻type/scope/sub`). Parser, highlighter, collapse/expand, and outline all use the derived nest. Only U+2AFB opens a section.
- Copy one section or the full structured message with `⫻` markers preserved. Export Markdown or plain text with markers intact.
- Optional OCS mode overlay that re-renders a message from the parse result when in-place collapse fights the host DOM. Opt-in, Escape to close, Alt+M to toggle.
- Per-site custom CSS injection points, stored per adapter id and applied only on the matched site.
- Preview workbench in `apps/preview/` exercises themes, nested fixtures, copy/export, overlay, and site CSS. Chrome source lives in `extensions/chrome/`.

### Future / Beyond
- AI-assisted section summarization or extraction
- Annotation / bookmarking of specific sections
- Cross-tab or cross-session section index
- Integration with OCS tools or external workflows (export to Notion, Drive, etc.)
- Support for other structured formats (headings, code blocks, custom delimiters)
- Accessibility improvements (ARIA, high-contrast, screen-reader friendly outlines)
- Additional browser targets and integrations

## 4. Technical Architecture (High-Level)

- **Monorepo layout**
  - `specification/` — living protocol and schema notes
  - `extensions/chrome/` — Manifest V3 extension
  - `apps/preview/` — testing / QA app
  - `integrations/` — cross-platform adapters
  - `docs/adr/` — decision records for Phase 3 proposals
- **manifest.json** (Manifest V3) under `extensions/chrome/`
- **Content scripts** — shared parser, export helpers, site adapters, highlighter + collapse + outline + overlay
- **Popup** — settings, theme, overlay opt-in, per-site CSS
- **Background service worker** — default seeding
- **Preview app** — Vite workbench in `apps/preview/` for fixtures, adapters, and the reader

## 5. Phased Roadmap

| Phase | Focus                          | Key Deliverables                          | Status     |
|-------|--------------------------------|-------------------------------------------|------------|
| 1     | MVP Highlighter + Outline      | Manifest scaffold, parser, type-aware highlighting, outline panel | Done (v0.1.4.1) |
| 2     | Parser + Navigation polish     | Collapse/expand, site adapters, settings persistence | Done (v0.2.0) |
| 3     | Polish, monorepo & Multi-site  | Theming depth, nested scopes, export, overlay, site CSS. Preview workbench is in `apps/preview/`. Chrome source is in the tree. | Done (v0.3.0) |
| 4     | Advanced Features & Integrations | Extensibility, other platforms, OCS tooling hooks | Later |

## 6. Non-Functional Requirements

- Minimal performance impact (MutationObserver + throttled parsing)
- No interference with host page functionality
- Clear visual distinction without breaking existing chat styles
- Easy to extend with new site adapters or integrations
- User control (opt-in, per-site, easy disable)
- Clear separation of concerns in the monorepo

## 7. Decisions (resolved in v0.2.0 and v0.3.0)

- Headers use a left bar and type colour. Unknown types stay dim and are omitted from the outline unless asked for.
- Injected UI does not use Shadow DOM so type colour can inherit host text colour. Prefixed classes limit collisions.
- Preferences stay in `chrome.storage.local`.
- Character policy follows t333 canon: only U+2AFB opens a section.
- Multi-level scopes are a display grammar extension (P-3). Sections stay flat; nest depth is derived.
- Overlay mode is opt-in (P-8). In-place rendering remains the default.

## 8. Next Immediate Actions

1. Ratify or reject the remaining proposals in `specification/08-proposals.md` (P-1, P-2, P-4, P-5, P-7, P-9) and formally ratify the Phase 3 implementations of P-3, P-6, and P-8.
2. Run `node specification/tools/run-vectors.mjs` after any parser change. Spec is 0.4.0-draft.
3. Phase 4: annotations, cross-session indexes, and OCS tooling export targets.

Chrome source migration landed 2026-12-05 from `deniskropp/t611` at `8434c41`. `parser.js` was already that file and was left in place. The preview workbench landed the same day from t611-app `d59fdf9`. Phase 3 landed 2026-12-19 in this monorepo.

---

*This roadmap is living. Update as implementation reveals constraints or new opportunities.*
