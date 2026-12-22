---
name: Spec & Parser Coherence
description: Check OCS spec, Chrome parser, and preview workbench stay aligned with t333 canon.
intent: Keep specification, Chrome parser/adapters, and the preview workbench coherent with t333 OCS Space-format canon so marker or parser drift is caught before it ships.
emoji: ⫻
engine: copilot
strict: true
on:
  pull_request:
    paths:
      - specification/**
      - extensions/chrome/**
      - apps/preview/**
  schedule: weekly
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
    - grep
    - head
    - jq
    - ls
    - node
    - tail
    - wc
  edit: false
steps:
  - name: Run OCS conformance vectors
    id: vectors
    continue-on-error: true
    run: |
      mkdir -p /tmp/gh-aw/agent
      set +e
      node specification/tools/run-vectors.mjs > /tmp/gh-aw/agent/vectors.txt 2>&1
      echo $? > /tmp/gh-aw/agent/vectors.exit
      set -e
      echo "vectors_exit=$(cat /tmp/gh-aw/agent/vectors.exit)"
safe-outputs:
  add-comment:
    max: 1
    hide-older-comments: true
  create-issue:
    title-prefix: "[spec-coherence] "
    max: 1
    close-older-issues: true
    close-older-key: spec-coherence
timeout-minutes: 20
---

# Spec & Parser Coherence

This run was triggered by `${{ github.event_name }}` in `${{ github.repository }}`.

## Intent

Keep `specification/`, `extensions/chrome/` (parser and adapters), and `apps/preview/` aligned with the t333 OCS Space-format canon. Only `⫻` (U+2AFB) opens a section header. Flag legacy `×` (U+00D7) section openers, parser/spec drift, and conformance-vector failures.

## Evidence

1. Read `/tmp/gh-aw/agent/vectors.txt` and `/tmp/gh-aw/agent/vectors.exit`. The runner is `node specification/tools/run-vectors.mjs`. If those files are missing, run that command once and inspect stdout, stderr, and the exit code.
2. Read `specification/01-space-format.md`, `specification/02-parse-model.md`, `specification/04-site-adapters.md`, `specification/07-conformance.md`, and `specification/08-proposals.md`.
3. Compare parser behaviour and marker policy in:
   - `extensions/chrome/src/content/parser.js`
   - `extensions/chrome/src/content/adapters.js`
   - `apps/preview/src/lib/ocs/canon.ts`
   - `apps/preview/src/lib/ocs/parser.ts`
4. Search in-scope source and spec files for section openers. Treat a line-start `×` (U+00D7) or `⨻` (U+2A3B) used as a header marker as drift unless the file is documenting legacy normalisation (`normalizeLegacy`) or a fixture that exists to prove those sigils are ignored.
5. Check that Chrome and preview parsers agree with the spec on: exclusive U+2AFB marker, header grammar, known types, and adapter host/manifest consistency already covered by the vector runner.

Do not modify repository files. Do not execute any other project scripts.

## Required effects

Keep the report concise and actionable: pass/fail, vector exit code, each drift item with file path and a one-line fix.

- **Pull request runs** (`pull_request`): post one `add-comment` on the triggering PR. Include a short pass summary when everything is aligned.
- **Scheduled or manual runs** (`schedule`, `workflow_dispatch`): if vectors failed or drift was found, search open issues titled with `[spec-coherence]` first. If an open issue already covers the same findings, call `noop` with that issue number. Otherwise create one issue with `create-issue`. If everything is aligned, call `noop` with a brief reason.

## No-op and incomplete cases

- Call `noop` when a scheduled/manual run finds no vector failures and no canon drift.
- Call `report_incomplete` if the vector runner cannot be executed and its output cannot be recovered.
- Do not open Discussions. This repository has Discussions disabled; use issues only.
- Do not create an issue from a pull request run.
