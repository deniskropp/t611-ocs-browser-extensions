#!/usr/bin/env node
/**
 * Zero-build packager for OCS/Display.
 * Emits deterministic Chrome/Edge and Firefox zips from extensions/chrome.
 *
 *   node scripts/pack-extension.mjs
 *   node scripts/pack-extension.mjs --check
 *
 * Firefox needs an event-page background and a gecko id. Override the id with
 * OCS_GECKO_ID before a store upload. The default is a local development id.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "..");
const chromeDir = path.join(repo, "extensions/chrome");
const outDir = path.join(repo, "dist-packages");
const checkOnly = process.argv.includes("--check");
const geckoId = process.env.OCS_GECKO_ID || "ocs-display@deniskropp.github.io";

function readManifest() {
  return JSON.parse(fs.readFileSync(path.join(chromeDir, "manifest.json"), "utf8"));
}

function firefoxManifest(chromeManifest) {
  const next = structuredClone(chromeManifest);
  next.background = {
    scripts: ["src/shared/defaults.js", "src/mcp-policy.js", "src/mcp-bridge.js", "src/background.js"],
  };
  next.browser_specific_settings = {
    gecko: {
      id: geckoId,
      strict_min_version: "142.0",
      data_collection_permissions: { required: ["none"] },
    },
  };
  next.sidebar_action = {
    default_title: "OCS/Display index",
    default_panel: "src/sidepanel/sidepanel.html",
  };
  delete next.side_panel;
  next.permissions = (next.permissions || []).filter((permission) => permission !== "sidePanel");
  return next;
}

function assertTree(manifest) {
  const required = [
    "manifest.json",
    "src/background.js",
    "src/mcp-policy.js",
    "src/mcp-bridge.js",
    "src/shared/defaults.js",
    "src/content/parser.js",
    "src/content/export.js",
    "src/content/adapters.js",
    "src/content/highlighter.js",
    "src/content/overlay.js",
    "src/content/content.js",
    "src/content/styles.css",
    "fonts/sigil.ttf",
    "src/popup/popup.html",
    "src/popup/popup.css",
    "src/popup/popup.js",
    "src/sidepanel/sidepanel.html",
    "src/sidepanel/sidepanel.js",
    "src/sidepanel/sidepanel.css",
    "icons/icon16.png",
    "icons/icon48.png",
    "icons/icon128.png",
  ];
  for (const rel of required) {
    const file = path.join(chromeDir, rel);
    if (!fs.existsSync(file)) throw new Error(`missing ${rel}`);
  }
  if (manifest.manifest_version !== 3) throw new Error("manifest_version must be 3");
  if (!manifest.icons || !manifest.icons["128"]) throw new Error("manifest icons are missing");
  const background = fs.readFileSync(path.join(chromeDir, "src/background.js"), "utf8");
  if (!background.includes('typeof importScripts === "function"')) {
    throw new Error("background.js must guard importScripts for Firefox");
  }
  if (!background.includes("mcp-bridge.js") || !background.includes("mcp-policy.js")) {
    throw new Error("background.js must load the MCP policy and bridge scripts");
  }
}

function copyTree(target, manifest) {
  fs.rmSync(target, { recursive: true, force: true });
  fs.cpSync(chromeDir, target, { recursive: true });
  fs.writeFileSync(path.join(target, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
}

function zipDir(source, zipPath) {
  fs.rmSync(zipPath, { force: true });
  const result = spawnSync("zip", ["-X", "-r", zipPath, "."], {
    cwd: source,
    encoding: "utf8",
  });
  if (result.status !== 0) {
    throw new Error(result.stderr || result.stdout || "zip failed");
  }
}

const chromeManifest = readManifest();
assertTree(chromeManifest);
const ffManifest = firefoxManifest(chromeManifest);

if (checkOnly) {
  if (!ffManifest.background.scripts.includes("src/background.js")) {
    throw new Error("firefox manifest missing background.scripts");
  }
  if (ffManifest.browser_specific_settings.gecko.data_collection_permissions.required[0] !== "none") {
    throw new Error("firefox manifest missing data_collection_permissions");
  }
  console.log(`pack-extension: check ok · gecko.id ${geckoId}`);
  process.exit(0);
}

fs.mkdirSync(outDir, { recursive: true });
const staging = fs.mkdtempSync(path.join(os.tmpdir(), "ocs-display-pack-"));
try {
  const chromeStage = path.join(staging, "chrome");
  const firefoxStage = path.join(staging, "firefox");
  copyTree(chromeStage, chromeManifest);
  copyTree(firefoxStage, ffManifest);
  const version = chromeManifest.version;
  const chromeZip = path.join(outDir, `ocs-display-${version}-chrome.zip`);
  const firefoxZip = path.join(outDir, `ocs-display-${version}-firefox.zip`);
  zipDir(chromeStage, chromeZip);
  zipDir(firefoxStage, firefoxZip);
  console.log(chromeZip);
  console.log(firefoxZip);
} finally {
  fs.rmSync(staging, { recursive: true, force: true });
}
