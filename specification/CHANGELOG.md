# Specification changelog

## 0.3.0-draft — 2026-12-04

- First normative spec set: grammar (01), parse model (02), display contract (03), site adapters (04), settings (05), conformance (07).
- Rules carry IDs (G-, I-, P-, D-, A-, S-, N-) for citation in code, tests and ADRs.
- JSON Schemas for ParseResult, Section, Settings, SiteAdapter and the vector file.
- 17 golden parser vectors generated from `extensions/chrome` v0.2.0 parser; zero-dependency runner with invariant and manifest checks.
- Proposed `⫻x-t611/…` display namespace (06) and nine open proposals (08); none change shipped behaviour.
- Fixed marker notation in root docs: `××` → `⫻` (U+2AFB), per t333 SPEC §2.
