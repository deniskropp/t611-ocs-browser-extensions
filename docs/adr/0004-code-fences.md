# ADR 0004 · Code fences

**Status:** accepted  
**Proposal:** P-1  
**Date:** 2026-12-21

## Context

Quoted OCS examples inside Markdown fences were parsed as real sections. Spec 0.4 documented that as `fence-unaware`. Research recommended accepting P-1 before a 1.0 display contract.

## Decision

- Track CommonMark fences in both parsers (` ``` ` and `~~~`).
- Lines inside a fence never open a section, never count as malformed, and are not rewritten by `normalizeLegacy`.
- The highlighter skips text inside `pre` and `code`.
- Flip the golden vector to `fence-aware` and add tilde, nested, and unclosed fence vectors.

## Consequences

A 0.4 parser fails the new vectors, so the spec version is 1.0.0-draft. Canon notation is unchanged: only U+2AFB opens a section.
