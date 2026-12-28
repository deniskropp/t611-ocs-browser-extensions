#!/usr/bin/env node
/**
 * Lint the Firefox package that the packager emits.
 * Chrome source stays zero-build; Firefox fields are added at pack time.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "..");
const chromeDir = path.join(repo, "extensions/chrome");
const geckoId = process.env.OCS_GECKO_ID || "ocs-display@deniskropp.github.io";

const chromeManifest = JSON.parse(fs.readFileSync(path.join(chromeDir, "manifest.json"), "utf8"));
const firefoxManifest = structuredClone(chromeManifest);
firefoxManifest.background = {
  scripts: ["src/shared/defaults.js", "src/mcp-policy.js", "src/mcp-bridge.js", "src/background.js"],
};
firefoxManifest.browser_specific_settings = {
  gecko: {
    id: geckoId,
    strict_min_version: "142.0",
    data_collection_permissions: { required: ["none"] },
  },
};
firefoxManifest.sidebar_action = {
  default_title: "OCS/Display index",
  default_panel: "src/sidepanel/sidepanel.html",
};
delete firefoxManifest.side_panel;
firefoxManifest.permissions = (firefoxManifest.permissions || []).filter((permission) => permission !== "sidePanel");

const staging = fs.mkdtempSync(path.join(os.tmpdir(), "ocs-display-lint-"));
try {
  fs.cpSync(chromeDir, staging, { recursive: true });
  fs.writeFileSync(path.join(staging, "manifest.json"), `${JSON.stringify(firefoxManifest, null, 2)}\n`);
  const result = spawnSync("npx", ["--yes", "web-ext", "lint", "--source-dir", staging, "--self-hosted"], {
    cwd: repo,
    encoding: "utf8",
    stdio: "inherit",
  });
  process.exit(result.status ?? 1);
} finally {
  fs.rmSync(staging, { recursive: true, force: true });
}
