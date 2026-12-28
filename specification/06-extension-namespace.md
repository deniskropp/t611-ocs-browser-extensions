# 06 · Extension namespace `⫻x-t611/…`

**Status: normative.** Per t333 SPEC §4, t611 owns the namespace `x-t611`. Sections in it are *known* (G-17). This document defines the display directives the renderer understands.

## 1. Rules

- **N-1** `⫻x-t611/<scope>[:value]` sections are **display directives**. They apply to the message they appear in, never to other messages or the page.
- **N-2** A renderer that does not implement a scope MUST render the section as an ordinary known section (graceful degradation).
- **N-3** Directives MUST NOT trigger network requests, script execution, or changes to settings in storage. They only change presentation of the current message.
- **N-4** The body of a directive section is shown to the user like any other body (no hidden content).

## 2. Shipped scopes

| Header | Body | Effect |
|---|---|---|
| `⫻x-t611/fold:<types>` | — | comma-separated types to start folded in this message, e.g. `⫻x-t611/fold:data,trace`. Session fold state (P-7) wins after a manual toggle. |
| `⫻x-t611/version:<semver>` | — | spec version the producer targets. The renderer MUST warn on MAJOR mismatch and MUST still render the message. |
| `⫻x-t611/export:kl` | — | preferred KickLang export. Rules live in [09](09-export-kl.md). |

## 3. Reserved scopes

| Header | Body | Effect |
|---|---|---|
| `⫻x-t611/theme:<name>` | — | request a named theme (`ocs`, `mono`, `high-contrast`) for this message; user setting wins on conflict. Reserved until a later MINOR. |
| `⫻x-t611/outline:<label>` | — | title shown for this message's group in the outline. Reserved until a later MINOR. |
| `⫻x-t611/export:<format>` | — | preferred export format other than `kl`. Reserved until a later MINOR. |

Unlisted scopes under `x-t611` are reserved for future MINOR versions.
