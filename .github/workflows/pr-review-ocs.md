---
name: OCS Chrome PR Review
description: Review Chrome, preview, and spec pull requests for Manifest V3, adapters, and Phase 3 safety.
intent: Give maintainers a concise, evidence-based review of OCS Chrome, preview, and specification pull requests focused on Manifest V3 safety, site adapters, and Phase 3 deliverables.
emoji: 🔎
engine: copilot
strict: true
on:
  pull_request:
    types: [opened, synchronize, reopened]
    paths:
      - extensions/chrome/**
      - apps/preview/**
      - specification/**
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
safe-outputs:
  create-issue: false
  add-comment:
    max: 1
    hide-older-comments: true
  create-pull-request-review-comment:
    max: 8
  submit-pull-request-review:
    max: 1
    allowed-events: [COMMENT]
timeout-minutes: 20
---

# OCS Chrome PR Review

Review pull request #${{ github.event.pull_request.number }} in `${{ github.repository }}`.
Trigger: `${{ github.event_name }}`.
Sanitized PR text:

${{ steps.sanitized.outputs.text }}

## Intent

Review the diff for Manifest V3 safety, site-adapter correctness, and Phase 3 OCS deliverables. Keep comments specific, file-backed, and short.

If this run has no pull request context, call `noop` with that reason.

## Scope

Inspect changed files under `extensions/chrome/**`, `apps/preview/**`, and `specification/**`. Use `gh pr diff` / `gh pr view` and local file reads. Do not execute PR scripts, install packages, or modify files.

## Review checklist

### Manifest V3 (`extensions/chrome/manifest.json`)

- `manifest_version` stays 3.
- Host and API permissions stay minimal and match the shipped adapters (`storage` plus the Grok, ChatGPT, Claude, and Gemini hosts).
- No remote code execution: no remotely hosted scripts, `eval`, `new Function`, or unpacked remote modules.
- Preferences stay in `chrome.storage.local`.

### Site adapters

Targets: Grok (`grok.com`, `grok.x.ai`), ChatGPT (`chatgpt.com`), Claude (`claude.ai`), Gemini (`gemini.google.com`).

- Innermost matching container wins.
- MutationObserver use stays debounced; parsing stays cheap.
- Injected class names and ids stay `ocs-` prefixed.
- No Shadow DOM that would break host text-colour inheritance.
- Adapter hosts stay consistent with manifest `matches` and `host_permissions`.

### Phase 3 deliverables and safety

When the diff touches these areas, check:

- OCS visual theming beyond type colours
- Nested or multi-level section parsing and rendering
- Structured export and section copy that preserve `⫻` (U+2AFB) markers intact
- Optional OCS-mode overlay cleanliness and reversibility
- Per-site custom CSS injection: sanitization, scoping, no XSS, no host-page breakage

Also flag any parser or spec change that lets `×` (U+00D7) open a section. Canon allows only U+2AFB unless `normalizeLegacy` is explicitly on.

## Output

- Post one conversation summary with `add-comment`.
- Use `create-pull-request-review-comment` for line-level findings, then `submit-pull-request-review` with event `COMMENT` only. Do not approve or request changes.
- If the diff is in scope and clean, still leave a short pass comment.
- Call `noop` only when the changed files are outside this review scope or there is no pull request to review.
- Do not open issues or Discussions.
