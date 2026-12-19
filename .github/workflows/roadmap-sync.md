---
name: Roadmap Sync & Phase 3 Tracking
description: Publish a Phase 3 progress snapshot from the roadmap, proposals, PRs, and commits.
intent: Keep maintainers oriented on Phase 3 by publishing a current snapshot of shipped, in-flight, and still-open Enhanced deliverables plus spec proposals that still need ratification.
emoji: 🗺️
engine: copilot
strict: true
on:
  schedule: weekly
  push:
    branches: [main]
    paths:
      - ROADMAP.md
      - specification/08-proposals.md
  workflow_dispatch:
permissions:
  contents: read
  issues: read
  pull-requests: read
checkout:
  fetch-depth: 0
network:
  allowed: []
tools:
  github:
    mode: gh-proxy
    toolsets: [default]
  bash:
    - cat
    - find
    - git
    - grep
    - head
    - jq
    - ls
    - tail
    - wc
  edit: false
  cache-memory:
    key: roadmap-sync
    retention-days: 30
safe-outputs:
  create-issue:
    title-prefix: "[roadmap] "
    max: 1
    close-older-issues: true
    close-older-key: roadmap-phase3
timeout-minutes: 20
---

# Roadmap Sync & Phase 3 Tracking

This run was triggered by `${{ github.event_name }}` in `${{ github.repository }}`.

## Intent

Produce a crisp Phase 3 progress snapshot: what shipped, what is in flight, what is still open, and which spec proposals still need ratification.

## Evidence window

- Push or manual runs: current `main` plus activity since the previous successful snapshot when that snapshot is known.
- Weekly runs: last 7 full days ending at run start (UTC), plus the current state of Phase 3 regardless of that window.

Grouping: shipped / in flight / still open / proposals needing ratification.

Dedup key: `roadmap-phase3`.

## Sources

1. Read `ROADMAP.md`, especially Phase 3 "Enhanced" deliverables and section 8 "Next Immediate Actions".
2. Read `specification/08-proposals.md`.
3. Compare those documents against:
   - recent merged pull requests
   - commits on `main`
   - open issues and open pull requests
4. Load `/tmp/gh-aw/cache-memory/roadmap-sync.json` if it exists. It may contain the previous snapshot SHA, issue number, and a short status fingerprint.

Use `gh` for GitHub reads. Do not modify repository files.

Phase 3 items to track:

- Theming aligned with the OCS visual language
- Nested or multi-level sections
- Structured message export (Markdown / plain text with section markers)
- Copy section or full message with preserved `⫻` markers
- Optional OCS-mode overlay
- Per-site custom CSS injection points
- Preview workbench in `apps/preview/`
- Ratify or reject proposals in `specification/08-proposals.md`

## Required effects

Create one issue with `create-issue`. Title after the `[roadmap] ` prefix should name Phase 3 and the snapshot date (UTC). Body must be at least 20 characters and include:

- a 2–4 sentence overview
- shipped
- in flight
- still open
- proposals needing ratification
- evidence links to PRs, commits, or issues

`close-older-issues` replaces the previous snapshot.

Before finishing, write `/tmp/gh-aw/cache-memory/roadmap-sync.json` with `headSha`, `issueTitle`, `fingerprint`, and `updatedAt` using `YYYY-MM-DD-HH-MM-SS` (no colons).

## No-op and incomplete cases

- Call `noop` when a previous open `[roadmap]` snapshot already matches the current fingerprint and this run found no new merged PRs, `main` commits, or issue/PR state changes in the evidence window.
- Call `report_incomplete` if `ROADMAP.md` or `specification/08-proposals.md` cannot be read.
- Do not open Discussions. This repository has Discussions disabled; use issues only.
