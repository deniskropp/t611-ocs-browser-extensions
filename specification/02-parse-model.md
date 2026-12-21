# 02 · Parse model

Normative. Schema: [`schemas/parse-result.schema.json`](schemas/parse-result.schema.json).

## 1. Interface

```ts
parseOcsMessage(text: string | null | undefined, opts?: { normalizeLegacy?: boolean }): ParseResult
parseHeaderLine(line: string): HeaderMatch | null
isKnownType(type: string): boolean
sectionLabel(s: { type: string; scope: string; value: string }): string   // "type[/scope][:value]"
scopeDepth(scope: string): number                                       // 0 if empty, else path segments
nestSections(sections): { index, parent, depth, scopeDepth }[]           // display nest, not a parse tree
```

- **P-1** `parseOcsMessage` is total: it MUST NOT throw for any input. `null`/`undefined` parse as `""`.
- **P-2** It is pure and deterministic. The same input and options give a deep-equal result.
- **P-3** Every browser surface in this repo MUST expose the same parser behaviour. Today that is `extensions/chrome/src/content/parser.js` and the preview app's `src/lib/ocs/parser.ts`; both are checked against the same vectors (07).

## 2. Records

```ts
type ParseResult = {
  preamble: string;          // G-14; trailing LFs trimmed
  sections: Section[];       // document order
  legacyIgnored: number;     // G-21
  legacyNormalized: number;  // G-22
  malformed: number;         // G-8
  escapedMarker: number;     // G-3 / P-4
  canon: string;             // t333 canon version the parser implements
};

type Section = {
  type: string;              // lower-cased (G-9)
  scope: string;             // "" if absent; otherwise the `/`-joined path (G-11)
  value: string;             // "" if absent; trimmed (G-10)
  header: string;            // header line after G-6 and G-22
  body: string;              // body lines joined with LF; trailing LFs trimmed, leading kept
  lineStart: number;         // 1-based line of the header
  lineEnd: number;           // 1-based last line covered, inclusive
  known: boolean;            // G-17
};
```

## 3. Invariants

A conforming result MUST satisfy, for sections `s[0..n-1]` over an input of `L` lines:

- **I-1** `1 ≤ s[i].lineStart ≤ s[i].lineEnd ≤ L`.
- **I-2** `s[i+1].lineStart = s[i].lineEnd + 1` — sections tile the input from the first header to the end without gaps.
- **I-3** `s[n-1].lineEnd = L`.
- **I-4** If `n > 0`, the preamble covers exactly lines `1 … s[0].lineStart − 1`.
- **I-5** `parseHeaderLine(s[i].header)` returns the same `type`, `scope`, `value`.
- **I-6** No line of `s[i].body` or of the preamble is a header under the same options (after G-22 when `normalizeLegacy` is on), except a header-looking line that sits inside a fenced code block (G-24…G-27).
- **I-7** `s[i].known === isKnownType(s[i].type)`.
- **I-8** Counters are non-negative integers; when `normalizeLegacy` is false, `legacyNormalized = 0`, and when true, `legacyIgnored = 0`. `escapedMarker` counts lines whose first text is the literal escape `\u2afb` / `\u2AFB`.

Note on I-1 and blank lines: `lineEnd` covers trailing blank lines even though `body` trims them. Renderers that map line ranges back to source (export, copy-section) MUST use `lineStart…lineEnd`, not `body.split("\n").length`.

## 4. Round-trip

- **P-4** Concatenating `preamble`, and for each section `header + "\n" + body`, reproduces the normalised input up to trailing blank lines per block and trailing whitespace per line. Export (Phase 3) MUST rely on this property and MUST emit `⫻`, never a legacy sigil.
