# Privacy

OCS/Display (`extensions/chrome`) reads chat text only inside the page you already have open.

## What stays on the device

- Settings live in `chrome.storage.local`.
- Section highlighting, the outline, copy, and export run in the content script.
- Copy and export write to the clipboard or a local download. They do not upload message text.

## What the extension does not do

- It does not send chat text, settings, or analytics to a server.
- It does not request a network host beyond the four chat sites in the manifest: Grok, ChatGPT, Claude, and Gemini.
- It requests only the `storage` permission plus those host permissions.

## Permissions

| Permission | Why |
|---|---|
| `storage` | Remember display settings on this browser profile |
| Host access to the four chat sites | Run the content script on those pages |

This statement covers the unpacked and packaged extension. A public store listing can point at this file once the repository URL is published.
