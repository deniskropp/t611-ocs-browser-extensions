# OCS Browser Display — Specification

**Spec version:** 1.1.0-draft · **Canon:** t333 `2.4.0-draft` · **Status:** shipped with extension 1.1.0

This directory is the normative contract for every OCS browser surface in this monorepo: the Chrome extension (`extensions/chrome/`), the preview app (`apps/preview/`), the Android browser (`apps/android/`), and future integrations. Format rules are inherited from [t333 `canon/SPEC.md`](https://github.com/deniskropp/t333/blob/main/canon/SPEC.md); this spec adds what t333 deliberately leaves open: how a browser parses, renders and lets a user navigate Space-format text.

## Documents

| # | Document | Scope | Normative |
|---|---|---|---|
| 01 | [Space-format grammar](01-space-format.md) | Marker, header grammar (ABNF), line model, type registry, legacy sigils | yes |
| 02 | [Parse model](02-parse-model.md) | `ParseResult` / `Section` semantics and invariants | yes |
| 03 | [Display contract](03-display-contract.md) | DOM output, classes, data attributes, idempotence, outline, keyboard, a11y | yes |
| 04 | [Site adapters](04-site-adapters.md) | Adapter record, root discovery, exclusion rules, adding a site | yes |
| 05 | [Settings](05-settings.md) | Settings record, defaults, storage keys, change semantics | yes |
| 06 | [Extension namespace](06-extension-namespace.md) | `⫻x-t611/…` sections the display understands | yes |
| 07 | [Conformance](07-conformance.md) | Levels, test vectors, runner | yes |
| 08 | [Proposals & open questions](08-proposals.md) | Changes that need a decision before they become normative | no |
| 09 | [KickLang emission](09-export-kl.md) | `⫻x-t611/export:kl` local emission rules | yes |
| 10 | [MCP native messaging bridge](10-mcp-bridge.md) | Optional local MCP bridge, deny-all opt-in, no TCP ports | yes |

Machine-readable artefacts:

- `schemas/` — JSON Schema 2020-12 for `ParseResult`, `Section`, `Settings`, `SiteAdapter`, and the vector file format.
- `vectors/parser.vectors.json` — golden test vectors (input → exact `ParseResult`).
- `tools/run-vectors.mjs` — zero-dependency conformance runner (Node ≥ 18).

```sh
node specification/tools/run-vectors.mjs                 # checks extensions/chrome parser
node specification/tools/run-vectors.mjs path/to/parser.js
```

## Conventions

- The key words MUST, MUST NOT, SHOULD, SHOULD NOT and MAY are used as in RFC 2119 / RFC 8174.
- `⫻` always means U+2AFB TRIPLE SOLIDUS BINARY RELATION. Documents MUST NOT write the marker as `××`, `×` or `⨻`.
- Each normative rule carries an ID (`G-3`, `D-7`, …). Tests, code comments and ADRs cite rules by ID.
- "Shipped" describes current behaviour of `extensions/chrome` v1.1.0 under spec 1.1.0-draft. Where shipped behaviour differs from the target, the gap is listed in [08](08-proposals.md), never silently changed.

## Versioning

The spec follows SemVer, independent of the extension version and of t333:

- MAJOR — a conforming parser or renderer from the previous version would fail the new vectors.
- MINOR — new optional rule, new setting, new namespace section, new vectors that previous implementations already pass.
- PATCH — wording only.

A proposal in [08](08-proposals.md) becomes normative only after an explicit decision (recorded in `docs/adr/`) and a vector update in the same change.
