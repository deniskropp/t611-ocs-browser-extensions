# ADR 0001 · Multi-level scopes

**Status:** implemented in extension v0.3.0 / spec 0.4.0-draft · awaiting ratification  
**Proposal:** P-3  
**Date:** 2026-12-19

## Context

Roadmap Phase 3 asks for nested or multi-level sections. Spec 0.3 treated `⫻data/obj/x` as malformed (G-11). t333 SPEC §2 still names `⫻` (U+2AFB) as the only marker and does not add a closing tag.

## Decision

- Accept multi-level scopes. `scope` stores the `/`-joined path.
- Keep sections flat (G-16). Nesting is derived: a later section is a child when it has the same type and its scope is a strict prefix extension of an earlier section, or the earlier section is type-only.
- Folding a parent hides descendant sections. The outline indents by nest depth.
- Empty or invalid segments stay malformed.

## Consequences

A 0.3 parser fails the new `nested-scopes` vector, so the spec version is 0.4.0-draft. Canon notation is unchanged.
