# t611-ocs-browser-extensions

Canonical monorepo for the OCS Chrome Display ecosystem and related browser extensions.

This repository combines and supersedes the initial substrates:
- [deniskropp/t611](https://github.com/deniskropp/t611) — Manifest V3 Chrome extension (OCS Space-format detector & enhancer)
- [deniskropp/t611-app](https://github.com/deniskropp/t611-app) — Preview / testing app scaffold

## Purpose

A single source of truth structured for:

1. **Specification development** — OCS Space-format (`⫻`, U+2AFB) protocols, extension contracts, TAS/PTAS alignment, and display engine interfaces.
2. **Chrome extension** — Production Manifest V3 extension that detects and progressively enhances OCS-structured content in AI chat platforms (Grok, ChatGPT, Claude, Gemini).
3. **Preview / testing app** — Local or hosted environment for rapid iteration, visual QA, and scenario testing of the extension and display logic.
4. **Android browser** — Built-in WebView browser with OCS Display as the core renderer (`apps/android/`).
5. **Other integrations** — Placeholders and future adapters (additional browsers, VS Code, desktop overlays, export targets, etc.).

## Repository Structure

```
├── specification/          # Living specs, schemas, and protocol notes
├── extensions/
│   └── chrome/             # Chrome Manifest V3 extension (migrated from t611)
├── apps/
│   ├── preview/            # Preview/testing app (migrated from t611-app)
│   └── android/            # Android browser with OCS Display as the core
├── integrations/           # Cross-platform and external integrations
├── docs/                  # Additional design notes and decision records
├── ROADMAP.md
└── README.md
```

## Status

- **v1.1.0** — Optional MCP native messaging bridge for live Display state. Deny-all until the user opts in. Spec is 1.1.0-draft. P-9 `x-t611` fold/version directives are accepted.
- **v1.0.0** — Phase 4 scale surfaces: fence-aware parsing, split headers, session fold state, optional hosts, Side Panel index, VS Code parser, and KickLang export.
- **v0.3.0** — Phase 3 complete: OCS theme presets, nested scope paths, copy/export, optional OCS mode overlay, and per-site CSS. Display-contract hardening landed in PR #5.
- **v0.2.0** (from t611) — Phase 2: full section parser, collapse/expand, site adapters, keyboard shortcuts, persistent settings.
- Canonical monorepo established 2026-12-01.
- Chrome extension source lives in `extensions/chrome/`. Manifest stamp is OCS/Display 1.1.0. Spec is 1.1.0-draft. Only U+2AFB opens a section.
- Preview workbench is in `apps/preview/` and can exercise every Phase 3 control.
- Android browser scaffold is in `apps/android/`. Display content scripts are copied from the Chrome extension at build time.
- C1: `node specification/tools/run-vectors.mjs` (76/76). C2 path: `cd apps/preview && npm test && npm run test:c2`.

## Quick Start (Android browser)

```bash
cd apps/android
echo "sdk.dir=$ANDROID_HOME" > local.properties
./gradlew assembleDebug
```

OCS Display is injected into every page the WebView opens. See `apps/android/README.md`.

## Quick Start (Chrome extension)

1. Clone this repo
2. Open `chrome://extensions`
3. Enable Developer mode
4. Load unpacked → select `extensions/chrome/`
5. Reload extension and refresh AI chat tabs after changes

## Related Substrates

- [t333](https://github.com/deniskropp/t333) — OCS Substrate / KickLang Space format (canon)
- [t492](https://github.com/deniskropp/t492) — KickLang Meta-Playbook
- Other OCS/Display engines: t480, t482, t484, t495

## Contributing

This is a living OCS participant. Updates follow the project roadmap and TAS methodology. See ROADMAP.md for phased deliverables.

---

*Part of the Orion Collective System / KickLang meta-infrastructure.*
