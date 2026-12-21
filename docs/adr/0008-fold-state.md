# ADR 0008 · Session fold state

**Status:** accepted  
**Proposal:** P-7  
**Date:** 2026-12-21

## Context

Manual folds were lost on re-render and streaming. P-6 ids are render-local, so fold state is keyed by a hash of the header list instead.

## Decision

- Persist folded section indexes in `chrome.storage.session`.
- Key the record by a hash of the parsed header list.
- The service worker opens session storage to content scripts with `TRUSTED_AND_UNTRUSTED_CONTEXTS`.
- No new permission is required.

## Consequences

Folds survive a re-scan of the same header list in the current browser session. A changed header list starts from `collapseByDefault` again.
