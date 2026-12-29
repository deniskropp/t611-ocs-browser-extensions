# OCS Browser Extensions — Feature Roadmap

**Project:** t611-ocs-browser-extensions  
**Version:** 1.1.0 (canonical monorepo)  
**Date:** 2026-12-28  
**Status:** v1.1.0. Spec is 1.1.0-draft. P-1 through P-9 are decided. P-3, P-6, and P-8 are ratified as shipped. Preview QA harness, D-17 bench, clean Firefox `web-ext lint`, optional hosts, Chrome Side Panel plus IndexedDB index, VS Code parser, KickLang export, host-selector probes, the C2 Playwright path, and the optional MCP native messaging bridge are in the tree. Firefox id is `ocs-display@deniskropp.github.io` (ADR 0009). Store upload is not part of this stamp.

This revision reconciles the 2026-12-19 *Future Roadmaps Research* report (baselined on v0.2.0 / `ebea089`) against `main` after Phase 3 and the v0.3 hardening pass. Items the report listed as future work that PR #3 or PR #5 already shipped are marked done. Defects stay on the list only when they are still open in current source.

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

Later hosts (Open WebUI, LibreChat, DeepSeek, Perplexity, Mistral Le Chat, TypingMind) stay behind optional permissions. See Phase 4.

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
The research report treated several of these as Phase 3–4 work still ahead of v0.2.0. They shipped on `main` in PR #3.

- Theming system aligned with OCS visual language: presets `ocs`, `mono`, `high-contrast`, `host`, persisted in `chrome.storage.local`. No Shadow DOM; prefixed classes; header text still inherits host colour.
- Nested / multi-level sections via scope paths (`⫻type/scope/sub`). Parser, highlighter, collapse/expand, and outline all use the derived nest. Only U+2AFB opens a section. Recorded in `docs/adr/0001-nested-scopes.md` (P-3).
- Copy one section or the full structured message with `⫻` markers preserved. Export Markdown or plain text with markers intact.
- Optional OCS mode overlay that re-renders a message from the parse result when in-place collapse fights the host DOM. Opt-in, Escape to close, Alt+M to toggle. Recorded in `docs/adr/0003-overlay-mode.md` (P-8).
- Per-site custom CSS injection points, stored per adapter id and applied only on the matched site.
- Section ids `ocs-<msgIndex>-<sectionIndex>-<type>` for copy and outline targeting. Recorded in `docs/adr/0002-section-ids.md` (P-6).
- Preview workbench in `apps/preview/` exercises themes, nested fixtures, copy/export, overlay, and site CSS. Chrome source lives in `extensions/chrome/`.
- Golden vectors: `node specification/tools/run-vectors.mjs` reports **64/64** checks (20 vectors, including `nested-scopes`, `nested-malformed`, `nested-legacy-normalized`).

P-3, P-6, and P-8 are implemented and documented. Formal ratification is still a maintainer decision (section 8).

### Hardening already on `main` (PR #5, 2026-12-20)
Checked against current `extensions/chrome/`, `apps/preview/`, and `.github/workflows/spec.yml`.

- **D-2 / D-16.** Streamed roots unwrap injected section markup before highlighting again. Original HTML and text are refreshed on each structural pass. `html.ocs-display-off` restores `.ocs-section` layout.
- **D-4.** Highlighter skips `select`, `form`, and nested `contenteditable`.
- **D-6.** Outline classes go through `cssType(type, known)`.
- **D-14.** Shortcuts match `event.code`. Typing guards cover `select` and bare / `plaintext-only` `contenteditable`. Preview requires Alt, wraps, and lists Alt+].
- **D-17 (observer).** Fold and copy clicks no longer retrigger a full re-scan. `nodeStartsLine()` uses a static block-tag set and calls `getComputedStyle` only for custom elements.
- **D-19.** Light-host type accents are calibrated. `contrast.test.ts` asserts WCAG AA on `#ffffff` and `#f7f7f8`. Popup chrome follows `prefers-color-scheme`. Host luminance writes `data-ocs-host`.
- **Parser totality.** `parser.ts` / `canon.ts` coerce nullish input the same way `parser.js` does.
- **CI parity.** `.github/workflows/spec.yml` runs Node 22, golden vectors, preview tests, typecheck, build, and extension syntax checks. `parser-parity.test.ts` checks every golden vector.

### Hardening and distribution (v0.3.x / v0.4.0) — done in 1.0.0
Phase 3 features and the PR #5 contract fixes are in the tree. Leftover polish, packaging, proposal decisions, store identity, and the preview QA harness landed for 1.0.0.

