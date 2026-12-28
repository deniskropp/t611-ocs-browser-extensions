# Specification changelog

## 1.1.0-draft — 2026-12-28

- P-9 accepted: 06 is normative. `⫻x-t611/fold` starts listed types folded in that message. `⫻x-t611/version` warns on MAJOR mismatch. `export:kl` stays in 09. ADR 0011.
- C2 Playwright path covers saved Grok and ChatGPT host fixtures, including drift fixtures that drop the primary selectors.
- Added optional MCP native messaging bridge rules in 10 (ADR 0010). Transport is OS native messaging plus a user-private socket; no TCP ports.
- Settings: `mcpBridgeEnabled`, `mcpAllowedActions`, and `mcpAllowedSites` default to deny-all (S-6).
- `nativeMessaging` is an optional permission, requested only when the user enables the bridge. Core display stays zero-network.
- t333 canon unchanged: only U+2AFB opens a section.

## 1.0.0-draft — 2026-12-21

- P-1 accepted: CommonMark fences and DOM `pre`/`code` never open a section. `fence-unaware` flipped to `fence-aware`. Added `tilde-fence`, `nested-fence`, and `unclosed-fence`. A 0.4 parser fails these vectors, so this is a MAJOR spec bump.
- P-4 accepted: `escapedMarker` counts literal `\u2afb` / `\u2AFB` at line start.
- P-5 accepted: with `normalizeLegacy`, adapters also discover legacy-only messages.
- P-3, P-6, and P-8 ratified as shipped (ADRs 0001–0003).
- P-2 accepted: split inline headers are reconstructed before matching (ADR 0007).
- P-7 accepted: fold state persists in `chrome.storage.session` (ADR 0008).
- Added KickLang emission rules in 09 for `⫻x-t611/export:kl`.
- t333 canon unchanged: only U+2AFB opens a section.

## 0.4.0-draft — 2026-12-20

- Hardening: streaming re-render unwraps injected section markup before highlighting again (D-2, D-16). `html.ocs-display-off` neutralises `.ocs-section` layout.
- Display contract alignment: highlighter skips `select`, `form`, and nested `contenteditable` (D-4); outline classes use `cssType` (D-6); shortcuts match `event.code` and treat bare/`plaintext-only` `contenteditable` as typing targets (D-14).
- Light-host type accents are calibrated for WCAG AA on `#ffffff` (D-19). t333 canon unchanged: only U+2AFB opens a section.

## 0.4.0-draft — 2026-12-19

- G-11 now accepts multi-level scopes (`⫻type/scope/sub:value`). `scope` is the `/`-joined path. Sections stay flat; display nest depth is derived from same-type prefixes (P-3, ADR 0001).
- Added vectors `nested-scopes`, `nested-malformed`, and `nested-legacy-normalized`. A 0.3 parser fails `nested-scopes`, so this is a MAJOR spec bump.
- Display contract: theme presets, nested collapse, copy/export, opt-in OCS mode overlay, per-site CSS (D-20…D-22).
- Settings: `theme`, `overlayEnabled`, `siteCss`.
- Section ids `ocs-<msgIndex>-<sectionIndex>-<type>` (P-6, ADR 0002). Overlay profile (P-8, ADR 0003).
- t333 canon unchanged: only U+2AFB opens a section.

## 0.3.0-draft — 2026-12-04

- First normative spec set: grammar (01), parse model (02), display contract (03), site adapters (04), settings (05), conformance (07).
- Rules carry IDs (G-, I-, P-, D-, A-, S-, N-) for citation in code, tests and ADRs.
- JSON Schemas for ParseResult, Section, Settings, SiteAdapter and the vector file.
- 17 golden parser vectors generated from `extensions/chrome` v0.2.0 parser; zero-dependency runner with invariant and manifest checks.
- Proposed `⫻x-t611/…` display namespace (06) and nine open proposals (08); none change shipped behaviour.
- Fixed marker notation in root docs: `××` → `⫻` (U+2AFB), per t333 SPEC §2.
