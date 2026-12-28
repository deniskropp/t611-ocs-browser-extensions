import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const policyPath = path.join(here, "../../extensions/chrome/src/mcp-policy.js");

function loadPolicy() {
  const sandbox = {};
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(policyPath, "utf8"), sandbox, { filename: policyPath });
  return sandbox.ocsMcpPolicy;
}

const policy = loadPolicy();

test("defaults deny every action and site", () => {
  const stored = {};
  const denied = policy.authorize(stored, "list_tabs");
  assert.equal(denied.ok, false);
  assert.equal(denied.code, "bridge_disabled");
  const enabled = policy.authorize({ mcpBridgeEnabled: true }, "get_parse", "grok.com");
  assert.equal(enabled.ok, false);
  assert.equal(enabled.code, "action_denied");
});

test("status still requires the bridge switch", () => {
  assert.equal(policy.authorize({}, "status").ok, false);
  assert.equal(policy.authorize({ mcpBridgeEnabled: true }, "status").ok, true);
});

test("parse requires both the action and the host", () => {
  const stored = {
    mcpBridgeEnabled: true,
    mcpAllowedActions: { get_parse: true },
    mcpAllowedSites: { grok: true },
  };
  assert.equal(policy.authorize(stored, "get_parse", "grok.com").ok, true);
  assert.equal(policy.authorize(stored, "get_parse", "chatgpt.com").code, "host_denied");
  assert.equal(policy.siteIdFromHost("www.grok.com"), "grok");
});

test("localhost is allowed when either local adapter is opted in", () => {
  const stored = {
    mcpBridgeEnabled: true,
    mcpAllowedActions: { list_tabs: true },
    mcpAllowedSites: { librechat: true },
  };
  assert.equal(policy.hostAllowed(policy.normalize(stored), "localhost"), true);
  assert.equal(policy.authorize(stored, "list_tabs").ok, true);
});
