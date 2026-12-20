# Specification changelog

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
