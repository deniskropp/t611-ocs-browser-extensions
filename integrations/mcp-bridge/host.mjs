#!/usr/bin/env node
/**
 * Dual-mode OCS/Display bridge.
 *
 * Chrome launches this file as a native messaging host. stdin/stdout then
 * speak Chrome's length-prefixed JSON protocol, and a user-private Unix
 * socket (named pipe on Windows) accepts local MCP relay clients.
 *
 * An MCP client launches `host.mjs --mcp`. That process speaks MCP JSON-RPC
 * on stdio and forwards tool calls to the Chrome-launched host over the
 * local socket. No localhost TCP/HTTP/WS ports are opened.
 */
import fs from "node:fs";
import net from "node:net";
import process from "node:process";
import {
  HOST_NAME,
  MCP_PROTOCOL_VERSIONS,
  PROTOCOL_VERSION,
  callerOrigin,
  createNativeDecoder,
  createNdjsonDecoder,
  encodeNativeMessage,
  encodeNdjson,
  ensureRuntimeDir,
  originAllowed,
  profileId,
  readConfig,
  requestOverSocket,
  socketPath,
} from "./protocol.mjs";

const SERVER_INFO = { name: "ocs-display", title: "OCS/Display", version: "1.1.0" };
const TOOLS = [
  {
    name: "ocs_status",
    description: "Report whether the local OCS/Display MCP bridge is enabled, which actions and sites are opted in, and whether the native host is connected. Returns no chat text.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "ocs_list_tabs",
    description: "List open browser tabs whose host is opted in for MCP. Returns tab id, host, title, and path. No message bodies.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "ocs_get_outline",
    description: "Return the OCS outline for one opted-in tab: message index, section labels, types, and nest depth.",
    inputSchema: {
      type: "object",
      properties: { tabId: { type: "integer", description: "Tab id from ocs_list_tabs" } },
      required: ["tabId"],
      additionalProperties: false,
    },
  },
  {
    name: "ocs_get_parse",
    description: "Return ParseResult records for OCS messages on one opted-in tab. Chat text stays on the device and is returned only after the user opts in.",
    inputSchema: {
      type: "object",
      properties: {
        tabId: { type: "integer", description: "Tab id from ocs_list_tabs" },
        msgIndex: { type: "integer", description: "Optional message index; omit for every processed message" },
      },
      required: ["tabId"],
      additionalProperties: false,
    },
  },
  {
    name: "ocs_search_index",
    description: "Search the local IndexedDB section index. Results are filtered to opted-in hosts.",
    inputSchema: {
      type: "object",
      properties: { query: { type: "string", description: "Host, title, or header text" } },
      additionalProperties: false,
    },
  },
];

const ACTION_BY_TOOL = {
  ocs_status: "status",
  ocs_list_tabs: "list_tabs",
  ocs_get_outline: "get_outline",
  ocs_get_parse: "get_parse",
  ocs_search_index: "search_index",
};

function log(message) {
  process.stderr.write(`ocs-mcp: ${message}\n`);
}

function writeNative(value) {
  process.stdout.write(encodeNativeMessage(value));
}

function writeMcp(value) {
  process.stdout.write(encodeNdjson(value));
}

function jsonRpcError(id, code, message) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message } };
}

function jsonRpcResult(id, result) {
  return { jsonrpc: "2.0", id, result };
}

function toolText(payload, isError = false) {
  return {
    content: [{ type: "text", text: typeof payload === "string" ? payload : JSON.stringify(payload, null, 2) }],
    structuredContent: typeof payload === "string" ? { message: payload } : payload,
    isError,
  };
}

function negotiateVersion(requested) {
  if (MCP_PROTOCOL_VERSIONS.includes(requested)) return requested;
  return MCP_PROTOCOL_VERSIONS[0];
}

async function relayAction(action, params) {
  const target = socketPath(profileId());
  try {
    const response = await requestOverSocket(target, {
      v: PROTOCOL_VERSION,
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      action,
      params: params || {},
    });
    if (!response || response.ok !== true) {
      const err = (response && response.error) || { code: "relay_failed", message: "Native host returned an error." };
      return { ok: false, error: err };
    }
    return { ok: true, result: response.result };
  } catch (err) {
    return {
      ok: false,
      error: {
        code: "host_unavailable",
        message: "Native messaging host is not connected. Enable the MCP bridge in the OCS/Display popup and confirm the host is installed.",
        detail: String(err && err.message ? err.message : err),
      },
    };
  }
}

