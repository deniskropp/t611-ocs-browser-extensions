# 08 · Proposals and open questions

Not normative. Each item needs an explicit decision (accept / reject / defer) before it changes 01–07. Accepting one means: ADR in `docs/adr/`, rule text updated, vectors updated, both parsers changed in the same PR.

| ID | Topic | Proposal | Impact | Default if undecided |
|---|---|---|---|---|
| **P-1** | Code fences | Lines inside ```` ``` ```` / `~~~` fences (text) and `<pre>`/`<code>` (DOM) are never headers. Lets users quote OCS examples without them being parsed. | MAJOR (changes `fence-unaware` vector) | keep shipped behaviour |
| **P-2** | Split headers | In the DOM, reconstruct the header line from the full line's text across inline elements (`<strong>`, `<code>`, `<a>`) before matching, then wrap the covering range. | C2 only; no vector change | L-1 stays a known limitation |
| **P-3** | Nesting | Allow `⫻type/scope/sub:value` (multi-level scope, `scope` keeps the `/`-joined path) and derive outline depth from scope depth. Roadmap Phase 3 "nested sections". | MINOR if `scope` becomes a path string; the malformed count for such lines drops | malformed |
| **P-4** | Escape lint | Count literal `\u2afb` at line start as `escapedMarker` (new counter) so the UI can warn; t333 SPEC §2 already forbids it. | MINOR (new optional field) | treated as prose silently |
| **P-5** | Legacy discovery | When `normalizeLegacy` is on, adapters also pre-filter on `×`/`⨻` at line start (A-5) so legacy-only messages are found. | C2 only | legacy-only messages are not rendered |
| **P-6** | Section ids | Give each section a stable id `ocs-<msgIndex>-<sectionIndex>-<type>` for deep links, copy-section and bookmarks. | MINOR | none |
| **P-7** | Fold state | Persist manual fold state per message (keyed by a hash of the header list) in `chrome.storage.session`. | MINOR (new setting) | fold state lost on re-render |
| **P-8** | Overlay mode | Optional overlay that re-renders the message from `ParseResult` instead of mutating host DOM, for hosts where D-2 restoration fights the framework. | new C2 profile | in-place only |
| **P-9** | `x-t611` namespace | Ratify 06 as normative, starting with `fold` and `version`. | MINOR | proposed |

Open questions:

- **Q-1** Should `known` include scopes, i.e. warn on `⫻data/banana`? t333 has no scope registry today.
- **Q-2** Should the type registry live in t333 (canon) instead of here? Today it is mirrored in two parsers.
- **Q-3** Is user-authored content (user turns, not only assistant turns) in scope for rendering?
