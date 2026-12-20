# OCS Browser Extensions — Feature Roadmap

**Project:** t611-ocs-browser-extensions  
**Version:** 0.3.0 (canonical monorepo)  
**Date:** 2026-12-20  
**Status:** Phase 3 source is in `extensions/chrome/` (v0.3.0, PR #3). Preview workbench is in `apps/preview/`. Spec is 0.4.0-draft. Next slice is hardening and store distribution (v0.3.x / v0.4.0).

This revision reconciles the 2026-12-19 *Future Roadmaps Research* report (baselined on v0.2.0 / `ebea089`) against `main` after Phase 3. Items the report listed as future work that PR #3 already shipped are marked done. Defects stay on the list only when they are still open in current source.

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

### Hardening and distribution (v0.3.x / v0.4.0) — next
Phase 3 features are in the tree. The remaining work is to close shipped contract gaps, put preview tests on the same CI path as the vectors, ratify the next proposals, and make a store-ready package without adding a bundler.

#### Still-open defects on `main`
Checked against current `extensions/chrome/`, `apps/preview/`, and `.github/workflows/spec.yml`.

- **D-2 / D-16.** `processRoot` still re-highlights an already-sectionized root when `textContent` changes, and still restores the first saved HTML on a later settings generation. Streaming can leave later chunks unsectionized, and a toggle can revert the message to the first snapshot. `html.ocs-display-off` still leaves `.ocs-section { display: block; margin: … }` in place (only `margin-left` is reset).
- **D-4.** Adapter discovery already skips `select` and `form`. The highlighter skip list is still `textarea, input` and does not skip `select`, `form`, or nested `contenteditable`.
- **D-6.** `updateOutline` still builds `ocs-type-${type}` without `cssType(type, known)`.
- **D-14.** Keyboard matching still mixes `event.key` and `event.code`. Focus guards still use `[contenteditable='true']` only (same in adapters). Extension Alt+J / Alt+K now wrap. Preview still binds bare `J` / `K` without Alt and does not wrap. The preview footer now lists Alt+].
- **D-17.** Fold and copy clicks no longer retrigger a full re-scan: the observer ignores `.ocs-collapse-btn` and `.ocs-copy-btn`. `nodeStartsLine()` still calls `getComputedStyle` per marker text node. The 50×20 / &lt;16 ms budget is still unmeasured. Preview is still a workbench, not a QA harness.
- **D-19.** Default type hex colours are unchanged. Every chromatic accent still fails 3:1 non-text contrast on `#ffffff` (`team`/`layer` 1.54:1 through `data` 2.54:1). Only `end`/`unknown` (`#8b949e`, 3.08:1) clears 3:1. `.ocs-flash` is 1.95:1 on white. Popup chrome is still hardcoded dark. Theme presets do not ship a calibrated light palette.
- **`parser.ts` / `canon.ts` totality.** `parseOcsMessage` accepts `null` via `??`. `parseHeaderLine(null)` and `isKnownType(null)` still throw. `parser.js` coerces with `String(...)`.
- **CI / preview parity.** `.github/workflows/spec.yml` still runs Node 20 and `run-vectors.mjs` only. Preview unit tests pass locally (**15/15**, four suites) and are not in CI. `parser-parity.test.ts` still checks the four fixtures, not the 20 golden vectors.

Related polish that is still open, without a research defect id: `.ocs-type-plan` is still duplicated; `[class*="ocs-type-x-t"]` is still a substring match; `.ocs-outline-close` and `.ocs-outline-item` still drop focus rings; extension CSS has no `prefers-reduced-motion` guard; `popup.js` still uses `!!merged[key]` and has no `chrome.storage.onChanged` live sync.

#### Already fixed or superseded by PR #3
Do not reopen these as if `main` were still v0.2.0.

- `docs/adr/` exists (0001–0003) for P-3, P-6, and P-8.
- Vector baseline is 64/64, not 55/55.
- Copy/export, overlay, theme presets, nested scopes, and per-site CSS shipped.
- `content.js` and `overlay.js` call `parseOcsMessage()` for copy, export, and OCS mode. In-place highlighting still uses `parseHeaderLine`.
- `data-ocs-processed` is read by `activeRoot()`.
- Focus rings exist on collapse, copy, toolbar, outline actions, and overlay controls.
- Adapter discovery already excluded `select` and `form` at v0.2.0; PR #3 also excludes overlay and toast.

