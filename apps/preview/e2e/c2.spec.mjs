import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "../../..");
const fixtures = path.resolve(here, "../fixtures/hosts");
const chrome = path.join(repo, "extensions/chrome/src/content");

function fixture(name) {
  return fs.readFileSync(path.join(fixtures, name), "utf8");
}

async function renderHost(page, name) {
  await page.setContent(fixture(name), { waitUntil: "domcontentloaded" });
  await page.addScriptTag({ path: path.join(chrome, "parser.js") });
  await page.addScriptTag({ path: path.join(chrome, "adapters.js") });
  await page.addScriptTag({ path: path.join(chrome, "highlighter.js") });
  await page.addStyleTag({ path: path.join(chrome, "styles.css") });
}

test("C2 Grok fixture highlights Space-format headers", async ({ page }) => {
  await renderHost(page, "grok.html");
  const result = await page.evaluate(() => {
    const adapter = globalThis.ocsAdapters.adapterById("grok");
    const hits = globalThis.ocsAdapters.findMessageRoots(document, adapter);
    hits.forEach((hit, index) => {
      globalThis.ocsHighlighter.highlightHeaders(hit.el, false);
      globalThis.ocsHighlighter.sectionize(hit.el, false, { msgIndex: index });
    });
    return {
      hits: hits.length,
      selector: hits[0] && hits[0].selector,
      headers: document.querySelectorAll(".ocs-section-header").length,
    };
  });
  expect(result.hits).toBe(1);
  expect(result.selector).toBe('[data-testid="assistant-message"]');
  expect(result.headers).toBeGreaterThanOrEqual(2);
  await expect(page.locator(".ocs-section-header").first()).toBeVisible();
});

test("C2 ChatGPT fixture highlights Space-format headers", async ({ page }) => {
  await renderHost(page, "chatgpt.html");
  const result = await page.evaluate(() => {
    const adapter = globalThis.ocsAdapters.adapterById("chatgpt");
    const hits = globalThis.ocsAdapters.findMessageRoots(document, adapter);
    hits.forEach((hit, index) => {
      globalThis.ocsHighlighter.highlightHeaders(hit.el, false);
      globalThis.ocsHighlighter.sectionize(hit.el, false, { msgIndex: index });
    });
    return {
      hits: hits.length,
      selector: hits[0] && hits[0].selector,
      headers: document.querySelectorAll(".ocs-section-header").length,
    };
  });
  expect(result.hits).toBe(1);
  expect(result.selector).toBe('[data-message-author-role="assistant"]');
  expect(result.headers).toBeGreaterThanOrEqual(2);
});

test("C2 Grok drift fixture misses the primary selector", async ({ page }) => {
  await renderHost(page, "grok-drift.html");
  const hits = await page.evaluate(() => {
    const adapter = globalThis.ocsAdapters.adapterById("grok");
    return globalThis.ocsAdapters.findMessageRoots(document, adapter).length;
  });
  expect(hits).toBe(0);
});

test("C2 ChatGPT drift fixture misses the primary selector", async ({ page }) => {
  await renderHost(page, "chatgpt-drift.html");
  const hits = await page.evaluate(() => {
    const adapter = globalThis.ocsAdapters.adapterById("chatgpt");
    return globalThis.ocsAdapters.findMessageRoots(document, adapter).length;
  });
  expect(hits).toBe(0);
});

test("C2 fold directive collapses matching types", async ({ page }) => {
  await page.setContent(`<!DOCTYPE html><html><body>
<div data-testid="assistant-message" role="article">fold directive fixture
⫻x-t611/fold:data
Fold data.
⫻data/obj:folded
Hidden body.
⫻cmd/exec:open
Visible body.</div>
</body></html>`);
  await page.addScriptTag({ path: path.join(chrome, "parser.js") });
  await page.addScriptTag({ path: path.join(chrome, "adapters.js") });
  await page.addScriptTag({ path: path.join(chrome, "highlighter.js") });
  const folded = await page.evaluate(() => {
    const adapter = globalThis.ocsAdapters.adapterById("grok");
    const hits = globalThis.ocsAdapters.findMessageRoots(document, adapter);
    const root = hits[0].el;
    const original = root.textContent;
    globalThis.ocsHighlighter.highlightHeaders(root, false);
    globalThis.ocsHighlighter.sectionize(root, false, { msgIndex: 0 });
    const parsed = globalThis.ocsParser.parseOcsMessage(original);
    const directives = globalThis.ocsParser.readDisplayDirectives(parsed);
    globalThis.ocsHighlighter.applyDirectiveFolds(root, directives.foldTypes);
    const data = root.querySelector('.ocs-section[data-ocs-type="data"]');
    const cmd = root.querySelector('.ocs-section[data-ocs-type="cmd"]');
    return {
      dataFolded: !!(data && data.classList.contains("ocs-collapsed")),
      cmdFolded: !!(cmd && cmd.classList.contains("ocs-collapsed")),
    };
  });
  expect(folded.dataFolded).toBe(true);
  expect(folded.cmdFolded).toBe(false);
});