#### Landed after PR #5
- CSS type matching uses `[class*=" ocs-type-x-t"]`. Outline close, outline items, and the reopen button have `:focus-visible` rings. Extension CSS and outline jumps honour `prefers-reduced-motion`.
- Popup readers follow S-3 (`typeof === "boolean"`) and S-4 (`chrome.storage.onChanged`).
- Preview Gemini probe renders `<message-content>`.
- `background.js` guards `importScripts`. `icons/` (16/48/128), `PRIVACY.md`, and `scripts/pack-extension.mjs` emit Chrome/Edge and Firefox zips. Firefox zips get `background.scripts` and `browser_specific_settings.gecko` with `data_collection_permissions.required = ["none"]`. The packager default gecko id is `ocs-display@deniskropp.github.io`.

#### Landed for 1.0.0
- **D-17.** Parse + nest of 50×20 is measured in `apps/preview/src/lib/ocs/bench.test.ts`. The preview QA harness also times a 50×20 DOM parse.
- **Store identity.** Firefox id is `ocs-display@deniskropp.github.io`. Public privacy URL is the GitHub `PRIVACY.md`. `web-ext lint` is in CI. Store upload stays a separate maintainer action.
- P-1, P-4, and P-5 are accepted (ADRs 0004–0006). Spec is 1.0.0-draft.
- Preview QA harness includes fence, split, and streaming fixtures, a light/dark contrast table, D-17 timing, and an extension stylesheet view.

Obsidian-flavoured Markdown, JSON-LD export, a standalone PWA reader, and GitHub Issue handoff were in the research Phase 3 export slice. They did not ship in v0.3.0. Basic Markdown and plain-text export did. The richer export targets can follow once P-4 / P-6 are ratified.

### Phase 4 (v0.5–v1.0) — done in 1.0.0
The research report placed overlay, theme presets, and per-site CSS here. Those shipped in v0.3.0. Phase 4 scale surfaces landed in 1.0.0:

- **P-2** split inline headers (ADR 0007). L-1 is closed.
- **P-7** session fold state (ADR 0008), keyed by a hash of the header list.
- Optional hosts via `optional_host_permissions`: Open WebUI, LibreChat, DeepSeek, Perplexity, Mistral, TypingMind. The four flagship hosts stay static `host_permissions`.
- Chrome Side Panel plus IndexedDB section index, with popup search.
- VS Code extension (`integrations/vscode/`) shares the C1 parser and is checked by `run-vectors.mjs`.
- **`export:kl`** spec in `specification/09-export-kl.md`, with KickLang download in the toolbar, outline, overlay, and preview.
- Overlay polish: type filters, search, and fold-all. Overlay UX stays the ratified centered modal.

### Future / Beyond (v1.x+)
- Android browser scaffold (`apps/android/`): WebView shell, Chrome Display scripts as the core renderer, generic adapter for unmatched hosts (ADR 0012).
- Safari Web Extensions (macOS / iOS), with a `storage.session` → `storage.local` fallback if needed.
- User-authored custom site rules (`hostPattern` + selectors), stored locally, injected with on-demand optional host permissions.
- Optional Chrome Built-in AI (Summarizer / Prompt API) behind feature detection. Core display stays zero-network.
- MCP Native Messaging bridge (`integrations/mcp-bridge/`) over OS stdio. No open localhost HTTP/WS ports. Landed in 1.1.0 (ADR 0010).
- Broader Playwright C2 coverage for the remaining D-1–D-22 rules beyond host discovery, highlighting, and fold directives.
- Optional cloud connectors (Notion, Drive, Gists) behind OAuth and optional permissions, separate from N-3 display directives.
- Further accessibility, dockable outline, print styles, and additional structured formats.

## 4. Technical Architecture (High-Level)

- **Monorepo layout**
  - `specification/` — living protocol and schema notes (1.1.0-draft)
  - `extensions/chrome/` — Manifest V3 extension (v1.1.0)
  - `apps/preview/` — testing / QA app
  - `apps/android/` — Android WebView browser with OCS Display as the core
  - `integrations/` — VS Code parser share and later adapters
  - `docs/adr/` — decision records 0001–0012
- **manifest.json** (Manifest V3) under `extensions/chrome/`
- **Content scripts** — shared parser, export helpers, site adapters, highlighter + collapse + outline + overlay
- **Popup** — settings, theme, overlay opt-in, per-site CSS
- **Background service worker** — default seeding (`importScripts("shared/defaults.js")` on Chrome; `scripts/pack-extension.mjs` emits a Firefox event-page manifest)
- **Preview app** — Vite workbench in `apps/preview/` for fixtures, adapters, and the reader
- **CI** — `.github/workflows/spec.yml` runs `run-vectors.mjs`, preview tests, the C2 Playwright path, and MCP bridge tests on Node 22

## 5. Phased Roadmap