async function handleMcpMessage(message, state) {
  if (Array.isArray(message)) {
    const replies = [];
    for (const item of message) {
      const reply = await handleMcpMessage(item, state);
      if (reply) replies.push(reply);
    }
    return replies.length ? replies : null;
  }
  if (!message || message.jsonrpc !== "2.0") {
    return jsonRpcError(message && message.id, -32600, "Invalid JSON-RPC message");
  }
  if (message.method === "notifications/initialized" || message.method === "notifications/cancelled") {
    state.initialized = true;
    return null;
  }
  if (message.method === "ping") {
    return jsonRpcResult(message.id, {});
  }
  if (message.method === "initialize") {
    state.initialized = true;
    const requested = message.params && message.params.protocolVersion;
    return jsonRpcResult(message.id, {
      protocolVersion: negotiateVersion(requested),
      capabilities: { tools: { listChanged: false } },
      serverInfo: SERVER_INFO,
      instructions: "OCS/Display MCP bridge. Chat text is returned only after the user enables the bridge and opts in each action and site. Transport is OS native messaging plus a local socket; no TCP ports.",
    });
  }
  if (!state.initialized && message.method !== "initialize") {
    return jsonRpcError(message.id, -32002, "Server not initialized");
  }
  if (message.method === "tools/list") {
    return jsonRpcResult(message.id, { tools: TOOLS });
  }
  if (message.method === "tools/call") {
    const name = message.params && message.params.name;
    const action = ACTION_BY_TOOL[name];
    if (!action) return jsonRpcResult(message.id, toolText(`Unknown tool: ${name}`, true));
    const args = (message.params && message.params.arguments) || {};
    const relayed = await relayAction(action, args);
    if (!relayed.ok) return jsonRpcResult(message.id, toolText(relayed.error, true));
    return jsonRpcResult(message.id, toolText(relayed.result, false));
  }
  if (message.id === undefined) return null;
  return jsonRpcError(message.id, -32601, `Method not found: ${message.method}`);
}

function runMcpServer() {
  const state = { initialized: false };
  const decoder = createNdjsonDecoder(
    async (message) => {
      try {
        const reply = await handleMcpMessage(message, state);
        if (reply) writeMcp(reply);
      } catch (err) {
        writeMcp(jsonRpcError(message && message.id, -32603, String(err && err.message ? err.message : err)));
      }
    },
    (err) => {
      writeMcp(jsonRpcError(null, -32700, String(err && err.message ? err.message : err)));
    },
  );
  process.stdin.on("data", decoder);
  process.stdin.on("end", () => process.exit(0));
  process.stdin.resume();
}

function callerAllowed(origin, config) {
  const allowed = Array.isArray(config.allowedOrigins) ? config.allowedOrigins.slice() : [];
  if (config.firefoxId) allowed.push(String(config.firefoxId), `moz-extension://${config.firefoxId}/`);
  if (originAllowed(origin, allowed)) return true;
  const raw = String(origin || "").trim();
  return !!(config.firefoxId && raw === config.firefoxId);
}

function runNativeHost() {
  const origin = callerOrigin();
  const config = readConfig();
  if (!callerAllowed(origin, config)) {
    log(`rejected caller origin ${origin || "(missing)"}; pin the extension id with install.mjs`);
    process.exit(1);
  }

  const pending = new Map();
  const profile = profileId(config);
  const target = socketPath(profile);
  ensureRuntimeDir();
  if (process.platform !== "win32") {
    try { fs.unlinkSync(target); } catch { /* first start */ }
  }

  const server = net.createServer((socket) => {
    const decoder = createNdjsonDecoder(
      (message) => {
        if (!message || typeof message !== "object") return;
        const id = String(message.id || "");
        if (!id) {
          socket.write(encodeNdjson({ ok: false, error: { code: "bad_request", message: "Relay request needs an id." } }));
          return;
        }
        pending.set(id, socket);
        try {
          writeNative({
            v: PROTOCOL_VERSION,
            id,
            action: message.action,
            params: message.params || {},
          });
        } catch (err) {
          pending.delete(id);
          socket.write(encodeNdjson({
            id,
            ok: false,
            error: { code: "native_write_failed", message: String(err && err.message ? err.message : err) },
          }));
        }
      },
      (err) => {
        socket.write(encodeNdjson({ ok: false, error: { code: "bad_json", message: String(err && err.message ? err.message : err) } }));
      },
    );
    socket.on("data", decoder);
  });

  server.on("error", (err) => {
    log(`socket server failed: ${err.message}`);
    process.exit(1);
  });

  server.listen(target, () => {
    if (process.platform !== "win32") {
      try { fs.chmodSync(target, 0o600); } catch { /* best effort */ }
    }
    log(`native host ${HOST_NAME} listening for profile ${profile}`);
  });

  const push = createNativeDecoder(
    (message) => {
      if (!message || typeof message !== "object") return;
      const id = String(message.id || "");
      const socket = pending.get(id);
      if (!socket) return;
      pending.delete(id);
      socket.write(encodeNdjson({
        id,
        ok: message.ok === true,
        result: message.result,
        error: message.error,
      }));
    },
    (err) => {
      log(`native decode failed: ${err.message}`);
    },
  );
  process.stdin.on("data", push);
  process.stdin.on("end", () => {
    server.close();
    process.exit(0);
  });
  process.stdin.resume();
}

const mcpMode = process.argv.includes("--mcp") || !callerOrigin();
if (mcpMode) runMcpServer();
else runNativeHost();
