# OCS Display Browser (Android)

Android app with a built-in browser. **OCS Display is the core of the browser**: every page is rendered in a WebView, then the same Display content scripts that ship in `extensions/chrome/` parse, highlight, outline, fold, copy, and export Space-format text.

Package: `io.github.deniskropp.ocsdisplay`  
Version: `0.1.0` scaffold  
Display sources: `extensions/chrome/` (copied into assets at build time)  
Conformance target: C2 renderer on spec 1.1.0-draft, with a generic adapter for unmatched hosts.

## What the scaffold includes

- Address bar, back / forward / reload / home
- Home reader for pasted Space-format text
- Shortcuts to Grok, ChatGPT, Claude, and Gemini
- Display injection on every finished page: parser, adapters, highlighter, overlay, outline
- Generic adapter so pages outside the chat hosts still render `⫻` sections
- On-device settings (theme, fold, outline, overlay, per-site switches)
- Local export files for Markdown, plain text, and KickLang
- `chrome.storage` / `chrome.runtime` shim so the Chrome content scripts run unchanged

Settings and page text stay on the device. The app requests `INTERNET` so the WebView can load pages. Display itself sends no network requests.

## Build

Needs JDK 17+ and an Android SDK with platform 35.

```bash
cd apps/android
echo "sdk.dir=$ANDROID_HOME" > local.properties
./gradlew assembleDebug testDebugUnitTest
```

The debug APK is `app/build/outputs/apk/debug/app-debug.apk`.

## Display inject check

After `apps/preview` dependencies and Playwright Chromium are installed:

```bash
node apps/android/scripts/test-display.mjs
```

That path loads a generic fixture, injects the Android shim plus the Chrome Display scripts, and asserts highlighting and the outline.

## Layout

```
apps/android/
  app/src/main/java/...     browser, settings, storage bridge
  app/src/main/assets/      chrome shim, generic adapter, home reader
  scripts/test-display.mjs  inject check
```

The Gradle `syncOcsDisplayAssets` task copies `parser.js`, `export.js`, `adapters.js`, `highlighter.js`, `overlay.js`, `content.js`, `styles.css`, and `defaults.js` from the Chrome extension. Do not fork those files in the Android tree.
