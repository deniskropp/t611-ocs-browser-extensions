# 08 · Proposals and open questions

Not normative. Each item needs an explicit decision (accept / reject / defer) before it changes 01–07. Accepting one means: ADR in `docs/adr/`, rule text updated, vectors updated, both parsers changed in the same PR.

Phase 3 implemented three of these in code and recorded ADRs. Formal ratification is still a maintainer decision; the shipped behaviour is what 01–07 now describe.

| ID | Topic | Proposal | Impact | Status |
|---|---|---|---|---|
| **P-1** | Code fences | Lines inside ```` ``` ```` / `~~~` fences (text) and `<pre>`/`<code>` (DOM) are never headers. Lets users quote OCS examples without them being parsed. | MAJOR (changes `fence-unaware` vector) | open · keep shipped behaviour |
| **P-2** | Split headers | In the DOM, reconstruct the header line from the full line's text across inline elements (`<strong>`, `<code>`, `<a>`) before matching, then wrap the covering range. | C2 only; no vector change | open · L-1 stays a known limitation |
| **P-3** | Nesting | Allow `⫻type/scope/sub:value` (multi-level scope, `scope` keeps the `/`-joined path) and derive outline depth from scope depth. Roadmap Phase 3 "nested sections". | Was MINOR in this table; adding vectors a 0.3 parser fails is MAJOR under spec versioning | implemented in v0.3.0 / spec 0.4.0-draft · ADR 0001 · needs ratification |
| **P-4** | Escape lint | Count literal `\u2afb` at line start as `escapedMarker` (new counter) so the UI can warn; t333 SPEC §2 already forbids it. | MINOR (new optional field) | open · treated as prose silently |
| **P-5** | Legacy discovery | When `normalizeLegacy` is on, adapters also pre-filter on `×`/`⨻` at line start (A-5) so legacy-only messages are found. | C2 only | open · legacy-only messages are not rendered |
| **P-6** | Section ids | Give each section a stable id `ocs-<msgIndex>-<sectionIndex>-<type>` for deep links, copy-section and bookmarks. | MINOR | implemented in v0.3.0 · ADR 0002 · needs ratification |
| **P-7** | Fold state | Persist manual fold state per message (keyed by a hash of the header list) in `chrome.storage.session`. | MINOR (new setting) | open · fold state lost on re-render |
| **P-8** | Overlay mode | Optional overlay that re-renders the message from `ParseResult` instead of mutating host DOM, for hosts where D-2 restoration fights the framework. | new C2 profile | implemented in v0.3.0 as opt-in `overlayEnabled` · ADR 0003 · needs ratification |
| **P-9** | `x-t611` namespace | Ratify 06 as normative, starting with `fold` and `version`. | MINOR | open · proposed |

Open questions:

- **Q-1** Should `known` include scopes, i.e. warn on `⫻data/banana`? t333 has no scope registry today. Nested paths make this broader (`⫻data/obj/item`).
- **Q-2** Should the type registry live in t333 (canon) instead of here? Today it is mirrored in two parsers.
- **Q-3** Is user-authored content (user turns, not only assistant turns) in scope for rendering?

Phase 3 notes that are not proposals:

- Theming presets, structured export/copy, and per-site CSS shipped without a prior 08 entry. They are documented in 03 and 05.
- t333 canon is unchanged: only U+2AFB opens a section. Multi-level scopes extend the display grammar in 01; they do not add a second marker.
