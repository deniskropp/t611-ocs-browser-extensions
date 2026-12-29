# 07 · Conformance

## 1. Levels

| Level | Who | Requirements |
|---|---|---|
| **C1 Parser** | any implementation of 02 | passes every vector in `vectors/parser.vectors.json` for both option sets given; satisfies invariants I-1…I-8 on every vector |
| **C2 Renderer** | extension content script, preview app message view, Android browser WebView | C1 + rules D-1…D-22 (03) + A-1…A-8 (04) |
| **C3 Extension** | `extensions/chrome` | C2 + S-1…S-5 (05) + manifest/adapter consistency (A-3) |

A surface claims a level in its README with the spec version, e.g. *"C3 · spec 0.4.0-draft"*.

## 2. Vectors

`vectors/parser.vectors.json` follows [`schemas/vectors.schema.json`](schemas/vectors.schema.json). Each vector is `{ id, description, input, options, expected }`; `expected` is the exact `ParseResult` (deep equality). Vectors are golden: changing an expected value is a spec change and needs a CHANGELOG line, plus an ADR if MAJOR.

Coverage map:

| Rule | Vectors |
|---|---|
| G-4, G-5 | `line-endings-bom` |
| G-6, G-10 | `value-whitespace`, `empty-value` |
| G-7, G-12 | `not-at-line-start` |
| G-8, G-11 | `malformed-headers`, `nested-scopes`, `nested-malformed` |
| G-9 | `case-folding` |
| G-13, G-14 | `basic-sections`, `no-marker`, `empty-input` |
| G-17 | `extension-namespace` |
| G-21…G-23 | `legacy-strict`, `legacy-normalized`, `legacy-space`, `nested-legacy-normalized` |
| I-1…I-3 | `empty-bodies`, `trailing-blank-lines` |
| G-3 / P-4 | `escaped-marker` |
| G-24…G-27 / P-1 | `fence-aware`, `tilde-fence`, `nested-fence`, `unclosed-fence` |

## 3. Runner

```sh
node specification/tools/run-vectors.mjs [parser.js]
```

The runner loads the parser in a `vm` sandbox (no DOM, no dependencies), checks every vector by deep equality, checks invariants I-1…I-8, and checks A-3 against `extensions/chrome/manifest.json` and `adapters.js` when those files exist. Exit code 0 means C1 (and the A-3 part of C3) pass.

C2 rules need a DOM. Parser vectors stay C1. Host discovery and header highlighting are checked by:

```sh
cd apps/preview
npm test
npx playwright install chromium
npm run test:c2
```

`npm test` runs the host-selector probe against `apps/preview/fixtures/hosts/`. `npm run test:c2` is the Playwright path: it loads those fixtures, injects the Chrome content scripts, and asserts C2 highlighting. Drift fixtures drop the primary Grok and ChatGPT selectors and MUST fail discovery.
