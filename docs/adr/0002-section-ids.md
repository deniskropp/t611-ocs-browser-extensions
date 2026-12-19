# ADR 0002 · Section ids

**Status:** implemented in extension v0.3.0 · awaiting ratification  
**Proposal:** P-6  
**Date:** 2026-12-19

## Context

Copy-section, outline jumps, and later bookmarks need a stable DOM id.

## Decision

Each in-place section gets `id="ocs-<msgIndex>-<sectionIndex>-<type>"`. Overlay sections use `ocs-overlay-<sectionIndex>-<type>`. Ids are prefixed `ocs-` (D-7).

## Consequences

Copy and export can target one section without scraping host markup. Ids are render-local, not persisted bookmarks.
