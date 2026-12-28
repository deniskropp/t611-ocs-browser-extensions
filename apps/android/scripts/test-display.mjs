#!/usr/bin/env node
/**
 * Injects the Android Display stack into a generic page and asserts C2 highlighting.
 * Uses Playwright from apps/preview when that package is installed.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const androidRoot = path.resolve(here, "..");
const repo = path.resolve(androidRoot, "../..");
const previewRequire = createRequire(path.join(repo, "apps/preview/package.json"));
const { chromium } = previewRequire("playwright");

const chrome = path.join(repo, "extensions/chrome/src/content");
const assets = path.join(androidRoot, "app/src/main/assets");
const fixture = fs.readFileSync(path.join(androidRoot, "fixtures/generic-page.html"), "utf8");

const scripts = [
  path.join(assets, "chrome-shim.js"),
  path.join(repo, "extensions/chrome/src/shared/defaults.js"),
  path.join(assets, "android-defaults.js"),
  path.join(chrome, "parser.js"),
  path.join(chrome, "export.js"),
  path.join(chrome, "adapters.js"),
  path.join(assets, "android-adapter.js"),
  path.join(chrome, "highlighter.js"),
  path.join(chrome, "overlay.js"),
  path.join(chrome, "content.js"),
  path.join(assets, "android-host.js")
];

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(fixture, { waitUntil: "domcontentloaded" });
await page.addStyleTag({ path: path.join(chrome, "styles.css") });
for (const script of scripts) {
  await page.addScriptTag({ path: script });
}
await page.waitForSelector(".ocs-section-header", { timeout: 3000 });
await page.waitForSelector("#ocs-outline-panel", { timeout: 3000 });

const result = await page.evaluate(() => {
  const adapter = globalThis.ocsAdapters.adapterById(globalThis.ocsAdapters.siteIdFromHost(location.hostname));
  return {
    adapter: adapter && adapter.id,
    headers: document.querySelectorAll(".ocs-section-header").length,
    outline: !!document.getElementById("ocs-outline-panel"),
    processed: document.querySelectorAll("[data-ocs-processed]").length,
    marker: (document.querySelector(".ocs-section-header") || {}).textContent || ""
  };
});

await browser.close();

const failures = [];
if (result.adapter !== "generic") failures.push("expected generic adapter, got " + result.adapter);
if (result.processed < 1) failures.push("expected a processed root");
if (result.headers < 3) failures.push("expected 3 headers, got " + result.headers);
if (!result.outline) failures.push("expected outline panel");
if (!result.marker.includes("\u2AFB")) failures.push("header text lost U+2AFB");

if (failures.length) {
  console.error(failures.join("\n"));
  console.error(result);
  process.exit(1);
}

console.log("android display inject: ok", result);
