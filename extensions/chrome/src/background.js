if (typeof importScripts === "function") {
  importScripts("shared/defaults.js", "mcp-policy.js", "mcp-bridge.js");
}

if (chrome.storage && chrome.storage.session && chrome.storage.session.setAccessLevel) {
  chrome.storage.session.setAccessLevel({ accessLevel: "TRUSTED_AND_UNTRUSTED_CONTEXTS" }).catch(function () {});
}

function openIndex() {
  return new Promise(function (resolve, reject) {
    var open = indexedDB.open("ocs-display-index", 1);
    open.onupgradeneeded = function () {
      var db = open.result;
      if (!db.objectStoreNames.contains("sections")) db.createObjectStore("sections", { keyPath: "id" });
    };
    open.onsuccess = function () { resolve(open.result); };
    open.onerror = function () { reject(open.error); };
  });
}

globalThis.ocsOpenIndex = openIndex;

chrome.runtime.onMessage.addListener(function (message, _sender, sendResponse) {
  if (!message || (message.type !== "ocs-index" && message.type !== "ocs-index-query")) return;
  openIndex().then(function (db) {
    if (message.type === "ocs-index") {
      var tx = db.transaction("sections", "readwrite");
      tx.objectStore("sections").put(message.record);
      tx.oncomplete = function () { sendResponse({ ok: true }); };
      return;
    }
    var query = String(message.query || "").toLowerCase();
    var read = db.transaction("sections", "readonly").objectStore("sections").getAll();
    read.onsuccess = function () {
      var rows = (read.result || []).filter(function (row) {
        if (!query) return true;
        var blob = [row.host, row.title, (row.headers || []).join(" ")].join(" ").toLowerCase();
        return blob.indexOf(query) !== -1;
      }).sort(function (a, b) { return (b.updated || 0) - (a.updated || 0); }).slice(0, 40);
      sendResponse({ rows: rows });
    };
  }).catch(function () { sendResponse({ ok: false, rows: [] }); });
  return true;
});

var OPTIONAL_SCRIPT_ID = "ocs-optional-hosts";
var OPTIONAL_ORIGINS = [
  "https://chat.deepseek.com/*",
  "https://www.perplexity.ai/*",
  "https://perplexity.ai/*",
  "https://chat.mistral.ai/*",
  "https://www.typingmind.com/*",
  "http://localhost/*",
  "http://127.0.0.1/*",
  "https://localhost/*"
];
var CONTENT_JS = [
  "src/shared/defaults.js",
  "src/content/parser.js",
  "src/content/export.js",
  "src/content/adapters.js",
  "src/content/highlighter.js",
  "src/content/overlay.js",
  "src/content/content.js"
];

function syncOptionalScripts() {
  if (!chrome.permissions || !chrome.scripting) return;
  chrome.permissions.getAll(function (perms) {
    var origins = ((perms && perms.origins) || []).filter(function (origin) {
      return OPTIONAL_ORIGINS.indexOf(origin) !== -1;
    });
    var unregister = chrome.scripting.unregisterContentScripts
      ? chrome.scripting.unregisterContentScripts({ ids: [OPTIONAL_SCRIPT_ID] })
      : Promise.resolve();
    Promise.resolve(unregister).catch(function () {}).then(function () {
      if (!origins.length) return;
      return chrome.scripting.registerContentScripts([{
        id: OPTIONAL_SCRIPT_ID,
        matches: origins,
        js: CONTENT_JS,
        css: ["src/content/styles.css"],
        runAt: "document_idle",
        persistAcrossSessions: true
      }]);
    }).catch(function () {});
  });
}

chrome.runtime.onInstalled.addListener(function () {
  syncOptionalScripts();
});

chrome.runtime.onStartup.addListener(function () {
  syncOptionalScripts();
});

if (chrome.permissions && chrome.permissions.onAdded) {
  chrome.permissions.onAdded.addListener(syncOptionalScripts);
  chrome.permissions.onRemoved.addListener(syncOptionalScripts);
}

chrome.runtime.onMessage.addListener(function (message, _sender, sendResponse) {
  if (!message || message.type !== "ocs-sync-optional") return;
  syncOptionalScripts();
  sendResponse({ ok: true });
});

chrome.runtime.onInstalled.addListener(function () {
  var defaults = globalThis.OCS_DEFAULTS;
  chrome.storage.local.get(null, function (current) {
    chrome.storage.local.set({
      enabled: current.enabled !== undefined ? current.enabled : defaults.enabled,
      outlineOpen: current.outlineOpen !== undefined ? current.outlineOpen : defaults.outlineOpen,
      collapseByDefault: current.collapseByDefault !== undefined ? current.collapseByDefault : defaults.collapseByDefault,
      normalizeLegacy: current.normalizeLegacy !== undefined ? current.normalizeLegacy : defaults.normalizeLegacy,
      showUnknown: current.showUnknown !== undefined ? current.showUnknown : defaults.showUnknown,
      theme: current.theme !== undefined ? current.theme : defaults.theme,
      overlayEnabled: current.overlayEnabled !== undefined ? current.overlayEnabled : defaults.overlayEnabled,
      sites: Object.assign({}, defaults.sites, current.sites || {}),
      siteCss: Object.assign({}, defaults.siteCss, current.siteCss || {}),
      mcpBridgeEnabled: current.mcpBridgeEnabled !== undefined ? current.mcpBridgeEnabled : defaults.mcpBridgeEnabled,
      mcpAllowedSites: Object.assign({}, defaults.mcpAllowedSites, current.mcpAllowedSites || {}),
      mcpAllowedActions: Object.assign({}, defaults.mcpAllowedActions, current.mcpAllowedActions || {})
    });
  });
});

chrome.runtime.onMessage.addListener(function (message, _sender, sendResponse) {
  if (!message || (message.type !== "ocs-mcp-status" && message.type !== "ocs-mcp-sync")) return;
  var bridge = globalThis.ocsMcpBridge;
  if (!bridge) {
    sendResponse({ enabled: false, connected: false, permission: false });
    return;
  }
  var work = message.type === "ocs-mcp-sync" ? bridge.sync() : Promise.resolve();
  work.then(function () { return bridge.status(); }).then(sendResponse).catch(function () {
    sendResponse({ enabled: false, connected: false, permission: false });
  });
  return true;
});

if (chrome.storage && chrome.storage.onChanged) {
  chrome.storage.onChanged.addListener(function (changes, area) {
    if (area !== "local") return;
    if (!changes.mcpBridgeEnabled && !changes.mcpAllowedSites && !changes.mcpAllowedActions) return;
    if (globalThis.ocsMcpBridge) globalThis.ocsMcpBridge.sync();
  });
}

if (chrome.permissions && chrome.permissions.onAdded) {
  chrome.permissions.onAdded.addListener(function (perms) {
    var granted = (perms && perms.permissions) || [];
    if (granted.indexOf("nativeMessaging") !== -1 && globalThis.ocsMcpBridge) {
      globalThis.ocsMcpBridge.sync();
    }
  });
  chrome.permissions.onRemoved.addListener(function (perms) {
    var removed = (perms && perms.permissions) || [];
    if (removed.indexOf("nativeMessaging") !== -1) {
      chrome.storage.local.set({ mcpBridgeEnabled: false });
      if (globalThis.ocsMcpBridge) globalThis.ocsMcpBridge.disconnect();
    }
  });
}

if (globalThis.ocsMcpBridge) globalThis.ocsMcpBridge.sync();