#### Remaining hardening deliverables
- Fix the still-open defects above, including fresh original snapshots on stream (D-2 / D-16) and dual light/dark tokens for D-19.
- CI parity: Node 22, `apps/preview` tests, and `parser.ts` checked against the golden vectors (not only the four fixtures). Keep the extension zero-build.
- Ratify or reject **P-1** (code fences / `<pre>`/`<code>`), **P-4** (escape lint), and **P-5** (legacy discovery when `normalizeLegacy` is on).
- Firefox MV3: guard `importScripts`, add `background.scripts` or a generated Firefox manifest, and `browser_specific_settings.gecko` including `data_collection_permissions`.
- Store package: `icons/` (16/48/128), `PRIVACY.md`, and a small Node packager that emits Chrome/Edge and Firefox zips. Stay zero-build.
- Preview QA harness: P-1 / P-2 / streaming fixtures, light/dark host contrast table, D-17 timing, and a view that exercises the extension stylesheet.

Obsidian-flavoured Markdown, JSON-LD export, a standalone PWA reader, and GitHub Issue handoff were in the research Phase 3 export slice. They did not ship in v0.3.0. Basic Markdown and plain-text export did. The richer export targets can follow once P-4 / P-6 are ratified.

### Phase 4 (v0.5–v1.0) — Scale surfaces
The research report placed overlay, theme presets, and per-site CSS here. Those shipped in v0.3.0. Phase 4 keeps the items that are still ahead:

- **P-2** split inline headers (`L-1`): reconstruct the logical line across `<strong>`, `<code>`, and `<a>` before matching.
- **P-7** session fold state in `chrome.storage.session`, keyed so folds survive re-render. Depends on the ratified P-6 id scheme.
- Tiered `optional_host_permissions` for Tier 1–2 AI hosts (Open WebUI, LibreChat, DeepSeek, Perplexity, Mistral Le Chat, TypingMind). Keep the four flagship hosts as static `host_permissions`.
- Chrome Side Panel plus an IndexedDB index for cross-tab / cross-session section lookup, bookmarks, and search.
- VS Code extension (`integrations/vscode/`) sharing the C1 parser verified by `run-vectors.mjs`.
- **`export:kl`** KickLang emission spec for `⫻x-t611/export:kl` before any KickLang export UI.
- Overlay polish that v0.3.0 did not include: type filters, search/jump, fold-all, and a documented choice among the shipped centered modal, a side drawer, or the browser Side Panel.

### Future / Beyond (v1.x+)
- Safari Web Extensions (macOS / iOS), with a `storage.session` → `storage.local` fallback if needed.
- User-authored custom site rules (`hostPattern` + selectors), stored locally, injected with on-demand optional host permissions.
- Optional Chrome Built-in AI (Summarizer / Prompt API) behind feature detection. Core display stays zero-network.
- MCP Native Messaging bridge (`integrations/mcp-bridge/`) over OS stdio. No open localhost HTTP/WS ports.
- Playwright C2 conformance against saved host DOM fixtures (D-1–D-22, A-1–A-7, D-17).
- Optional cloud connectors (Notion, Drive, Gists) behind OAuth and optional permissions, separate from N-3 display directives.
- Further accessibility, dockable outline, print styles, and additional structured formats.

## 4. Technical Architecture (High-Level)

- **Monorepo layout**
  - `specification/` — living protocol and schema notes (0.4.0-draft)
  - `extensions/chrome/` — Manifest V3 extension (v0.3.0)
  - `apps/preview/` — testing / QA app
  - `integrations/` — cross-platform adapters (placeholder)
  - `docs/adr/` — decision records for Phase 3 proposals (0001–0003; P-3, P-6, P-8)
- **manifest.json** (Manifest V3) under `extensions/chrome/`
- **Content scripts** — shared parser, export helpers, site adapters, highlighter + collapse + outline + overlay
- **Popup** — settings, theme, overlay opt-in, per-site CSS
- **Background service worker** — default seeding (`importScripts("shared/defaults.js")`; Firefox MV3 still blocked)
- **Preview app** — Vite workbench in `apps/preview/` for fixtures, adapters, and the reader
- **CI** — `.github/workflows/spec.yml` runs `run-vectors.mjs` on Node 20

## 5. Phased Roadmap

