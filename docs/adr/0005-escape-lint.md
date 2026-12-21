# ADR 0005 · Escape lint

**Status:** accepted  
**Proposal:** P-4  
**Date:** 2026-12-21

## Context

t333 SPEC §2 forbids writing the marker as the literal escape `\u2afb`. Spec 0.4 treated that text as silent prose.

## Decision

Both parsers count a line whose first text is `\u2afb` or `\u2AFB` in `escapedMarker`. The line stays prose. Surfaces MAY warn from that counter.

## Consequences

`ParseResult` gains a required `escapedMarker` integer. Existing vectors set it to `0` unless the input contains the escape.
