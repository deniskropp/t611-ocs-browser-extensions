# OCS Browser Extensions — Feature Roadmap

**Project:** t611-ocs-browser-extensions  
**Version:** 0.2.0 (canonical monorepo)  
**Date:** 2026-12-05  
**Status:** Phase 2 source is in `extensions/chrome/`. Preview workbench is in `apps/preview/`.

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

### Enhanced (Phase 3)
- Theming system aligned with OCS visual language, beyond the type colours
- Support for nested or multi-level sections
- Export structured message (Markdown / plain text with section markers)
- Copy section or full message with preserved structure
- Optional “OCS mode” overlay that re-renders the message in a cleaner Space layout
- Per-site custom CSS injection points
- Preview workbench in `apps/preview/`. Chrome source lives in `extensions/chrome/`.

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
- **manifest.json** (Manifest V3) under `extensions/chrome/`
- **Content scripts** — shared parser, site adapters, highlighter + collapse + outline
- **Popup** — settings
- **Background service worker** — default seeding
- **Preview app** — Vite workbench in `apps/preview/` for fixtures, adapters, and the reader

## 5. Phased Roadmap

| Phase | Focus                          | Key Deliverables                          | Status     |
|-------|--------------------------------|-------------------------------------------|------------|
| 1     | MVP Highlighter + Outline      | Manifest scaffold, parser, type-aware highlighting, outline panel | Done (v0.1.4.1) |
| 2     | Parser + Navigation polish     | Collapse/expand, site adapters, settings persistence | Done (v0.2.0) |
| 3     | Polish, monorepo & Multi-site  | Theming depth, export, overlay. Preview workbench is in `apps/preview/`. Chrome source is in the tree. | Next |
| 4     | Advanced Features & Integrations | Extensibility, other platforms, OCS tooling hooks | Later |

## 6. Non-Functional Requirements

- Minimal performance impact (MutationObserver + throttled parsing)
- No interference with host page functionality
- Clear visual distinction without breaking existing chat styles
- Easy to extend with new site adapters or integrations
- User control (opt-in, per-site, easy disable)
- Clear separation of concerns in the monorepo

## 7. Decisions (resolved in v0.2.0)

- Headers use a left bar and type colour. Unknown types stay dim and are omitted from the outline unless asked for.
- Injected UI does not use Shadow DOM so type colour can inherit host text colour. Prefixed classes limit collisions.
- Preferences stay in `chrome.storage.local`.
- Character policy follows t333 canon: only U+2AFB opens a section.

## 8. Next Immediate Actions

1. Deeper theming aligned with the OCS visual language.
2. Export a structured message, and copy one section with its marker intact.
3. Optional overlay that re-renders the message when in-place collapse fights the host DOM.
4. Ratify or reject the proposals in `specification/08-proposals.md` (spec 0.3.0-draft is populated; run `node specification/tools/run-vectors.mjs`).

Chrome source migration landed 2026-12-05 from `deniskropp/t611` at `8434c41`. `parser.js` was already that file and was left in place. The preview workbench landed the same day from t611-app `d59fdf9`.

---

*This roadmap is living. Update as implementation reveals constraints or new opportunities.*