| Phase | Focus | Key Deliverables | Status |
|-------|--------|------------------|--------|
| 1 | MVP Highlighter + Outline | Manifest scaffold, parser, type-aware highlighting, outline panel | Done (v0.1.4.1) |
| 2 | Parser + Navigation polish | Collapse/expand, site adapters, settings persistence | Done (v0.2.0) |
| 3 | Polish, monorepo & Multi-site | Theming presets, nested scopes, copy/export, overlay, site CSS. Preview workbench is in `apps/preview/`. Chrome source is in the tree. ADRs 0001–0003. Vectors 64/64. | Done (v0.3.0) |
| 3.x | Display-contract hardening | D-2/D-4/D-6/D-14/D-16/D-19, parser totality, Node 22 CI, golden-vector parity for `parser.ts` | Done (PR #5) |
| 3.x / 4.0 | Remaining polish and distribution | P-1/P-4/P-5, gecko id, privacy URL, QA harness, D-17, `web-ext lint` | Done (v1.0.0) |
| 4 | Scale surfaces | P-2 split headers, P-7 fold state, optional hosts, Side Panel + IndexedDB, VS Code, `export:kl` | Done (v1.0.0) |
| 5 | Ecosystem | MCP Native Messaging landed in 1.1.0. Host-selector probes and the C2 Playwright path landed the same day. Safari, custom site rules, optional Built-in AI, and broader C2 remain | Partial (v1.1.0) |

## 6. Non-Functional Requirements

- Minimal performance impact (MutationObserver + throttled parsing)
- No interference with host page functionality
- Clear visual distinction without breaking existing chat styles
- Easy to extend with new site adapters or integrations
- User control (opt-in, per-site, easy disable)
- Clear separation of concerns in the monorepo
- Zero-build extension sources until a later packaging decision says otherwise

## 7. Decisions (resolved in v0.2.0 and v0.3.0)

- Headers use a left bar and type colour. Unknown types stay dim and are omitted from the outline unless asked for.
- Injected UI does not use Shadow DOM so type colour can inherit host text colour. Prefixed classes limit collisions.
- Preferences stay in `chrome.storage.local`.
- Character policy follows t333 canon: only U+2AFB opens a section.
- Multi-level scopes are a display grammar extension (P-3). Sections stay flat; nest depth is derived. Implemented in v0.3.0 (ADR 0001) and ratified for 1.0.0.
- Section ids are positional `ocs-<msgIndex>-<sectionIndex>-<type>` (P-6, ADR 0002); awaiting ratification.
- Overlay mode is opt-in (P-8, ADR 0003). In-place rendering remains the default. Shipped UX is a centered modal; awaiting ratification.
- Light-host type accents use a calibrated palette selected by `data-ocs-host` (D-19, PR #5).

## 8. Decisions recorded for 1.0.0

1. **P-1** accepted. Fences and `pre`/`code` never open a section (ADR 0004). Spec is 1.0.0-draft.
2. **P-6** ratified as shipped positional ids (ADR 0002).
3. Zero-build vanilla JS plus the Node packager stays the 1.0.0 build strategy.
4. Four flagship hosts stay static. Optional hosts use `optional_host_permissions` and `scripting`. Fold state uses `chrome.storage.session`. `storage.sync` stays off.
5. Dual palettes stay. Overlay stays the centered modal, with search, type filters, and fold-all.
6. Firefox id is `ocs-display@deniskropp.github.io`. Privacy URL is the GitHub `PRIVACY.md`. Optional hosts include Open WebUI, LibreChat, DeepSeek, Perplexity, Mistral, and TypingMind.
7. **P-3** ratified as shipped nest rules (ADR 0001).
8. Core display stays zero-network. `known` stays type-only. `export:kl` is specified and downloadable. **P-9** accepted: `fold` and `version` are normative (ADR 0011). Spec is 1.1.0-draft. The optional MCP native messaging bridge landed in 1.1.0 (ADR 0010).
9. **P-4** and **P-5** accepted (ADRs 0005–0006).

## 9. Next Immediate Actions

1. Run `node specification/tools/run-vectors.mjs` after any parser change. Spec is 1.1.0-draft. Current result: 76/76.
2. After an adapter change, run `cd apps/preview && npm test && npm run test:c2`. Host fixtures live in `apps/preview/fixtures/hosts/`.
3. Local zips: `node scripts/pack-extension.mjs`. Firefox lint: `node scripts/lint-extension.mjs`.
4. Store upload stays a maintainer action with explicit consent. Safari, custom site rules, and Built-in AI stay on the v1.x list. The MCP native messaging bridge shipped in 1.1.0.

Chrome source migration landed 2026-12-05 from `deniskropp/t611` at `8434c41`. `parser.js` was already that file and was left in place. The preview workbench landed the same day from t611-app `d59fdf9`. Phase 3 landed 2026-12-19 in this monorepo (PR #3, merge `cffaa74`). Display-contract hardening landed 2026-12-20 (PR #5, `0da3ad7`). Grok message-container selectors were updated on 2026-12-22. Overlay folded-section hover preview landed on 2026-12-28. P-9, host-selector probes, and the C2 Playwright path landed the same day. The optional MCP native messaging bridge landed in PR #6. This roadmap was reconciled against that tree on 2026-12-28.

---

*This roadmap is living. Update as implementation reveals constraints or new opportunities.*
