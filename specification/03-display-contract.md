# 03 · Display contract

Normative for any surface that renders Space-format inside a host page (extension content script, preview app message view).

## 1. Principles

- **D-1 Non-destructive.** The renderer MUST NOT change the text content of a message: `el.textContent` before and after rendering differs only by injected control glyphs (`▾`/`▸` toggle buttons).
- **D-2 Reversible.** Disabling the display (global or per-site) MUST visually restore the host rendering via the root class `ocs-display-off` without a page reload. Changing a setting that affects structure (`normalizeLegacy`, `collapseByDefault`) MUST re-render from the saved original HTML of each root, not on top of the previous render.
- **D-3 Idempotent.** Processing an already-processed root whose text has not changed MUST be a no-op. The shipped stamp is `data-ocs-stamp = textContent` plus a settings generation counter.
- **D-4 Scoped.** The renderer only touches message roots returned by the site adapter (04) and its own UI elements. It MUST NOT touch `textarea`, `input`, `select`, `form` content or a `contenteditable` region other than the root itself.
- **D-5 Line-start only.** In the DOM a header is recognised only when the marker begins a line: at the start of a text node that starts a line (previous sibling absent, `<br>`, or a block/flex/list-item/table element) or immediately after an LF inside a text node. The matched text MUST then satisfy `parseHeaderLine`.

## 2. DOM output

Header line → wrapped in a span; section → header block plus following siblings wrapped together.

```html
<span class="ocs-section [ocs-collapsed]" data-ocs-type="cmd">
  <!-- header block: the header span or its nearest ancestor that contains no other header -->
  <span class="ocs-section-header ocs-type-cmd"
        data-ocs-type="cmd" data-ocs-scope="exec" data-ocs-value="Aurora"
        data-ocs-known="true" title="OCS · cmd">
    <button type="button" class="ocs-collapse-btn"
            aria-expanded="true" aria-label="Fold section">▾</button>⫻cmd/exec:Aurora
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
| `.ocs-collapsed` | — | body hidden; header stays visible |
| `.ocs-section-body` | — | omitted when the section has no following nodes |
| `data-ocs-processed`, `data-ocs-stamp` | on the message root | D-3 |
| `html.ocs-display-off` | — | D-2 kill switch; all styling MUST be gated on its absence |
| `.ocs-flash` | — | transient (≤ 1.2 s) highlight after a jump |

- **D-7** All injected class names and ids are prefixed `ocs-`. No Shadow DOM (decision v0.2.0: type colour inherits host text colour).
- **D-8** Header text inside the span equals the trimmed header line; trailing whitespace stays outside as a text node.

## 3. Outline panel

- **D-9** One panel per document: `#ocs-outline-panel`, with a list of buttons `.ocs-outline-item.ocs-type-<t>`, label `sectionLabel(...)`, `title` = full header text.
- **D-10** The outline lists headers in document order across all roots. Unknown types are omitted unless `showUnknown` is true.
- **D-11** Hidden when the display is off, when there are no listed headers, or when `outlineOpen` is false. In the last case a reopen button `#ocs-outline-reopen` (label `⫻`) is shown.
- **D-12** Clicking an item scrolls the header to the vertical centre (smooth), flashes it, and makes it the active item (`.ocs-outline-active`).
- **D-13** Outline and reopen button are excluded from parsing, adapter discovery and mutation handling, so they can never feed back into the render loop.

## 4. Keyboard

Shortcuts fire only with `Alt` and without `Ctrl`/`Meta`, and never while focus is in `textarea`, `input`, `select` or `contenteditable` (**D-14**). Matching uses `event.code` so non-US layouts work.

| Keys | Action |
|---|---|
| `Alt+J` / `Alt+K` | next / previous listed header (wraps) — sets active |
| `Alt+[` | fold the active section (or the first, if none is active) |
| `Alt+]` | unfold the active section |
| `Alt+O` | toggle outline; persisted as `outlineOpen` |

## 5. Mutation handling

- **D-15** A single `MutationObserver` on `document.body` (`childList`, `subtree`, `characterData`) schedules a re-scan, debounced to **150 ms** after the last relevant mutation. Mutations inside the outline/reopen elements are not relevant.
- **D-16** Streaming responses MUST converge: once the host stops mutating a root, the final render equals a render of the final text from scratch (follows from D-2 and D-3).
- **D-17** Performance budget (target, not yet measured): a re-scan of 50 roots × 20 sections SHOULD finish in < 16 ms on a mid-range laptop. Measuring this is part of Phase 3 preview-app QA.

## 6. Accessibility

- **D-18** Toggle buttons are real `<button type="button">` with `aria-expanded` and an `aria-label` that names the action ("Fold section" / "Expand section").
- **D-19** Type colour MUST NOT be the only carrier of meaning; the header text itself always shows the type. Colours SHOULD reach WCAG AA contrast against both light and dark host backgrounds (theming, Phase 3).

## 7. Known limitations (shipped)

- **L-1** A header split across inline elements (e.g. markdown rendered as `⫻data/<strong>obj</strong>`) is matched on the first text node only and is usually not recognised. See P-2.
- **L-2** Marker lines inside rendered code blocks are highlighted like any other line. See P-1.
