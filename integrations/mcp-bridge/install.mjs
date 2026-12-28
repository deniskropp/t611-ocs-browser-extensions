#!/usr/bin/env node
/**
 * Install the OCS/Display native messaging host for the current user.
 *
 *   node integrations/mcp-bridge/install.mjs --extension-id <chrome-id>
 *   node integrations/mcp-bridge/install.mjs --extension-id <chrome-id> --firefox-id ocs-display@deniskropp.github.io
 *
 * Pins allowed_origins / allowed_extensions. Does not open network ports.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { HOST_NAME, writeConfig } from "./protocol.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const hostScript = path.join(here, "host.mjs");

function argValue(flag) {
  const index = process.argv.indexOf(flag);
  if (index === -1) return "";
  return String(process.argv[index + 1] || "").trim();
}

function usage() {
  console.error("Usage: node integrations/mcp-bridge/install.mjs --extension-id <id> [--firefox-id <gecko-id>] [--profile default]");
  process.exit(1);
}

const extensionId = argValue("--extension-id").replace(/^chrome-extension:\/\//, "").replace(/\/+$/, "");
const firefoxId = argValue("--firefox-id") || "ocs-display@deniskropp.github.io";
const profile = argValue("--profile") || "default";
if (!extensionId) usage();

const chromeOrigin = `chrome-extension://${extensionId}/`;
const wrapper = writeWrapper();
const chromeManifest = {
  name: HOST_NAME,
  description: "OCS/Display MCP native messaging host",
  path: wrapper,
  type: "stdio",
  allowed_origins: [chromeOrigin],
};
const firefoxManifest = {
  name: HOST_NAME,
  description: "OCS/Display MCP native messaging host",
  path: wrapper,
  type: "stdio",
  allowed_extensions: [firefoxId],
};

const written = [];
for (const dir of chromeHostDirs()) written.push(writeManifest(dir, chromeManifest));
for (const dir of firefoxHostDirs()) written.push(writeManifest(dir, firefoxManifest));
if (process.platform === "win32") writeWindowsRegistry(written[0]);

const configFile = writeConfig({
  profile,
  allowedOrigins: [chromeOrigin, `moz-extension://${firefoxId}/`],
  firefoxId,
  hostName: HOST_NAME,
  wrapper,
});

console.log(`Installed ${HOST_NAME}`);
console.log(`wrapper: ${wrapper}`);
console.log(`config: ${configFile}`);
for (const file of written) console.log(`manifest: ${file}`);
console.log("Reload the extension, then enable the MCP bridge in the popup.");

function writeWrapper() {
  const dir = path.join(here, "bin");
  fs.mkdirSync(dir, { recursive: true });
  const node = process.execPath;
  if (process.platform === "win32") {
    const cmd = path.join(dir, "ocs-display-mcp-host.cmd");
    fs.writeFileSync(cmd, `@echo off\r\n"${node}" "${hostScript}" %*\r\n`);
    return cmd;
  }
  const sh = path.join(dir, "ocs-display-mcp-host");
  fs.writeFileSync(sh, `#!/bin/sh\nexec "${node}" "${hostScript}" "$@"\n`, { mode: 0o755 });
  fs.chmodSync(sh, 0o755);
  fs.chmodSync(hostScript, 0o755);
  return sh;
}

function writeManifest(dir, manifest) {
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${HOST_NAME}.json`);
  fs.writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`);
  return file;
}

function chromeHostDirs() {
  const home = os.homedir();
  if (process.platform === "darwin") {
    return [
      path.join(home, "Library", "Application Support", "Google", "Chrome", "NativeMessagingHosts"),
      path.join(home, "Library", "Application Support", "Google", "ChromeForTesting", "NativeMessagingHosts"),
      path.join(home, "Library", "Application Support", "Chromium", "NativeMessagingHosts"),
      path.join(home, "Library", "Application Support", "Microsoft Edge", "NativeMessagingHosts"),
    ];
  }
  if (process.platform === "win32") {
    return [path.join(process.env.LOCALAPPDATA || path.join(home, "AppData", "Local"), "ocs-display", "NativeMessagingHosts")];
  }
  return [
    path.join(home, ".config", "google-chrome", "NativeMessagingHosts"),
    path.join(home, ".config", "google-chrome-for-testing", "NativeMessagingHosts"),
    path.join(home, ".config", "chromium", "NativeMessagingHosts"),
    path.join(home, ".config", "microsoft-edge", "NativeMessagingHosts"),
  ];
}

function firefoxHostDirs() {
  const home = os.homedir();
  if (process.platform === "darwin") {
    return [path.join(home, "Library", "Application Support", "Mozilla", "NativeMessagingHosts")];
  }
  if (process.platform === "win32") {
    return [path.join(process.env.APPDATA || path.join(home, "AppData", "Roaming"), "Mozilla", "NativeMessagingHosts")];
  }
  return [path.join(home, ".mozilla", "native-messaging-hosts")];
}

function writeWindowsRegistry(manifestFile) {
  const keys = [
    `HKCU\\Software\\Google\\Chrome\\NativeMessagingHosts\\${HOST_NAME}`,
    `HKCU\\Software\\Chromium\\NativeMessagingHosts\\${HOST_NAME}`,
    `HKCU\\Software\\Microsoft\\Edge\\NativeMessagingHosts\\${HOST_NAME}`,
    `HKCU\\Software\\Mozilla\\NativeMessagingHosts\\${HOST_NAME}`,
  ];
  for (const key of keys) {
    spawnSync("reg", ["add", key, "/ve", "/t", "REG_SZ", "/d", manifestFile, "/f"], { stdio: "ignore" });
  }
}
