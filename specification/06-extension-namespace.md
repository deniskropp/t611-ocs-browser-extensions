# 06 · Extension namespace `⫻x-t611/…`

**Status: proposed.** Nothing here is shipped. Per t333 SPEC §4, t611 owns the namespace `x-t611`; sections in it are already *known* (G-17) and render as ordinary headers today. This document reserves scopes so producers (agents writing OCS replies) and the display can agree on hints without touching the canon core.

## 1. Rules

- **N-1** `⫻x-t611/<scope>[:value]` sections are **display directives**. They apply to the message they appear in, never to other messages or the page.
- **N-2** A renderer that does not implement a scope MUST render the section as an ordinary known section (graceful degradation).
- **N-3** Directives MUST NOT trigger network requests, script execution, or changes to settings in storage. They only change presentation of the current message.
- **N-4** The body of a directive section is shown to the user like any other body (no hidden content).

## 2. Reserved scopes

| Header | Body | Effect |
|---|---|---|
| `⫻x-t611/fold:<types>` | — | comma-separated types to start folded in this message, e.g. `⫻x-t611/fold:data,trace` |
| `⫻x-t611/theme:<name>` | — | request a named theme (`ocs`, `mono`, `high-contrast`) for this message; user setting wins on conflict |
| `⫻x-t611/outline:<label>` | — | title shown for this message's group in the outline |
| `⫻x-t611/export:<format>` | — | preferred export format (`md`, `txt`, `kl`) for Phase 3 export |
| `⫻x-t611/version:<semver>` | — | spec version the producer targets; renderer MAY warn on MAJOR mismatch |

Unlisted scopes under `x-t611` are reserved for future MINOR versions.
