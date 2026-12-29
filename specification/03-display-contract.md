# 03 · Display contract

Normative for any surface that renders Space-format inside a host page (extension content script, preview app message view).

## 1. Principles

- **D-1 Non-destructive.** The renderer MUST NOT change the text content of a message except for injected controls: fold glyphs (`▾`/`▸`), per-section Copy labels, and the message toolbar (Copy / MD / TXT / OCS mode).
- **D-2 Reversible.** Disabling the display (global or per-site) MUST visually restore the host rendering via the root class `ocs-display-off` without a page reload. Changing a setting that affects structure (`normalizeLegacy`, `collapseByDefault`) MUST re-render from the saved original HTML of each root, not on top of the previous render.
- **D-3 Idempotent.** Processing an already-processed root whose text has not changed MUST be a no-op. The shipped stamp is `data-ocs-stamp = textContent` plus a settings generation counter.
- **D-4 Scoped.** The renderer only touches message roots returned by the site adapter (04) and its own UI elements. It MUST NOT touch `textarea`, `input`, `select`, `form`, `pre`, or `code` content or a `contenteditable` region other than the root itself.
- **D-5 Line-start only.** In the DOM a header is recognised only when the marker begins a line: at the start of a text node that starts a line (previous sibling absent, `<br>`, or a block/flex/list-item/table element) or immediately after an LF inside a text node. The matched text MUST then satisfy `parseHeaderLine`.

## 2. DOM output

Header line → wrapped in a span; section → header block plus following siblings wrapped together.

```html
<span class="ocs-section [ocs-collapsed]" data-ocs-type="cmd">
  <!-- header block: the header span or its nearest ancestor that contains no other header -->
  <span class="ocs-section-header ocs-type-cmd"
        data-ocs-type="cmd" data-ocs-scope="exec" data-ocs-value="Aurora"
        data-ocs-known="true" data-ocs-depth="1" title="OCS · cmd">
    <button type="button" class="ocs-collapse-btn"
            aria-expanded="true" aria-label="Fold section">▾</button>⫻cmd/exec:Aurora
    <button type="button" class="ocs-copy-btn" aria-label="Copy section">Copy</button>
  </span>
  <span class="ocs-section-body">…host nodes up to the next header block…</span>
</span>
```

| Hook | Values | Rule |
|---|---|---|
| `.ocs-section-header` | — | one per recognised header (D-5) |
| `.ocs-type-<t>` | `t` = type with `[^a-z0-9-]` removed, or `unknown` | **D-6** unknown types get `ocs-type-unknown`, rendered dim |
| `data-ocs-type/scope/value` | strings from `parseHeaderLine` | exact, unescaped |
| `data-ocs-known` | `"true"` / `"false"` | G-17 |
| `.ocs-section` | — | wraps header block + body |
| `data-ocs-depth` | integer | nest depth from same-type scope prefixes |
| `.ocs-collapsed` | — | body hidden; header stays visible |
| `.ocs-ancestor-collapsed` | — | section hidden because an ancestor is folded |
| `.ocs-copy-btn` | — | copies that section with its `⫻` marker |
| `.ocs-message-tools` | — | per-message Copy / Markdown / Text / OCS mode |
| `.ocs-section-body` | — | omitted when the section has no following nodes |
| `data-ocs-processed`, `data-ocs-stamp` | on the message root | D-3 |
| `html.ocs-display-off` | — | D-2 kill switch; all styling MUST be gated on its absence |
| `.ocs-flash` | — | transient (≤ 1.2 s) highlight after a jump |

- **D-7** All injected class names and ids are prefixed `ocs-`. No Shadow DOM (decision v0.2.0: type colour inherits host text colour).
- **D-8** Header text inside the span, excluding injected controls, equals the trimmed header line; trailing whitespace stays outside as a text node.

## 3. Outline panel

