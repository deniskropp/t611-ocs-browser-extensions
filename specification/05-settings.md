# 05 · Settings

Normative. Schema: [`schemas/settings.schema.json`](schemas/settings.schema.json).

| Key | Type | Default | Effect | Re-render |
|---|---|---|---|---|
| `enabled` | boolean | `true` | global display switch | class toggle only |
| `outlineOpen` | boolean | `true` | outline visible (also written by Alt+O, close/reopen) | outline only |
| `collapseByDefault` | boolean | `false` | new sections start folded | full (D-2) |
| `normalizeLegacy` | boolean | `false` | G-22 | full (D-2) |
| `showUnknown` | boolean | `false` | list unknown types in the outline | outline only |
| `theme` | `"ocs"` \| `"mono"` \| `"high-contrast"` \| `"host"` | `"ocs"` | visual preset (`data-ocs-theme`) | theme attribute |
| `overlayEnabled` | boolean | `false` | show OCS mode controls and Alt+M | toolbar / overlay |
| `sites` | `{ [adapterId]: boolean }` | all `true` | per-site switch | class toggle only |
| `siteCss` | `{ [adapterId]: string }` | all `""` | per-site custom CSS | inject `#ocs-site-css` |

- **S-1 Storage.** The extension stores each key at the top level of `chrome.storage.local` (no sync, no remote). The preview app stores the whole record as JSON under `localStorage["ocs-display-settings-v2"]`.
- **S-2 Seeding.** The background service worker writes defaults for missing keys on install/update and MUST NOT overwrite existing values. Defaults live in one file (`src/shared/defaults.js`) shared by worker, popup and content script.
- **S-3 Reading.** Readers MUST be tolerant: a value of the wrong type falls back to the default; unknown keys are ignored; `sites` is merged over the defaults so a newly added adapter is on.
- **S-4 Live update.** Content scripts react to `chrome.storage.onChanged` (area `local`) without reload.
- **S-5 Privacy.** Settings and rendering are local. The extension requests only the `storage` permission plus the host permissions in 04, and sends no network requests of its own.
