# Preview / Testing App

Local workbench for the OCS Display reader. It renders Space-format fixtures, site-adapter probes, collapse, outline, nested scopes, themes, copy/export, the OCS mode overlay, per-site CSS, and the same settings the extension stores.

Product paths come from [deniskropp/t611-app](https://github.com/deniskropp/t611-app) at `d59fdf9`:

- `src/lib/ocs/` — canon, parser, adapters, fixtures, settings, and node tests
- `src/components/ocs-workbench.tsx`
- `src/styles.css` and `public/fonts/sigil.ttf`

Auth, multiplayer, Vercel output, and `.grok` scaffolds were not imported. The parser parity test reads `extensions/chrome/src/content/parser.js` in this monorepo.

## Run

```bash
cd apps/preview
npm install
npm test
npx playwright install chromium
npm run test:c2
npm run dev
```

Open `http://127.0.0.1:5173`. `npm run typecheck` and `npm run build` cover the Vite shell. Host DOM fixtures live in `fixtures/hosts/`. `npm test` runs the Grok/ChatGPT selector probe. `npm run test:c2` is the Playwright C2 path.
