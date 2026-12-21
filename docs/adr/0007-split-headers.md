# ADR 0007 · Split inline headers

**Status:** accepted  
**Proposal:** P-2  
**Date:** 2026-12-21

## Context

Hosts often wrap part of a header in `<strong>`, `<code>`, or `<a>`. Spec L-1 recorded that the highlighter only saw the first text node.

## Decision

Before the single-node highlight pass, reconstruct the logical line across inline siblings. If that line is a header and the first text node does not already contain the whole header, wrap the covering range.

## Consequences

L-1 is closed for ordinary inline splits. Fence and `pre`/`code` exclusion from P-1 still wins.
