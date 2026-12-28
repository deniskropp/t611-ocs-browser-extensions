# ADR 0011 · Extension namespace

**Status:** accepted  
**Proposal:** P-9  
**Date:** 2026-12-28

## Context

Spec 06 reserved `⫻x-t611/…` display directives while 09 already shipped `export:kl`. P-9 asked to ratify 06 as normative, starting with `fold` and `version`. Leaving 06 proposed after KickLang export shipped made the contract lag the product.

## Decision

- Accept P-9 incrementally.
- Ratify N-1 through N-4 as normative.
- Implement `⫻x-t611/fold:<types>` as a per-message initial fold. Session fold state still wins after the user toggles a section.
- Implement `⫻x-t611/version:<semver>` as a MAJOR mismatch warning. The renderer does not block display.
- Keep `theme`, `outline`, and `export` as reserved scopes. `export:kl` stays specified in 09.
- Directives stay local to the current message and never write settings (N-3).

## Consequences

06 is normative. A producer can fold listed types and declare a target spec version. Unimplemented reserved scopes still render as ordinary known sections (N-2). Spec version is 1.1.0-draft. Canon notation is unchanged: only U+2AFB opens a section.
