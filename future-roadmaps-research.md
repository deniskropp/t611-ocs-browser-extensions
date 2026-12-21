# Future Roadmaps Research — `t611-ocs-browser-extensions`

**Date:** 2026-12-19 · **Baseline:** v0.2.0 (`ebea089`) · **Spec:** `0.3.0-draft` (`t333` canon `2.4.0-draft`)  
**Scope:** Multi-angle read-only research across four tracks (`spec-arch`, `ux-theming`, `platform-eco`, `integrations`). No repository files were modified.

---

## 1. Executive Summary & Strategic Trajectory

`t611-ocs-browser-extensions` has a clean, minimal foundation: zero-build MV3 Chrome extension code, passing golden vector conformance (**55/55** checks), and a Vite/React preview workbench. The next leap from a Phase 2 highlighter into a reliable, cross-browser, ecosystem-ready OCS reader follows three horizons:

- **Phase 3 (v0.3–v0.5 — Stabilize, Ratify & Polish):** Fix shipped spec/DOM bugs (`D-2`, `D-4`, `D-6`, `D-14`, `D-16`), ratify core spec proposals (`P-1`, `P-4`, `P-5`, `P-6`, subset of `P-9`), solve light-host WCAG AA contrast failures (`D-19`), ship copy/export + standalone web reader workflows, turn `apps/preview/` into a true QA/benchmark harness (`D-17`), and unblock Chrome/Edge/Firefox MV3 store distribution with a tiny Node packager (staying zero-build).
- **Phase 4 (v0.6–v1.0 — Scale Surfaces & Structural Robustness):** Ship inline-split header reconstruction (`P-2`), session-persisted fold state (`P-7`), opt-in **OCS Mode overlay reader** (`P-8`), tiered `optional_host_permissions` for Tier 1–2 AI hosts (Open WebUI, LibreChat, DeepSeek, Perplexity, Mistral Le Chat, TypingMind), **VS Code extension** sharing the C1 parser, **Chrome Side Panel + IndexedDB** cross-session index, and opt-in per-site custom CSS / theme presets.
- **Beyond (v1.x+ — Ecosystem & Local Intelligence):** Evaluate multi-level nesting (`P-3`) aligned with `t333`, Safari Web Extensions, user-authored custom site adapters, zero-key **Chrome Built-in AI** summarization/extraction (`Summarizer` / `LanguageModel`), and a secure **MCP Native Messaging bridge** (avoiding open localhost ports).

---

## 2. Baseline Health & Architectural Debt

