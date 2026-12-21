# OCS/Display for VS Code

Shares the C1 parser with the Chrome extension. `parser.js` is a copy of `extensions/chrome/src/content/parser.js` and MUST stay byte-identical.

```bash
node specification/tools/run-vectors.mjs integrations/vscode/parser.js
```

The command `OCS: Parse Space-format sections` lists headers in the active editor. Chat text is not uploaded.
