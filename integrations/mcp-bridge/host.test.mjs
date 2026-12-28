import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  createNativeDecoder,
  createNdjsonDecoder,
  encodeNativeMessage,
  encodeNdjson,
} from "./protocol.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const hostPath = path.join(here, "host.mjs");

function tempEnv() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ocs-mcp-"));
  const config = path.join(dir, "mcp-bridge.json");
  fs.writeFileSync(config, JSON.stringify({
    profile: "test",
    allowedOrigins: ["chrome-extension://testidtestidtestidtestidtestidtes/"],
  }));
  return {
    dir,
    env: {
      ...process.env,
      OCS_MCP_CONFIG: config,
      OCS_MCP_RUNTIME_DIR: dir,
      OCS_MCP_PROFILE: "test",
    },
  };
}

function readLines(stream, count, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const messages = [];
    const timer = setTimeout(() => reject(new Error(`timed out waiting for ${count} MCP messages`)), timeoutMs);
    const decoder = createNdjsonDecoder((value) => {
      messages.push(value);
      if (messages.length >= count) {
        clearTimeout(timer);
        resolve(messages);
      }
    }, (err) => {
      clearTimeout(timer);
      reject(err);
    });
    stream.on("data", decoder);
  });
}

test("native framing round-trips a JSON object", async () => {
  const payload = { v: 1, action: "status" };
  const encoded = encodeNativeMessage(payload);
  const decoded = await new Promise((resolve, reject) => {
    const push = createNativeDecoder(resolve, reject);
    push(encoded);
  });
  assert.deepEqual(decoded, payload);
});

test("MCP initialize and tools/list work without a native host", async () => {
  const { env, dir } = tempEnv();
  const child = spawn(process.execPath, [hostPath, "--mcp"], { env, stdio: ["pipe", "pipe", "pipe"] });
  try {
    const pending = readLines(child.stdout, 2);
    child.stdin.write(encodeNdjson({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "test", version: "0" } },
    }));
    child.stdin.write(encodeNdjson({ jsonrpc: "2.0", method: "notifications/initialized" }));
    child.stdin.write(encodeNdjson({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }));
    const [init, list] = await pending;
    assert.equal(init.result.serverInfo.name, "ocs-display");
    assert.equal(init.result.protocolVersion, "2025-03-26");
    assert.equal(list.result.tools.length, 5);
    assert.equal(list.result.tools[0].name, "ocs_status");
  } finally {
    child.kill();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("tools/call reports host_unavailable when Chrome has not launched the native host", async () => {
  const { env, dir } = tempEnv();
  const child = spawn(process.execPath, [hostPath, "--mcp"], { env, stdio: ["pipe", "pipe", "pipe"] });
  try {
    const pending = readLines(child.stdout, 2);
    child.stdin.write(encodeNdjson({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "test", version: "0" } },
    }));
    child.stdin.write(encodeNdjson({ jsonrpc: "2.0", method: "notifications/initialized" }));
    child.stdin.write(encodeNdjson({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: { name: "ocs_status", arguments: {} },
    }));
    const [, call] = await pending;
    assert.equal(call.result.isError, true);
    assert.equal(call.result.structuredContent.code, "host_unavailable");
  } finally {
    child.kill();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("native host rejects an unpinned extension origin", async () => {
  const { env, dir } = tempEnv();
  const child = spawn(process.execPath, [hostPath, "chrome-extension://aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/"], {
    env,
    stdio: ["pipe", "pipe", "pipe"],
  });
  const code = await new Promise((resolve) => child.on("exit", resolve));
  fs.rmSync(dir, { recursive: true, force: true });
  assert.equal(code, 1);
});

test("MCP client reaches a fake Chrome through the native host socket", async () => {
  const { env, dir } = tempEnv();
  const native = spawn(process.execPath, [hostPath, "chrome-extension://testidtestidtestidtestidtestidtes/"], {
    env,
    stdio: ["pipe", "pipe", "pipe"],
  });
  const mcp = spawn(process.execPath, [hostPath, "--mcp"], { env, stdio: ["pipe", "pipe", "pipe"] });

  const nativeReady = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("native host did not start")), 4000);
    native.stderr.on("data", (chunk) => {
      if (String(chunk).includes("listening")) {
        clearTimeout(timer);
        resolve();
      }
    });
    native.on("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`native host exited ${code}`));
    });
  });

  const push = createNativeDecoder((message) => {
    native.stdin.write(encodeNativeMessage({
      v: 1,
      id: message.id,
      ok: true,
      result: { enabled: true, action: message.action, echo: message.params || {} },
    }));
  }, (err) => {
    throw err;
  });
  native.stdout.on("data", push);

  try {
    await nativeReady;
    const pending = readLines(mcp.stdout, 2);
    mcp.stdin.write(encodeNdjson({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "0" } },
    }));
    mcp.stdin.write(encodeNdjson({ jsonrpc: "2.0", method: "notifications/initialized" }));
    mcp.stdin.write(encodeNdjson({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: { name: "ocs_get_outline", arguments: { tabId: 7 } },
    }));
    const [, call] = await pending;
    assert.equal(call.result.isError, false);
    assert.equal(call.result.structuredContent.action, "get_outline");
    assert.equal(call.result.structuredContent.echo.tabId, 7);
  } finally {
    mcp.kill();
    native.kill();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
