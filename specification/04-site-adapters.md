# 04 · Site adapters

Normative. Schema: [`schemas/site-adapter.schema.json`](schemas/site-adapter.schema.json).

## 1. Record

```ts
type SiteAdapter = {
  id: string;          // /^[a-z][a-z0-9-]*$/, also the key in Settings.sites
  label: string;       // shown in the popup
  hosts: string[];     // bare hostnames; subdomains match
  selectors: string[]; // CSS selectors for message containers, most specific first
};
```

## 2. Host matching

- **A-1** Hostname is lower-cased and a trailing `.` removed. It matches a host entry `h` if it equals `h` or ends with `"." + h`.
- **A-2** First adapter in table order wins. An unmatched host falls back to the first adapter's selectors and is always allowed by the per-site switch (only reachable if the manifest matches more hosts than the table).
- **A-3** Every core host in the table MUST be covered by `content_scripts.matches` and `host_permissions` in `manifest.json`, and vice versa. Optional adapters MUST list `origins` covered by `optional_host_permissions`. The four flagship hosts stay static. (Checked by the runner, see 07.)

## 3. Root discovery

`findMessageRoots(document, adapter)` returns the message roots to render:

- **A-4** Run every selector; invalid selectors are skipped, never thrown.
- **A-5** Keep only elements whose `textContent` contains `⫻`. When `normalizeLegacy` is on, also keep elements whose text has `×` or `⨻` at the start of a line followed by an ASCII letter (P-5).
- **A-6** Exclude elements inside the outline UI, inside `textarea, input, select, form`, or inside a `contenteditable` ancestor other than the element itself (the composer).
- **A-7** **Innermost wins:** drop any candidate that contains another candidate. This keeps a turn wrapper and its markdown body from both being rendered.
- **A-8** Parse, copy, and overlay text come from `readMessageText`, not raw `textContent`. The reader prefers `[data-response-markdown]` when present, drops host chrome (`[data-no-copy]`, `.sr-only`, thinking timers, action rows), and restores a newline at block boundaries so a `⫻` header still starts a line. If the visible markdown body is empty, a hidden pre-wrap source inside that body is used.

## 4. Shipped table (v1.0.0)

| id | hosts | selectors (in order) |
|---|---|---|
| `grok` | `grok.com`, `grok.x.ai` | `[data-testid="assistant-message"]`, `[data-testid="user-message"]`, `[data-testid="message"]`, `[data-message-author-role="assistant"]`, `[role="article"]`, `article` |
| `chatgpt` | `chatgpt.com` | `[data-message-author-role="assistant"]`, `[data-testid^="conversation-turn"]`, `article` |
| `claude` | `claude.ai` | `[data-testid="assistant-message"]`, `.font-claude-response`, `div.standard-markdown`, `article` |
| `gemini` | `gemini.google.com` | `message-content`, `.model-response-text`, `[data-message-author-role="model"]`, `article` |

## 5. Adding a site

A new adapter is a MINOR change and MUST ship together with:

1. the table entry and a default `true` in `Settings.sites` (05);
2. manifest `matches` + `host_permissions` (A-3);
3. a saved DOM fixture of one assistant message under `apps/preview/fixtures/hosts/`, covered by the host-selector probe and the C2 Playwright path;
4. a popup toggle.

Selectors SHOULD target stable attributes (`data-testid`, `data-message-author-role`) before class names, and SHOULD end with a generic fallback (`article`).
