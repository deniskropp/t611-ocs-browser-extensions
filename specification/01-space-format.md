# 01 · Space-format grammar

Normative. Inherits t333 SPEC §2 (Notation) and §4 (Extensions).

## 1. Marker

- **G-1** The only section marker is `⫻` (U+2AFB). Encoded as UTF-8 it is `E2 AB BB`.
- **G-2** `×` (U+00D7) and `⨻` (U+2A3B) are **legacy sigils**. They MUST NOT open a section unless the user has enabled `normalizeLegacy` (see §6).
- **G-3** The literal escape text `\u2afb` / `\u2AFB` is not a marker. A parser MUST treat it as prose and MUST increment `escapedMarker` when that escape is the first text of a line (P-4).

## 2. Line model

The input is a string. Before matching, a parser MUST:

- **G-4** strip a single leading U+FEFF (BOM);
- **G-5** normalise `CRLF` and lone `CR` to `LF`, then split on `LF`;
- **G-6** remove trailing spaces and tabs (`[ \t]+$`) from every line. Other trailing whitespace (e.g. U+00A0) is kept.

Line numbers are **1-based** and refer to lines after G-5.

## 3. Header grammar

A line is a **header candidate** when its first code point is `⫻`. Nothing — not even whitespace — may precede the marker (**G-7**). A candidate is a **header** when the whole line matches `header` below; otherwise it is **malformed** (**G-8**).

```abnf
header     = MARKER type [ "/" scope ] [ ":" *WSP value ]
MARKER     = %x2AFB
type       = ALPHA *( ALPHA / DIGIT / "_" / "-" )
scope      = segment *( "/" segment )
segment    = ALPHA *( ALPHA / DIGIT / "_" / "-" / "." )
value      = *( %x00-09 / %x0B-10FFFF )        ; rest of line, any code point except LF
WSP        = %x20 / %x09
```

Equivalent ECMAScript regular expression (shipped):

```js
/^\u2AFB([A-Za-z][\w-]*)(?:\/([A-Za-z][\w.-]*(?:\/[A-Za-z][\w.-]*)*))?(?::\s*(.*))?$/
```

> Note: ECMAScript `\w` is ASCII-only (`[A-Za-z0-9_]`), so types and scopes are ASCII. `value` is unrestricted and MAY itself contain `⫻`.

- **G-9** `type` is compared and stored **lower-cased**. `scope` and `value` keep their case.
- **G-10** `value` is trimmed of leading and trailing whitespace. A trailing `:` with nothing after it gives `value = ""`.
- **G-11** Header forms are `⫻type`, `⫻type/scope`, `⫻type:value`, and `⫻type/scope:value`, where `scope` MAY be a `/`-joined path of one or more segments (`⫻data/obj/x`). Each segment MUST start with a letter. Empty segments (`⫻data/obj/`) and segments that start with a digit (`⫻data/obj/9x`) are malformed. `scope` is stored as the joined path. Sections stay flat (G-16); display depth is derived from the path.
- **G-12** A `⫻` that is not the first code point of a line is prose and MUST NOT be counted as malformed.

### Examples

| Line | Result |
|---|---|
| `⫻cmd/exec:Aurora` | header · type `cmd` · scope `exec` · value `Aurora` |
| `⫻DATA/Obj:Mixed` | header · type `data` · scope `Obj` · value `Mixed` |
| `⫻data/obj/item:alpha` | header · type `data` · scope `obj/item` · value `alpha` |
| `⫻cmd/mode:` | header · value `""` |
| `⫻ wrong` | malformed (space after marker) |
| `⫻data/` | malformed (empty scope) |
| `⫻data/obj/` | malformed (empty nested segment) |
| `⫻data/obj/9x` | malformed (segment must start with a letter) |
| `⫻9x` | malformed (type must start with a letter) |
| `  ⫻data:x` | prose (G-7), not malformed |
| `5 × 3` | prose |

## 4. Sections

- **G-13** A header opens a section. The section's body is every following line up to, but excluding, the next header or end of input.
- **G-14** Lines before the first header form the **preamble**.
- **G-15** Malformed candidates and ignored legacy lines stay in the body (or preamble) as literal text.
- **G-16** Sections are flat. There is no closing marker; `⫻end/…` is an ordinary type with conventional meaning, not a terminator. Nesting is a display concern derived from same-type scope prefixes, not a second parse tree.

## 5. Type registry

- **G-17** A type is **known** if it is in the registry below or matches `^x-t\d+$` (canon extension namespace, t333 SPEC §4).

| Type | Conventional meaning (informative) |
|---|---|
| `data` | payloads: `obj`, `tas`, `ptas`, `state`, `trace`, `insight`, `consent` |
| `cmd` | directives: `exec`, `halt`, `mode`, `lang` |
| `logic` | control and validation, incl. `logic/consent` |
| `flow` | execution sequences |
| `plan` | plans |
| `display` | presentation hints |
| `context` | context frames |
| `protocol` | protocol statements |
| `query` | questions to the system |
| `end` | end of a flow or block |
| `kicklang` | KickLang code or headers |
| `team` | agent roles |
| `layer` | layer definitions |
| `rule` | rules |
| `spec` | specifications |
| `tas` | task-agnostic steps |

- **G-18** Scopes are not types. `obj`, `tas`, `mode`, `header` etc. are only meaningful after `/`.
- **G-19** Unknown types are still headers (they open sections). Known-ness affects display only (see 03 D-6).
- **G-20** Registry changes are MINOR spec changes and MUST be mirrored in every shipped parser in the same change.

## 6. Code fences

- **G-24** A parser MUST track CommonMark fenced code blocks. An opening fence is a line with 0–3 leading spaces, then three or more `` ` `` or `~` characters. A backtick fence MUST NOT have a backtick in its info string.
- **G-25** A closing fence uses the same character as the opener, at least as many ticks, 0–3 leading spaces, and only trailing spaces or tabs.
- **G-26** Lines inside a fence, including the opener and closer, MUST NOT open a section, MUST NOT count as malformed, and MUST NOT be rewritten by `normalizeLegacy`. An unclosed fence runs to the end of input.
- **G-27** A shorter fence, or a fence of the other character, does not close an open fence.

## 7. Legacy sigils

A line is a **legacy candidate** when its first code point is `×` or `⨻` **and** the second is an ASCII letter (`/^[\u00D7\u2A3B](?=[A-Za-z])/`).

- **G-21** With `normalizeLegacy = false` (default) a legacy candidate is prose; the parser increments `legacyIgnored`.
- **G-22** With `normalizeLegacy = true` the first code point is replaced by `⫻`, `legacyNormalized` is incremented, and the rewritten line is matched as a header candidate. The stored `header` field holds the rewritten line.
- **G-23** `× 3` (sigil + space) is never a legacy candidate; arithmetic prose stays untouched in both modes.