| Phase | Focus | Key Deliverables | Status |
|-------|--------|------------------|--------|
| 1 | MVP Highlighter + Outline | Manifest scaffold, parser, type-aware highlighting, outline panel | Done (v0.1.4.1) |
| 2 | Parser + Navigation polish | Collapse/expand, site adapters, settings persistence | Done (v0.2.0) |
| 3 | Polish, monorepo & Multi-site | Theming presets, nested scopes, copy/export, overlay, site CSS. Preview workbench is in `apps/preview/`. Chrome source is in the tree. ADRs 0001–0003. Vectors 64/64. | Done (v0.3.0) |
| 3.x / 4.0 | Hardening and distribution | Remaining D-2/D-4/D-6/D-14/D-16/D-17/D-19 gaps, CI parity, P-1/P-4/P-5, Firefox MV3, icons, `PRIVACY.md`, Node packager, preview QA harness | Next |
| 4 | Scale surfaces | P-2 split headers, P-7 fold state, optional hosts, Side Panel + IndexedDB, VS Code, `export:kl` | Later (v0.5–v1.0) |
| 5 | Ecosystem | Safari, custom site rules, optional Built-in AI, MCP Native Messaging, Playwright C2 | Later (v1.x+) |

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
- Multi-level scopes are a display grammar extension (P-3). Sections stay flat; nest depth is derived. Implemented in v0.3.0 (ADR 0001); awaiting ratification.
- Section ids are positional `ocs-<msgIndex>-<sectionIndex>-<type>` (P-6, ADR 0002); awaiting ratification.
- Overlay mode is opt-in (P-8, ADR 0003). In-place rendering remains the default. Shipped UX is a centered modal; awaiting ratification.

## 8. Open Maintainer Decisions

These choices unblock the hardening slice and Phase 4. Where PR #3 already shipped a provisional behaviour, that behaviour is the current default until a decision replaces it.

1. **P-1 MAJOR spec bump.** Accept code-fence / `<pre>`/`<code>` exclusion and bump the spec (the `fence-unaware` vector flips)? Still open; shipped behaviour is fence-unaware.
2. **P-6 id format.** Keep the shipped positional `ocs-<msgIndex>-<sectionIndex>-<type>`, or switch to content/header-hashed ids so bookmarks and P-7 fold state survive edits and streaming? ADR 0002 records the positional scheme as render-local.
3. **Code-sharing and build strategy.** Keep zero-build vanilla JS plus a small Node packager for v0.3.x / v0.4.0, or adopt WXT later if shared TS modules or store publishing need it?
4. **Permissions and storage (A-3, S-1, S-5).** Approve a core (four static hosts) vs optional (`optional_host_permissions` + `scripting`) split, SW-mediated `chrome.storage.session` for P-7, and whether opt-in `storage.sync` is desired?
5. **Palette and overlay UX.** Approve dual calibrated dark + light palettes (D-19 is still open on light hosts)? For P-8, keep the shipped centered modal, or move to a side drawer or the browser Side Panel?
6. **Store identity and expansion order.** Permanent `gecko.id`, icon branding, public privacy URL, and the first two optional hosts (research recommendation: Open WebUI + DeepSeek, or LibreChat + DeepSeek).
7. **P-3 ratification.** Research recommended deferring multi-level scopes until t333 aligns. PR #3 implemented them (ADR 0001, spec 0.4.0-draft). Ratify the shipped nest rules, or revise them?
8. **Cloud connectors and t333 boundaries.** Keep the core extension zero-network (N-3), with OAuth/MCP on an optional permission tier or native companion? Keep `known` type-only (Q-1), move the type registry toward t333 (Q-2), and scope P-9 to `fold` + `version` first (defining or dropping `export:kl`)?
9. **P-4 and P-5.** Accept escape lint (`escapedMarker`) and legacy discovery (`×` / `⨻` pre-filter when `normalizeLegacy` is on)? Both are still open; legacy-only messages are not discovered today (A-5).

## 9. Next Immediate Actions

1. Land the hardening slice: remaining defects listed in section 3, CI parity, and P-1 / P-4 / P-5 decisions.
2. Ratify or revise the Phase 3 implementations of P-3, P-6, and P-8 (`docs/adr/0001`–`0003`).
3. Run `node specification/tools/run-vectors.mjs` after any parser change. Spec is 0.4.0-draft. Current result on `main`: 64/64.
4. Firefox MV3, icons, `PRIVACY.md`, and the Node packager, still zero-build.
5. Phase 4 after that: P-2, P-7, optional hosts, Side Panel index, VS Code, `export:kl`.

Chrome source migration landed 2026-12-05 from `deniskropp/t611` at `8434c41`. `parser.js` was already that file and was left in place. The preview workbench landed the same day from t611-app `d59fdf9`. Phase 3 landed 2026-12-19 in this monorepo (PR #3, merge `cffaa74`). This roadmap was reconciled against that `main` on 2026-12-20.

---

*This roadmap is living. Update as implementation reveals constraints or new opportunities.*