- **D-9** One panel per document: `#ocs-outline-panel`, with a list of buttons `.ocs-outline-item.ocs-type-<t>`, label `sectionLabel(...)`, `title` = full header text. Nested items indent by `data-ocs-depth`. The panel also offers Copy, Markdown export, Text export, and OCS mode for the active message.
- **D-10** The outline lists headers in document order across all roots. Unknown types are omitted unless `showUnknown` is true.
- **D-11** Hidden when the display is off, when there are no listed headers, or when `outlineOpen` is false. In the last case a reopen button `#ocs-outline-reopen` (label `⫻`) is shown.
- **D-12** Clicking an item scrolls the header to the vertical centre (smooth), flashes it, and makes it the active item (`.ocs-outline-active`).
- **D-13** Outline, reopen button, overlay, toast, message toolbar and injected site CSS are excluded from parsing, adapter discovery and mutation handling, so they can never feed back into the render loop.

## 4. Keyboard

Shortcuts fire only with `Alt` and without `Ctrl`/`Meta`, and never while focus is in `textarea`, `input`, `select` or `contenteditable` (**D-14**). Matching uses `event.code` so non-US layouts work.

| Keys | Action |
|---|---|
| `Alt+J` / `Alt+K` | next / previous listed header (wraps) — sets active |
| `Alt+[` | fold the active section (or the first, if none is active) |
| `Alt+]` | unfold the active section |
| `Alt+O` | toggle outline; persisted as `outlineOpen` |
| `Alt+M` | toggle OCS mode overlay when `overlayEnabled` is true |
| `Escape` | close the OCS mode overlay |

## 5. Mutation handling

- **D-15** A single `MutationObserver` on `document.body` (`childList`, `subtree`, `characterData`) schedules a re-scan, debounced to **150 ms** after the last relevant mutation. Mutations inside the outline/reopen elements are not relevant.
- **D-16** Streaming responses MUST converge: once the host stops mutating a root, the final render equals a render of the final text from scratch (follows from D-2 and D-3).
- **D-17** Performance budget (target, not yet measured): a re-scan of 50 roots × 20 sections SHOULD finish in < 16 ms on a mid-range laptop. Measuring this is part of Phase 3 preview-app QA.

## 6. Accessibility

- **D-18** Toggle buttons are real `<button type="button">` with `aria-expanded` and an `aria-label` that names the action ("Fold section" / "Expand section").
- **D-19** Type colour MUST NOT be the only carrier of meaning; the header text itself always shows the type. Colours SHOULD reach WCAG AA contrast against both light and dark host backgrounds. Theme presets (`ocs`, `mono`, `high-contrast`, `host`) are selected in settings and applied with `data-ocs-theme` on `<html>`. Injected UI still uses no Shadow DOM and prefixed `ocs-` classes so header text inherits host colour.

## 8. Overlay, export, and site CSS

- **D-20** When `overlayEnabled` is true, each processed message MAY open `#ocs-overlay`, a dialog that re-renders the saved original text from `ParseResult`. That saved text is `readMessageText` (A-8), not the host bubble's raw `textContent`. Escape and the Close control dismiss it. Focus moves to Close on open and returns to the opener on close. A folded overlay section shows a clamped body preview on hover and when focus is inside that section.
- **D-21** Copy and export MUST emit U+2AFB, never a legacy sigil. Copy section emits `header` plus `body`. Copy message and plain-text export reconstruct from the parse result. Markdown export keeps the marker on each heading.
- **D-22** `siteCss[adapterId]` is injected as `#ocs-site-css` for the matched site only, and only while the display is on. CSS for other sites MUST NOT be applied.
- **D-23** `⫻x-t611/fold:<types>` starts sections of those types folded in that message. A later session fold record (P-7) replaces that initial state.
- **D-24** `⫻x-t611/version:<semver>` MUST show a warning when the producer MAJOR differs from the display spec MAJOR. Rendering continues.

## 7. Known limitations (shipped)

- **L-1** Closed. The highlighter reconstructs a logical line across inline elements before matching (P-2).
- **L-2** Closed. Marker lines inside `pre`/`code` and CommonMark fences are not headers (P-1, G-24…G-27, D-4).
