# Privacy

OCS/Display (`extensions/chrome`) reads chat text only inside the page you already have open.

## What stays on the device

- Settings live in `chrome.storage.local`.
- Section highlighting, the outline, copy, and export run in the content script.
- Copy and export write to the clipboard or a local download. They do not upload message text.

## What the extension does not do

- It does not send chat text, settings, or analytics to a server.
- It does not request a network host beyond the four flagship chat sites unless the user grants an optional host.
- It requests `storage`, `sidePanel`, and `scripting`, plus the four flagship host permissions. Optional hosts stay off until the user grants them.
- The optional MCP bridge stays off until the user enables it, grants `nativeMessaging`, and opts in each action and site. The bridge talks to a user-installed native host over OS stdio and a local socket. It opens no network ports.

## Permissions

| Permission | Why |
|---|---|
| `storage` | Remember display settings on this browser profile |
| `sidePanel` | Show the local section index |
| `scripting` | Register the content script on optional hosts after the user grants them |
| Host access to the four chat sites | Run the content script on those pages |
| Optional host access | Run the content script on DeepSeek, Perplexity, Mistral, TypingMind, or local Open WebUI / LibreChat after a grant |
| Optional `nativeMessaging` | Connect to the local MCP host after the user enables the bridge |

This statement covers the unpacked and packaged extension. The public privacy URL is [PRIVACY.md](https://github.com/deniskropp/t611-ocs-browser-extensions/blob/main/PRIVACY.md).

## Android browser

The Android app in `apps/android/` loads pages in a WebView and runs OCS Display locally on those pages.

- Settings and the section index stay in app-private storage.
- Display highlighting, outline, copy, and export run on the device.
- The app requests `INTERNET` so the built-in browser can open pages. Display itself sends no analytics and uploads no chat text.
- Exports are written to app-private files.
