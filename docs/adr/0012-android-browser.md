# ADR 0012 · Android browser

**Status:** accepted  
**Date:** 2026-12-28

## Context

OCS Display currently ships as a Chrome/Firefox extension, a preview workbench, and a VS Code parser. Mobile chat use needs a surface that can open those hosts without a desktop extension.

## Decision

- Add `apps/android/`, a WebView browser whose core renderer is OCS Display.
- Reuse the Chrome content scripts. A Gradle copy task vendors them into the APK at build time.
- Shim `chrome.storage` and `chrome.runtime` on device. Settings stay in app-private storage.
- Unmatched hosts use a generic adapter (`generic`) so Display can read any page that contains Space-format text.
- Known chat hosts keep the shipped adapter table and selectors.

## Consequences

The Android app is a C2 Display surface, not a second parser. Parser changes still go through `extensions/chrome/src/content/parser.js` and the golden vectors. Store upload is out of scope for this scaffold.
