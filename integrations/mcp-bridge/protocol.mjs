/**
 * Shared framing and path helpers for the OCS/Display MCP bridge.
 * Native messaging uses a 32-bit native-endian length prefix.
 * MCP stdio and the local relay socket use newline-delimited JSON.
 * No TCP ports are opened.
 */
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";

export const HOST_NAME = "com.ocs.display";
export const PROTOCOL_VERSION = 1;
export const NATIVE_MAX_BYTES = 1024 * 1024;
export const MCP_PROTOCOL_VERSIONS = [
  "2025-11-25",
  "2025-06-18",
  "2025-03-26",
  "2024-11-05",
];

export function nativeEndian() {
  return os.endianness() === "LE" ? "LE" : "BE";
}

export function encodeNativeMessage(value) {
  const json = Buffer.from(JSON.stringify(value), "utf8");
  if (json.length > NATIVE_MAX_BYTES) {
    throw new Error(`native message exceeds ${NATIVE_MAX_BYTES} bytes`);
  }
  const header = Buffer.alloc(4);
  if (nativeEndian() === "LE") header.writeUInt32LE(json.length, 0);
  else header.writeUInt32BE(json.length, 0);
  return Buffer.concat([header, json]);
}

export function createNativeDecoder(onMessage, onError) {
  let buf = Buffer.alloc(0);
  return function push(chunk) {
    buf = Buffer.concat([buf, Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)]);
    while (buf.length >= 4) {
      const length = nativeEndian() === "LE" ? buf.readUInt32LE(0) : buf.readUInt32BE(0);
      if (length > NATIVE_MAX_BYTES) {
        onError(new Error(`native message length ${length} exceeds limit`));
        buf = Buffer.alloc(0);
        return;
      }
      if (buf.length < 4 + length) return;
      const payload = buf.subarray(4, 4 + length).toString("utf8");
      buf = buf.subarray(4 + length);
      try {
        onMessage(JSON.parse(payload));
      } catch (err) {
        onError(err);
      }
    }
  };
}

export function encodeNdjson(value) {
  return `${JSON.stringify(value)}\n`;
}

export function createNdjsonDecoder(onMessage, onError) {
  let rest = "";
  return function push(chunk) {
    rest += Buffer.isBuffer(chunk) ? chunk.toString("utf8") : String(chunk);
    let index;
    while ((index = rest.indexOf("\n")) !== -1) {
      const line = rest.slice(0, index).replace(/\r$/, "");
      rest = rest.slice(index + 1);
      if (!line.trim()) continue;
      try {
        onMessage(JSON.parse(line));
      } catch (err) {
        onError(err);
      }
    }
  };
}

export function configPath() {
  if (process.env.OCS_MCP_CONFIG) return process.env.OCS_MCP_CONFIG;
  if (process.platform === "darwin") {
    return path.join(os.homedir(), "Library", "Application Support", "ocs-display", "mcp-bridge.json");
  }
  if (process.platform === "win32") {
    return path.join(process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming"), "ocs-display", "mcp-bridge.json");
  }
  const xdg = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config");
  return path.join(xdg, "ocs-display", "mcp-bridge.json");
}

export function readConfig() {
  const file = configPath();
  try {
    const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function writeConfig(next) {
  const file = configPath();
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  fs.writeFileSync(file, `${JSON.stringify(next, null, 2)}\n`, { mode: 0o600 });
  return file;
}

export function profileId(config = readConfig()) {
  const fromEnv = String(process.env.OCS_MCP_PROFILE || "").trim();
  if (fromEnv) return sanitizeProfile(fromEnv);
  return sanitizeProfile(config.profile || "default");
}

export function sanitizeProfile(value) {
  const cleaned = String(value || "default").toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 64);
  return cleaned || "default";
}

export function runtimeDir() {
  if (process.env.OCS_MCP_RUNTIME_DIR) return process.env.OCS_MCP_RUNTIME_DIR;
  if (process.env.XDG_RUNTIME_DIR) return path.join(process.env.XDG_RUNTIME_DIR, "ocs-display-mcp");
  const uid = typeof os.userInfo === "function" ? os.userInfo().uid : "user";
  return path.join(os.tmpdir(), `ocs-display-mcp-${uid}`);
}

export function socketPath(profile = profileId()) {
  if (process.platform === "win32") {
    return `\\\\.\\pipe\\ocs-display-mcp-${sanitizeProfile(profile)}`;
  }
  return path.join(runtimeDir(), `${sanitizeProfile(profile)}.sock`);
}

export function ensureRuntimeDir() {
  if (process.platform === "win32") return runtimeDir();
  const dir = runtimeDir();
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  try { fs.chmodSync(dir, 0o700); } catch { /* best effort */ }
  return dir;
}

export function normalizeOrigin(origin) {
  return String(origin || "").trim().replace(/\/+$/, "").toLowerCase();
}

export function callerOrigin(argv = process.argv) {
  for (const arg of argv.slice(2)) {
    if (/^(chrome-extension|moz-extension):\/\//i.test(arg)) return arg;
  }
  return "";
}

export function originAllowed(origin, allowed) {
  const needle = normalizeOrigin(origin);
  if (!needle) return false;
  return (allowed || []).some((item) => normalizeOrigin(item) === needle);
}

export function connectSocket(target, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const socket = net.connect(target);
    const timer = setTimeout(() => {
      socket.destroy();
      reject(new Error("native host socket timed out"));
    }, timeoutMs);
    socket.once("connect", () => {
      clearTimeout(timer);
      resolve(socket);
    });
    socket.once("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

export function requestOverSocket(target, message, timeoutMs = 10000) {
  return connectSocket(target).then((socket) => new Promise((resolve, reject) => {
    const decoder = createNdjsonDecoder(
      (value) => {
        cleanup();
        resolve(value);
      },
      (err) => {
        cleanup();
        reject(err);
      },
    );
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error("native host request timed out"));
    }, timeoutMs);
    function cleanup() {
      clearTimeout(timer);
      socket.removeAllListeners();
      socket.end();
    }
    socket.on("data", decoder);
    socket.on("error", (err) => {
      cleanup();
      reject(err);
    });
    socket.write(encodeNdjson(message));
  }));
}
