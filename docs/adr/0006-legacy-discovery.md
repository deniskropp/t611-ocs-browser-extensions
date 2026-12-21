# ADR 0006 · Legacy discovery

**Status:** accepted  
**Proposal:** P-5  
**Date:** 2026-12-21

## Context

`findMessageRoots` pre-filtered on U+2AFB only. With `normalizeLegacy` on, a message that used only `×` or `⨻` was never rendered (A-5).

## Decision

When `normalizeLegacy` is true, adapters also keep a root whose text has a legacy sigil at the start of a line followed by an ASCII letter. Default discovery stays U+2AFB-only.

## Consequences

Legacy-only messages render after the user enables normalisation. Arithmetic prose such as `5 × 3` still does not match.
