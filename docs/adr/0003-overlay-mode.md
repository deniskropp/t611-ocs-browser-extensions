# ADR 0003 · OCS mode overlay

**Status:** implemented in extension v0.3.0 · awaiting ratification  
**Proposal:** P-8  
**Date:** 2026-12-19

## Context

In-place collapse mutates host chat DOM. On Grok, ChatGPT, Claude, and Gemini that can fight framework re-renders.

## Decision

Add an opt-in overlay (`overlayEnabled`, default false). It re-renders the saved original message text from `ParseResult` in `#ocs-overlay`. Open from the message toolbar, the outline, or Alt+M. Close with Escape, Close, or the backdrop. Focus moves to Close and returns on dismiss.

In-place rendering stays the default.

## Consequences

Users can read a clean Space layout without relying on host restoration. The overlay is excluded from adapter discovery and the mutation loop (D-13).