### Verified Conformance Baseline
| Check | Command | Result | Gap |
|---|---|---|---|
| Spec golden vectors | `node specification/tools/run-vectors.mjs` | **55/55 passed** (17 vectors, incl. `A-3`) | Runs against `parser.js` only; `parser.ts` not run directly in CI |
| Preview unit tests | `node --test apps/preview/src/lib/ocs/*.test.ts` | **9/9 passed** (3 suites, Node v22) | Not executed in [spec.yml](file:///home/dok/Projects/t611-ocs-browser-extensions/.github/workflows/spec.yml); `adapters.test.ts` only tests `siteIdFromHost` |
| Ad-hoc TS vector parity | `parser.ts` vs `parser.vectors.json` | **17/17 passed** | [parser-parity.test.ts](file:///home/dok/Projects/t611-ocs-browser-extensions/apps/preview/src/lib/ocs/parser-parity.test.ts#L21) checks only 3 `FIXTURES`, not the 17 golden vectors |

### Key Shipped Gaps & Bugs

> [!WARNING]
> Two shipped defects violate normative contract rules today and should be fixed before adding Phase 3 features: **streaming convergence (`D-16`) / stale `originals` (`D-2`)** in [content.js](file:///home/dok/Projects/t611-ocs-browser-extensions/extensions/chrome/src/content/content.js#L138-L152) and **WCAG AA contrast failures (`D-19`)** on every chromatic accent over white host backgrounds.

#### Core Architecture & Spec Compliance
- **Missing ADR directory:** [08-proposals.md](file:///home/dok/Projects/t611-ocs-browser-extensions/specification/08-proposals.md#L3) and [README.md](file:///home/dok/Projects/t611-ocs-browser-extensions/specification/README.md#L46) require ADRs in `docs/adr/`, which does not exist yet.
- **Streaming convergence (`D-16`) & stale snapshot (`D-2`):** In [content.js](file:///home/dok/Projects/t611-ocs-browser-extensions/extensions/chrome/src/content/content.js#L138-L152), once a root contains `.ocs-section` (`ours === true`), new streaming chunks trigger `highlightHeaders`/`sectionize` *on top of* already-sectionized DOM, skip headers inside prior `.ocs-section-body` ([highlighter.js](file:///home/dok/Projects/t611-ocs-browser-extensions/extensions/chrome/src/content/highlighter.js#L122)), and retain chunk-1 HTML in `originals` (so later settings toggles revert streamed text back to chunk 1).
- **Self-triggered re-scan & layout thrashing (`D-17`):** Fold clicks mutate `▾`↔`▸` text ([highlighter.js](file:///home/dok/Projects/t611-ocs-browser-extensions/extensions/chrome/src/content/highlighter.js#L105)), firing the `characterData` `MutationObserver` and a full re-scan 150 ms later. `nodeStartsLine()` ([highlighter.js](file:///home/dok/Projects/t611-ocs-browser-extensions/extensions/chrome/src/content/highlighter.js#L10-L12)) calls `window.getComputedStyle(prev)` per marker text node, interleaving style reads with DOM writes.
- **Rule mismatches:**
  - `D-4` ([highlighter.js](file:///home/dok/Projects/t611-ocs-browser-extensions/extensions/chrome/src/content/highlighter.js#L35)): misses `select`, `form`, and nested `contenteditable` inside roots.
  - `D-6` ([content.js](file:///home/dok/Projects/t611-ocs-browser-extensions/extensions/chrome/src/content/content.js#L118)): `updateOutline` constructs `ocs-type-${type}` without `cssType(type, known)` sanitization.
  - `D-14` ([content.js](file:///home/dok/Projects/t611-ocs-browser-extensions/extensions/chrome/src/content/content.js#L216-L238)): uses `[contenteditable='true']` (misses bare `[contenteditable]` / `plaintext-only`, same in [adapters.js](file:///home/dok/Projects/t611-ocs-browser-extensions/extensions/chrome/src/content/adapters.js#L85)) and mixes `event.key` with `event.code`. In preview, [ocs-workbench.tsx](file:///home/dok/Projects/t611-ocs-browser-extensions/apps/preview/src/components/ocs-workbench.tsx#L94-L114) binds bare `J`/`K` without `Alt`, does not wrap navigation, and omits `Alt+]` from the footer hint.
  - Dead attribute `el.dataset.ocsProcessed` ([content.js](file:///home/dok/Projects/t611-ocs-browser-extensions/extensions/chrome/src/content/content.js#L190-L192)) and duplicate fold-paint logic between `content.js` and `highlighter.js`.
- **Parser parity & architecture split:** [parser.ts](file:///home/dok/Projects/t611-ocs-browser-extensions/apps/preview/src/lib/ocs/parser.ts#L38) / [parser.ts](file:///home/dok/Projects/t611-ocs-browser-extensions/apps/preview/src/lib/ocs/parser.ts#L77) and [canon.ts](file:///home/dok/Projects/t611-ocs-browser-extensions/apps/preview/src/lib/ocs/canon.ts#L39) lack totality coercion (`String(...)` / `string | null | undefined`) present in [parser.js](file:///home/dok/Projects/t611-ocs-browser-extensions/extensions/chrome/src/content/parser.js#L18-L44). More importantly, `content.js` and `highlighter.js` **never call `parseOcsMessage()`** — only `parseHeaderLine`, `MARKER`, and `sectionLabel`.

#### Theming, Accessibility & Preview QA
- **Light-host contrast failures (`D-19`):** All 13 type hex colors in [styles.css](file:///home/dok/Projects/t611-ocs-browser-extensions/extensions/chrome/src/content/styles.css#L1-L70) pass on `#0e1116` (`6.15`–`12.31:1`), and `color: inherit` over the `16%` tint passes on both dark and light hosts. However, **every chromatic accent fails both 3:1 non-text and 4.5:1 text on `#ffffff`**: `team`/`layer` `1.54:1`, `query` `1.94:1`, `cmd`/`logic`/`plan` `1.95:1`, `flow` `2.09:1`, `display` `2.51:1`, `protocol`/`x-t484` `2.52:1`, `context` `2.53:1`, `data` `2.54:1`. Only `end`/`unknown` (`#8b949e`) clears `3:1` (`3.08:1`). `.ocs-flash` (`#e3b341`) is `1.95:1` on white. `#ocs-outline-panel`, `#ocs-outline-reopen`, and [popup.css](file:///home/dok/Projects/t611-ocs-browser-extensions/extensions/chrome/src/popup/popup.css) are hardcoded dark-only.
- **CSS & popup defects:** `html.ocs-display-off` ([styles.css](file:///home/dok/Projects/t611-ocs-browser-extensions/extensions/chrome/src/content/styles.css#L72-L90)) does **not** reset `.ocs-section` (`display: block; margin`), leaking layout when disabled (`D-2`). `.ocs-type-plan` is duplicated (`styles.css:55,64`); `[class*="ocs-type-x-t"]` is an overly broad substring match; no `prefers-reduced-motion` guard or bundled `U+2AFB` glyph fallback font in the extension (preview loads `"OCS Sigil"` at [styles.css](file:///home/dok/Projects/t611-ocs-browser-extensions/apps/preview/src/styles.css#L3-L8)). `.ocs-collapse-btn`, `.ocs-outline-close`, and `.ocs-outline-item` drop focus rings via `all: unset` without `:focus-visible`. [popup.js](file:///home/dok/Projects/t611-ocs-browser-extensions/extensions/chrome/src/popup/popup.js#L30-L40) uses `!!merged[key]` instead of strict boolean validation (`S-3`) and lacks `chrome.storage.onChanged` live sync.
- **Token duplication:** Extension uses `--ocs` (`16%` tint, `.ocs-type-*`); preview duplicates the same 13 hex values under `--sec` (`10%` tint, `[data-ocs-type=...]`).
- **Preview QA gaps:** [fixtures.ts](file:///home/dok/Projects/t611-ocs-browser-extensions/apps/preview/src/lib/ocs/fixtures.ts) has only 3 fixtures (`sample`, `legacy`, `paste`). [ocs-workbench.tsx](file:///home/dok/Projects/t611-ocs-browser-extensions/apps/preview/src/components/ocs-workbench.tsx#L228-L236) renders a separate React `<Reader />` instead of the extension highlighter/CSS, is dark-only, and misses ARIA landmarks (`<nav>`, `aria-controls`, `aria-current="location"`).

#### Cross-Browser, Adapters & Integrations
- **Firefox MV3 blocker:** [background.js](file:///home/dok/Projects/t611-ocs-browser-extensions/extensions/chrome/src/background.js#L1) calls `importScripts("shared/defaults.js")` unconditionally, throwing `ReferenceError` in Firefox MV3 event pages. [manifest.json](file:///home/dok/Projects/t611-ocs-browser-extensions/extensions/chrome/manifest.json#L10-L12) lacks `background.scripts` and `browser_specific_settings.gecko` (including `data_collection_permissions`, mandatory for new AMO submissions since Nov 3, 2025).
- **Distribution gaps:** No `icons/` (16/48/128 PNGs), no `PRIVACY.md` / public privacy URL, no zip/packaging script, no `web-ext lint` in CI.
- **Adapter gaps:** [adapters.js](file:///home/dok/Projects/t611-ocs-browser-extensions/extensions/chrome/src/content/adapters.js#L6-L49) and [adapters.ts](file:///home/dok/Projects/t611-ocs-browser-extensions/apps/preview/src/lib/ocs/adapters.ts#L13-L56) duplicate the 4-site table; `findMessageRoots` cannot pierce Shadow DOM; `probeAttributes("gemini")` ([adapters.ts](file:///home/dok/Projects/t611-ocs-browser-extensions/apps/preview/src/lib/ocs/adapters.ts#L83-L84)) tests fallback attribute `data-message-author-role="model"` rather than `<message-content>`; no tests for `A-4`–`A-7`.
- **Ecosystem & namespace gaps:** [06-extension-namespace.md](file:///home/dok/Projects/t611-ocs-browser-extensions/specification/06-extension-namespace.md) is proposed-only with no runtime execution, no `layout` scope for `P-8`, and mentions `export:kl` with no KickLang emission spec. [integrations/README.md](file:///home/dok/Projects/t611-ocs-browser-extensions/integrations/README.md) is a placeholder.

---

## 3. Spec `0.3.0` Ratification Matrix (`P-1`–`P-9`, `Q-1`–`Q-3`)

Source: [08-proposals.md](file:///home/dok/Projects/t611-ocs-browser-extensions/specification/08-proposals.md). Remember that `parse-result.schema.json` and `section.schema.json` set `additionalProperties: false`, so accepting `P-4` or `P-6` requires simultaneous schema, vector, and parser updates.

| ID | Topic | Recommendation | SemVer Impact | Target Phase | Key Rationale & Dependencies |
|---|---|---|---|---|---|
| **P-1** | Code fences & `<pre>`/`<code>` | **Accept** | **MAJOR** (`fence-unaware` flips) | Phase 3 | Highest real-world false-positive fix. Use CommonMark fence tracking (char + length ≥ opening) in `parseOcsMessage` + `closest("pre, code")` in `highlighter.js`. Add `tilde-fence`, `nested-fence`, `unclosed-fence` vectors. |
| **P-2** | Split inline headers | **Accept** | MINOR / C2-only | Phase 4 | Fixes `L-1` (`⫻data/<strong>obj</strong>`). Reconstruct full logical line between block/`<br>`/`\n` boundaries; must respect `P-1` exclusion; avoid `Range.surroundContents` crashes on partial elements. |
| **P-3** | Multi-level nesting (`a/b/c`) | **Defer** | MINOR | Beyond | Wait for `t333` canon alignment on scope-path syntax and fold hierarchy semantics before relaxing `malformed` rules. |
| **P-4** | Escape lint (`\u2afb`) | **Accept** | MINOR (new optional `escapedMarker`) | Phase 3 | Low-cost alignment with `t333 SPEC §2`; powers preview lint diagnostics. |
| **P-5** | Legacy discovery (`×`/`⨻`) | **Accept** | C2-only (no vector change) | Phase 3 | Fixes broken UX when `normalizeLegacy` is on for legacy-only messages. Wire `settings.normalizeLegacy` into `findMessageRoots` (`A-5`). |
| **P-6** | Stable section IDs | **Accept (refined)** | MINOR | Phase 3 | Required for copy-section, deep links, bookmarks, `activeIndex`, and `P-7`. Prefer content/header-hash anchoring (`ocs-<msgHash>-<idx>-<type>`) over raw `msgIndex` so IDs survive turn edits/streaming. |
| **P-7** | Fold state persistence | **Accept** | MINOR (new setting/behavior) | Phase 4 | Uses `chrome.storage.session` (no new permission), keyed by `P-6` / header-list hash. Relay via SW to keep content scripts isolated from `TRUSTED_CONTEXTS`. |
| **P-8** | Overlay mode | **Accept (opt-in C2 profile)** | MINOR / new C2 profile | Phase 4 | Strategic escape hatch for virtual-DOM/React reconciliation conflicts; renders cleanly from `parseOcsMessage()`. Prerequisite: `P-1` + formatting-preserving extraction. |
| **P-9** | `x-t611` namespace (`06`) | **Accept incrementally** | MINOR | Phase 3–4 | Ratify `N-1`–`N-4` + `fold` and `version` first; reserve optional `layout` (`inline` \| `overlay`) once `P-8` lands. Defer `theme`/`outline`/`export` execution until UX contracts finalize. |
| **Q-1** | `known` includes scopes? | **No (defer)** | — | — | `t333` has no scope registry; validating scopes causes false warnings. Keep `known` type-only (`G-17`/`G-18`). |
| **Q-2** | Type registry in `t333`? | **Yes (target)** | — | Phase 3–4 | Extract 16 `G-17` types into a versioned `types.json` now (prep), then vendor pinned snapshots from `t333` once published upstream. |
| **Q-3** | User turns in scope? | **Opt-in toggle (default off)** | MINOR | Phase 4 | Default assistant turns for low noise; add `includeUserTurns` setting once adapters cleanly separate user vs assistant turns. |

---

## 4. Phase 3 Deep Dive: Stabilize, Theming, Export & Store Readiness

### 4.1 Core Fixes & Single-Source Parity
1. **Create `docs/adr/`** and land ADRs for `P-1`, `P-4`, `P-5`, `P-6`, `P-9` (subset), and `Q-1`–`Q-3`.
2. **Fix shipped C2/C3 bugs:** streaming convergence (`D-16`) & fresh original snapshots (`D-2`), suppress self-triggered `MutationObserver` updates on fold toggles, batch DOM reads before writes (static block-tag set with `getComputedStyle` fallback only for custom elements), fix `D-4`, `D-6`, `D-14`, remove dead `ocsProcessed`, and deduplicate fold-paint helpers.
3. **Unify parser/adapter verification without forcing a bundler:**
   - Upgrade [spec.yml](file:///home/dok/Projects/t611-ocs-browser-extensions/.github/workflows/spec.yml) to Node 22 and run `apps/preview` tests + direct vector validation of `parser.ts` (and `parser-parity.test.ts` over all 17 golden vectors).
   - Keep zero-build ergonomics in `extensions/chrome/`: either share `parser.js` into `apps/preview` via a thin ESM shim + `.d.ts`, or extract canonical JSON (`canon.json` + `adapters.json`) validated against both JS and TS in CI.
   - Fix `parser.ts` / `canon.ts` totality (`string | null | undefined`, `String(...)`).
4. **Ship `P-1`, `P-4`, `P-5`, and `P-6`** with schema and vector updates.

### 4.2 Dual-Theme Token Architecture & Accessibility (No Shadow DOM, `D-7`)
- Wrap **all** visual rules in [styles.css](file:///home/dok/Projects/t611-ocs-browser-extensions/extensions/chrome/src/content/styles.css) (including `.ocs-section`) under `html:not(.ocs-display-off)`; remove duplicate `.ocs-type-plan`; narrow `[class*="ocs-type-x-t"]` to `[class^="ocs-type-x-t"], [class*=" ocs-type-x-t"]` or `[data-ocs-type^="x-t"]`.
- Introduce a single semantic token layer (`--ocs-bg`, `--ocs-fg`, `--ocs-muted`, `--ocs-border`, `--ocs-accent`, `--ocs-tint-alpha`, `--ocs-type-<t>`) shared between extension and preview.
- Ship **dual calibrated palettes** (`dark` + darkened `light` accents clearing `≥3:1` non-text border and `≥4.5:1` badge text on `#ffffff`/`#f7f7f8`, plus `high-contrast`), driven by an `auto` host-luminance detector (sample effective computed `backgroundColor` up from message root, fallback `color-scheme` → `prefers-color-scheme`, re-run only on `html`/`body` class/style changes).
- Add `prefers-color-scheme: light` to [popup.css](file:///home/dok/Projects/t611-ocs-browser-extensions/extensions/chrome/src/popup/popup.css), fix `S-3` boolean validation + `chrome.storage.onChanged` in [popup.js](file:///home/dok/Projects/t611-ocs-browser-extensions/extensions/chrome/src/popup/popup.js).
- Restore `:focus-visible` rings on `.ocs-collapse-btn`, `.ocs-outline-close`, and `.ocs-outline-item`; add `prefers-reduced-motion` guard; evaluate bundling the `U+2AFB` fallback font in the extension.

### 4.3 Copy, Local Export & Zero-Auth Handoff
Built on `P-4` round-trip semantics and `P-6` IDs:
- **Per-section copy button** (hover/focus, `aria-hidden` SVG icon inside `[data-ocs-ui]` excluded from `D-1` text extraction) copying exact `⫻type[/scope][:value]\n<body>` with `aria-live="polite"` feedback.
- **Whole-message / conversation export menu** (clipboard + `Blob` download):
  1. Clean **Space-format** (`.ocs` / `.txt`).
  2. **Markdown** with YAML frontmatter (`source`, `canon`, `ocs_types`, `clipped`, `tags`) matching **Obsidian Official Web Clipper** conventions (zero-auth, bulk-safe). Optional `obsidian://adv-uri` deep link for Advanced URI plugin users.
  3. **JSON / JSON-LD** (`@context` wrapping schema-valid `ParseResult`).
- **GitHub Issues zero-auth quick action:** prefilled `issues/new?title=...&body=...` URL (length-guarded) — no API tokens required.
- **Standalone Web Reader:** ship `apps/preview/` as a static zero-backend PWA (paste, drag-drop `.ocs`/`.kl`/`.md`, or compressed URL fragment).

### 4.4 Preview Workbench → QA & Benchmark Harness (`apps/preview/`)
- Fix `D-14` parity (`Alt+J`/`Alt+K`, wrap, `Alt+]` hint) and ARIA landmarks (`<nav>`, `aria-controls`, `aria-current="location"`).
- Add fixtures for `P-1` (code fences), `P-2` (split inline HTML), `P-3` (nested scopes), multi-message threads, and a **50 roots × 20 sections** synthetic generator reporting `performance.now()` p50/p95 against the `D-17` `<16 ms` budget.
- Add **Light / Dark / High-Contrast Host Simulator** with live WCAG AA contrast badge table per `--ocs-type-*` token.
- Add **Streaming Simulator** (chunked token/line append) to verify `D-16` convergence.
- Add an iframe/sandbox view exercising the actual extension stylesheet + DOM highlighter.

### 4.5 Cross-Browser MV3 & Store Distribution (Zero-Build)
- Guard [background.js](file:///home/dok/Projects/t611-ocs-browser-extensions/extensions/chrome/src/background.js#L1): `if (typeof importScripts === "function") importScripts("shared/defaults.js");`.
- Use dual background declaration (`service_worker` + `scripts: ["src/shared/defaults.js", "src/background.js"]`) or generate per-browser manifests via a ~60-line Node packager script outputting deterministic Chrome/Edge and Firefox `.zip` archives.
- Add `browser_specific_settings.gecko` with permanent `id`, `strict_min_version`, and `"data_collection_permissions": { "required": ["none"] }` (mandatory for new AMO submissions since Nov 3, 2025; rolling out to existing extensions in H1 2026).
- Add `icons/` (16/48/128 PNGs), `PRIVACY.md` (zero-collection statement), and CI `web-ext lint` step.
- Add `adapters-parity.test.ts` + DOM tests for `A-4`–`A-7`, fix `probeAttributes("gemini")` to cover `<message-content>`, and support opt-in `shadowRoot?: boolean` per adapter (caching discovered roots to protect `D-17`).

---

## 5. Phase 4 Deep Dive: Overlay Mode, New Hosts, VS Code & Side Panel

### 5.1 Theme Presets & Safe Per-Site Custom CSS
- Extend [settings.schema.json](file:///home/dok/Projects/t611-ocs-browser-extensions/specification/schemas/settings.schema.json), [defaults.js](file:///home/dok/Projects/t611-ocs-browser-extensions/extensions/chrome/src/shared/defaults.js), and [settings.ts](file:///home/dok/Projects/t611-ocs-browser-extensions/apps/preview/src/lib/ocs/settings.ts) with `theme: "auto" | "dark" | "light" | "high-contrast" | "minimal"` and `customCss: Record<SiteId | "global", string>`.
- Inject user CSS via a dedicated `<style id="ocs-custom-css">` (or MV3 `scripting.insertCSS` with `origin: "USER"`), gated by `html:not(.ocs-display-off)`, managed in a dedicated Options page with live preview, size cap, and documented `--ocs-*` hooks.

### 5.2 "OCS Mode" Overlay Reader (`P-8`)
- Opt-in **dockable right-hand drawer / modal reader** (`Alt+Shift+O` or outline toggle) rendered cleanly from `parseOcsMessage()` without mutating host DOM (eliminates React/Lit reconciliation fights).
- Features: type filter chips, search/jump, `IntersectionObserver` scroll-spy outline, fold-all/expand-all, per-section/message export, `<dialog>`/`role="dialog" aria-modal="true"` with focus trap + `Esc` focus return, and `aria-live="polite"` announcements.
- Keep in-place highlighting as the default alongside overlay mode so users retain native host affordances (citations, regenerate, code runners).

### 5.3 Tiered Permissions & AI Chat Platform Expansion
Revise `A-3` and `S-5` to split hosts into **`core`** (4 flagship static hosts: `grok`, `chatgpt`, `claude`, `gemini`) and **`optional`** (`optional_host_permissions` + `permissions: ["storage", "scripting"]`, registered on user toggle via `chrome.permissions.request()` → `chrome.scripting.registerContentScripts({ persistAcrossSessions: true })` + one-shot `executeScript`). This avoids scary `*://*/*` install warnings.

| Priority | Platform | Host / Pattern | Tier | Notes |
|---|---|---|---|---|
| **Tier 1** | **Open WebUI** | User origin / `localhost` | Optional | Self-hosted Svelte DOM; predictable containers, low churn |
| **Tier 1** | **LibreChat** | User origin / `localhost` | Optional | Self-hosted React DOM; shares `[data-message-author-role]` / `.markdown` patterns |
| **Tier 1** | **DeepSeek** | `chat.deepseek.com` | Optional | `.ds-markdown` wrappers; strong OSS/power-user fit |
| **Tier 2** | **Perplexity** | `www.perplexity.ai` | Optional | Citation-heavy `.prose`; watch inline citation false positives |
| **Tier 2** | **Mistral Le Chat** | `chat.mistral.ai` | Optional | Utility classes require structural selectors |
| **Tier 2** | **TypingMind** | `www.typingmind.com` + custom | Optional | Clean customizable DOM; power-user audience |
| **Tier 3** | **Poe** | `poe.com` | Deferred | Hashed Next.js classes |
| **Tier 3** | **NotebookLM** | `notebooklm.google.com` | Deferred | Obfuscated Google classes + source card clutter |
| **Tier 3** | **GitHub Copilot Chat (web)** | `github.com` / `vscode.dev` | Deferred | Iframes + workbench Shadow DOM; better served by VS Code extension |

Add golden HTML snapshot replay (`apps/preview/fixtures/<site>.html`) in CI plus a user-facing **"Copy stripped diagnostic snapshot"** button to reproduce selector drift offline.

### 5.4 Storage Tiering (`S-1` Amendment)
- **`chrome.storage.local`** (10 MB Chrome / IndexedDB-backed Firefox): persistent settings, custom CSS, custom site rules.
- **`chrome.storage.session`** (10 MB ephemeral, survives SW restart): `P-7` manual fold state, mediated via SW messaging to keep content scripts under `TRUSTED_CONTEXTS`.
- **`chrome.storage.sync`**: keep **opt-in / deferred** (100 KB total / 8 KB per item / 1,800 writes/hr; fails in Firefox without `gecko.id`; unsupported on Firefox Android).

### 5.5 VS Code Extension, KickLang Export & Side Panel Index
- **VS Code extension (`integrations/vscode/`):** TextMate grammar for `.ocs`/`.kl` (and fenced blocks), `DocumentSymbolProvider` (outline tree), `FoldingRangeProvider`, and Diagnostics for malformed headers (`G-8`), legacy sigils (`G-2`), and `\u2afb` escapes (`P-4`) — sharing the C1-conforming parser verified by `run-vectors.mjs`.
- **KickLang (`kl`) emission spec:** Define `⫻x-t611/export:kl` ([06-extension-namespace.md](file:///home/dok/Projects/t611-ocs-browser-extensions/specification/06-extension-namespace.md#L19)) aligned with `t333`/`t492` before exposing KickLang export in UI.
- **Chrome Side Panel + IndexedDB:** Persistent cross-tab/cross-session section index, bookmarks, tags, and full-text search (avoids `storage.local` bloat, z-index collisions with host apps, and MV3 SW volatility).
- **Opt-in cloud connectors:** Notion API, Google Drive (`drive.file`), and GitHub Gists behind `optional_host_permissions` / OAuth — kept strictly separate from `N-3` zero-network display directives.

---

## 6. Beyond / Horizon 3: Ecosystem, Local AI & MCP Bridges

- **Safari Web Extensions (macOS/iOS):** Convert via `xcrun safari-web-extension-converter` (requires macOS + Apple Developer account); include fallback from `storage.session` to `storage.local` for WebKit SW quirks.
- **User-authored custom site rules:** Form/JSON `{ hostPattern, selectors[] }` validated against `site-adapter.schema.json`, stored locally, injected via on-demand `optional_host_permissions` + `scripting.registerContentScripts`.
- **Build tooling trigger:** Stay zero-build + Node packager while extension stays vanilla JS. If shared TS modules, options UI frameworks, or automated store publishing (`wxt submit`) are needed in Phase 4+, adopt **WXT** rather than **CRXJS** (preview is already on Vite 8.2.0, where CRXJS lags on major bumps).
- **Dockable outline & multi-turn thread view:** Moveable/collapsible outline (left/right/bottom, auto-collapse near Artifacts/Canvas); cross-turn filtering inside `P-8` overlay (e.g. show all `⫻plan` and `⫻cmd` sections, diff revised sections), shareable fragment links, and `@media print` styles.
- **Local Browser AI (zero-key default, strictly optional):** Chrome Built-in AI **Summarizer API** (stable on desktop since Chrome 138) and **Prompt API (`LanguageModel`)** with JSON Schema `responseConstraint` for structured OCS summaries/extraction. *Caveats:* ~1.5 GB Gemini Nano download, RAM/hardware gating, Chromium-only, enterprise disable policies — must degrade gracefully behind feature detection, with BYOK external APIs optional.
- **MCP Native Messaging Bridge (`integrations/mcp-bridge/`):** Expose live OCS tabs, `ParseResult`, outlines, and bookmarks to MCP clients (e.g., Claude Code, Cursor) via **OS Native Messaging** (`stdio` ↔ length-prefixed JSON-RPC 2.0 ↔ MV3 background worker). Avoids open `127.0.0.1` HTTP/WS ports; enforce extension-ID pinning, deny-all/explicit opt-in per action/domain, and isolated profile scoping.
- **Desktop companion / overlay:** Evaluate Tauri/Electron global-hotkey reader only if demand exceeds Side Panel + VS Code + PWA reader (could co-host the MCP native messaging binary).
- **Long-term engineering:** Incremental streaming line-oriented parser, Playwright C2 browser conformance suite against saved host DOM fixtures (`D-1`–`D-19`, `A-1`–`A-7`, `D-17`), and `P-3` hierarchical nesting once `t333` standardizes multi-level scopes.

---

## 7. Phased Delivery Roadmap & Dependency Graph

```mermaid
flowchart TD
    Base["v0.2.0 Baseline (55/55 vectors)"]
    BugFix["Phase 3A: Fix D-2/D-4/D-6/D-14/D-16 & CI Node 22"]
    SpecRat["Phase 3B: ADRs + P-1/P-4/P-5/P-6 + P-9 subset"]
    Theme["Phase 3C: Dual Light/Dark Tokens + D-19 + a11y"]
    Export["Phase 3D: Copy/Export (OCS, MD/Obsidian, JSON-LD) + PWA"]
    Pkg["Phase 3E: Firefox MV3 + Icons + PRIVACY.md + Packager"]
    QA["Phase 3F: Preview QA Harness (D-17 bench, host sim, streaming)"]

    Overlay["Phase 4A: P-8 Overlay Mode + P-2 Split Headers"]
    Fold["Phase 4B: P-7 Session Fold State + S-1/S-5 updates"]
    Sites["Phase 4C: Optional Host Perms + Tier 1-2 Adapters"]
    SidePanel["Phase 4D: Side Panel + IndexedDB Index"]
    VSCode["Phase 4E: VS Code Extension (shared C1 parser)"]
    CustomCSS["Phase 4F: Theme Presets + Safe Custom CSS"]

    Beyond1["Beyond: P-3 Nesting & Q-2 t333 Registry"]
    Beyond2["Beyond: Built-in AI (Summarizer/Prompt) + MCP Native Bridge"]
    Beyond3["Beyond: Safari Web Ext + Custom Site Rules + WXT?"]

    Base --> BugFix
    Base --> SpecRat
    Base --> Pkg
    BugFix --> Theme
    BugFix --> QA
    SpecRat --> Export
    Theme --> Export
    SpecRat --> Fold
    SpecRat --> Overlay
    Theme --> CustomCSS
    Pkg --> Sites
    Export --> SidePanel
    SpecRat --> VSCode
    Fold --> SidePanel
    Overlay --> Beyond2
    SidePanel --> Beyond2
    Sites --> Beyond3
    SpecRat --> Beyond1
```

| Milestone | Key Deliverables | Exit Criteria |
|---|---|---|
| **v0.3.0** (Phase 3A–3C) | `docs/adr/`, C2/C3 bug fixes, `parser.ts` totality + Node 22 CI, `P-1`/`P-4`/`P-5`/`P-6`, dual-theme tokens, focus rings | Vectors + TS parity pass in CI; zero light-host AA failures; `D-16` streaming converges |
| **v0.4.0** (Phase 3D–3F) | Copy/export (Space, Obsidian MD, JSON-LD), static PWA reader, Firefox MV3 + icons + `PRIVACY.md` + packager, preview D-17 bench & simulators | `web-ext lint` clean; CWS/AMO/Edge zips built by CI; `<16 ms` benchmark measured |
| **v0.5–v0.7** (Phase 4A–4C, 4F) | `P-2` split headers, `P-7` fold state, `P-8` overlay reader, `P-9` (`fold`, `version`), optional host perms + Tier 1 adapters, theme presets/custom CSS | Overlay passes C2 profile checks; Tier 1 fixture replay green in CI |
| **v0.8–v1.0** (Phase 4D–4E) | Chrome Side Panel + IndexedDB index, VS Code extension, `export:kl` spec, opt-in cloud connectors | Zero-network core preserved; VS Code & Chrome share C1 vector suite |
| **v1.x+** (Beyond) | `P-3` nesting, Safari, user site rules, Chrome Built-in AI, MCP native messaging bridge, Playwright C2 suite | Each gated by explicit opt-in, privacy boundaries, and upstream canon stability |

---

## 8. Open Decisions for the Maintainer

Before editing [ROADMAP.md](file:///home/dok/Projects/t611-ocs-browser-extensions/ROADMAP.md) or creating `docs/adr/`, these choices unblock execution:

1. **`P-1` MAJOR spec bump:** Accept code-fence / `<pre>`/`<code>` exclusion now and bump spec to `0.4.0` or `1.0.0` (flipping `fence-unaware` vector)?
2. **`P-6` ID format:** Keep positional `ocs-<msgIndex>-<sectionIndex>-<type>`, or adopt content/header-hashed IDs so bookmarks and `P-7` fold states survive edits and streaming?
3. **Code-sharing & build strategy:** Keep zero-build vanilla JS + ~60-line Node packager (with shared `canon.json`/`adapters.json` or ESM shim + `.d.ts`) for Phase 3, or migrate to **WXT** upfront?
4. **Permissions & storage (`A-3`, `S-1`, `S-5`):** Approve `core` (4 static) vs `optional` (`optional_host_permissions` + `scripting`) host split, SW-mediated `chrome.storage.session` for `P-7`, and whether opt-in `storage.sync` is desired?
5. **Palette & Overlay UX:** Approve dual calibrated `dark` + `light` palettes with `auto` host-luminance detection? For `P-8`, prefer a **side-by-side drawer**, **centered modal reader**, or **browser Side Panel**?
6. **Store identity & expansion order:** Pick permanent `gecko.id` (e.g., `ocs-display@...`), icon branding, public privacy URL, and first 2 expansion hosts (recommended: **Open WebUI + DeepSeek** or **LibreChat + DeepSeek**).
7. **Cloud connector & `t333` boundaries:** Keep core extension strictly zero-network (`N-3`) with OAuth/MCP routed via optional permission tier or native companion? Confirm keeping `known` type-only (`Q-1`), moving `types.json` target to `t333` (`Q-2`), and scoping `P-9` to `fold` + `version` first (defining or dropping `export:kl`).
