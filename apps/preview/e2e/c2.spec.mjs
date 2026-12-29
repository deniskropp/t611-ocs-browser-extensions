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

test("C2 Grok message text keeps header line starts and drops the speaker label", async ({ page }) => {
  await renderHost(page, "grok.html");
  const extracted = await page.evaluate(() => {
    const root = document.querySelector('[data-testid="assistant-message"]');
    const glued = root.textContent || "";
    const text = globalThis.ocsAdapters.readMessageText(root);
    const parsed = globalThis.ocsParser.parseOcsMessage(text);
    return {
      gluedHasSpeaker: glued.indexOf("Grok") !== -1,
      gluedHeaderAtLineStart: /(^|\n)\u2AFBcmd/.test(glued),
      text: text,
      types: parsed.sections.map((section) => section.type),
    };
  });
  expect(extracted.gluedHasSpeaker).toBe(true);
  expect(extracted.gluedHeaderAtLineStart).toBe(false);
  expect(extracted.text).not.toMatch(/(^|\n)Grok(\n|$)/);
  expect(extracted.text).toMatch(/^Grok fixture\./);
  expect(extracted.text).toMatch(/(^|\n)\u2AFBcmd\/exec:Aurora\n/);
  expect(extracted.types).toEqual(["cmd", "data"]);
});

test("C2 compact Grok markup still parses after textContent glue", async ({ page }) => {
  await page.setContent(`<!DOCTYPE html><html><body><div data-testid="assistant-message" role="article"><h2 data-no-copy="true">Grok</h2><div data-response-markdown="true"><p>OCS Node | Intelligence Explosion</p><p>Not a claim about current systems.</p><p>⫻data</p><p>Core Idea</p></div></div></body></html>`);
  await page.addScriptTag({ path: path.join(chrome, "parser.js") });
  await page.addScriptTag({ path: path.join(chrome, "adapters.js") });
  const extracted = await page.evaluate(() => {
    const root = document.querySelector('[data-testid="assistant-message"]');
    const glued = root.textContent || "";
    const text = globalThis.ocsAdapters.readMessageText(root);
    const parsed = globalThis.ocsParser.parseOcsMessage(text);
    return {
      glued: glued,
      gluedParses: globalThis.ocsParser.parseOcsMessage(glued).sections.length,
      text: text,
      types: parsed.sections.map((section) => section.type),
      preamble: parsed.preamble,
    };
  });
  expect(extracted.glued).toContain("Grok");
  expect(extracted.gluedParses).toBe(0);
  expect(extracted.text.startsWith("Grok")).toBe(false);
  expect(extracted.preamble).toContain("OCS Node | Intelligence Explosion");
  expect(extracted.types).toEqual(["data"]);
});

test("C2 Grok hidden markdown source still yields line-start headers", async ({ page }) => {
  await page.setContent(`<!DOCTYPE html><html><body>
<div data-testid="assistant-message" role="article">
  <h2 data-no-copy="true">Grok</h2>
  <div data-response-markdown="true">
    <div style="visibility:hidden;white-space:pre-wrap">⫻context
OCS Node | Intelligence Explosion
Not a claim about current systems.
⫻data
Core Idea</div>
  </div>
</div>
</body></html>`);
  await page.addScriptTag({ path: path.join(chrome, "parser.js") });
  await page.addScriptTag({ path: path.join(chrome, "adapters.js") });
  const extracted = await page.evaluate(() => {
    const root = document.querySelector('[data-testid="assistant-message"]');
    const text = globalThis.ocsAdapters.readMessageText(root);
    const parsed = globalThis.ocsParser.parseOcsMessage(text);
    return { text: text, types: parsed.sections.map((section) => section.type) };
  });
  expect(extracted.text.startsWith("Grok")).toBe(false);
  expect(extracted.text).toMatch(/(^|\n)\u2AFBcontext\n/);
  expect(extracted.types).toEqual(["context", "data"]);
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
    const original = globalThis.ocsAdapters.readMessageText(root);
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
