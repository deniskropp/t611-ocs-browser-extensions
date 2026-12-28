/**
 * Service-worker side of the optional MCP native messaging bridge.
 * Connects only after the user enables the bridge and grants nativeMessaging.
 */
(function (root) {
  var HOST_NAME = "com.ocs.display";
  var PAYLOAD_LIMIT = 900000;
  var port = null;
  var connecting = false;

  function policyApi() {
    return root.ocsMcpPolicy;
  }

  function readStored() {
    return new Promise(function (resolve) {
      chrome.storage.local.get(null, function (stored) {
        resolve(stored || {});
      });
    });
  }

  function hasNativePermission() {
    return new Promise(function (resolve) {
      if (!chrome.permissions || !chrome.permissions.contains) {
        resolve(false);
        return;
      }
      chrome.permissions.contains({ permissions: ["nativeMessaging"] }, function (granted) {
        resolve(!!granted);
      });
    });
  }

  function tabList() {
    return new Promise(function (resolve) {
      if (!chrome.tabs || !chrome.tabs.query) {
        resolve([]);
        return;
      }
      chrome.tabs.query({}, function (tabs) {
        resolve(tabs || []);
      });
    });
  }

  function tabById(tabId) {
    return new Promise(function (resolve, reject) {
      chrome.tabs.get(tabId, function (tab) {
        if (chrome.runtime.lastError || !tab) reject(new Error("Tab not found"));
        else resolve(tab);
      });
    });
  }

  function sendTab(tabId, message) {
    return new Promise(function (resolve, reject) {
      chrome.tabs.sendMessage(tabId, message, function (response) {
        if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
        else resolve(response);
      });
    });
  }

  function queryIndex(query) {
    return new Promise(function (resolve) {
      if (typeof root.ocsOpenIndex !== "function") {
        resolve([]);
        return;
      }
      root.ocsOpenIndex().then(function (db) {
        var read = db.transaction("sections", "readonly").objectStore("sections").getAll();
        read.onsuccess = function () {
          var needle = String(query || "").toLowerCase();
          var rows = (read.result || []).filter(function (row) {
            if (!needle) return true;
            var blob = [row.host, row.title, (row.headers || []).join(" ")].join(" ").toLowerCase();
            return blob.indexOf(needle) !== -1;
          }).sort(function (a, b) { return (b.updated || 0) - (a.updated || 0); }).slice(0, 40);
          resolve(rows);
        };
        read.onerror = function () { resolve([]); };
      }).catch(function () { resolve([]); });
    });
  }

  function hostOfTab(tab) {
    try {
      return tab && tab.url ? new URL(tab.url).hostname : "";
    } catch (err) {
      return "";
    }
  }

  function pathOfTab(tab) {
    try {
      return tab && tab.url ? new URL(tab.url).pathname : "";
    } catch (err) {
      return "";
    }
  }

  function capResult(result) {
    var json = JSON.stringify(result);
    if (json.length <= PAYLOAD_LIMIT) return result;
    return {
      truncated: true,
      message: "Result exceeded the native messaging size limit. Request one message with msgIndex.",
      bytes: json.length
    };
  }

  function deny(auth) {
    return { ok: false, error: { code: auth.code, message: auth.message } };
  }

  function handleAction(action, params) {
    var policy = policyApi();
    return readStored().then(function (stored) {
      if (action === "status") {
        var authStatus = policy.authorize(stored, "status");
        var normalized = policy.normalize(stored);
        return {
          ok: true,
          result: {
            enabled: normalized.mcpBridgeEnabled,
            connected: !!port,
            allowedActions: normalized.mcpAllowedActions,
            allowedSites: normalized.mcpAllowedSites,
            denied: authStatus.ok ? null : authStatus.code
          }
        };
      }

      if (action === "list_tabs") {
        var authTabs = policy.authorize(stored, "list_tabs");
        if (!authTabs.ok) return deny(authTabs);
        return tabList().then(function (tabs) {
          var rows = tabs.filter(function (tab) {
            return policy.hostAllowed(authTabs.policy, hostOfTab(tab));
          }).map(function (tab) {
            return {
              tabId: tab.id,
              host: hostOfTab(tab),
              title: tab.title || "",
              path: pathOfTab(tab),
              active: !!tab.active
            };
          });
          return { ok: true, result: { tabs: rows } };
        });
      }

      if (action === "search_index") {
        var authIndex = policy.authorize(stored, "search_index");
        if (!authIndex.ok) return deny(authIndex);
        return queryIndex(params && params.query).then(function (rows) {
          var filtered = rows.filter(function (row) {
            return policy.hostAllowed(authIndex.policy, row.host);
          });
          return { ok: true, result: { rows: filtered } };
        });
      }

      if (action === "get_outline" || action === "get_parse") {
        var normalized = policy.normalize(stored);
        if (!normalized.mcpBridgeEnabled) {
          return deny({ code: "bridge_disabled", message: "MCP bridge is off. Enable it in the OCS/Display popup." });
        }
        if (normalized.mcpAllowedActions[action] !== true) {
          return deny({ code: "action_denied", message: "This MCP action is not opted in." });
        }
        var tabId = Number(params && params.tabId);
        if (!Number.isInteger(tabId)) {
          return { ok: false, error: { code: "bad_request", message: "tabId is required." } };
        }
        return tabById(tabId).then(function (tab) {
          var host = hostOfTab(tab);
          var authTab = policy.authorize(stored, action, host);
          if (!authTab.ok) return deny(authTab);
          return sendTab(tabId, {
            type: "ocs-mcp-snapshot",
            includeParse: action === "get_parse",
            msgIndex: params && params.msgIndex
          }).then(function (snapshot) {
            return { ok: true, result: capResult(snapshot || { messages: [] }) };
          });
        }).catch(function (err) {
          return { ok: false, error: { code: "tab_unavailable", message: String(err && err.message ? err.message : err) } };
        });
      }

      return { ok: false, error: { code: "unknown_action", message: "Unknown MCP action." } };
    });
  }

  function reply(message, payload) {
    if (!port) return;
    try {
      port.postMessage(Object.assign({ v: 1, id: message.id }, payload));
    } catch (err) {
      disconnect();
    }
  }

  function onNativeMessage(message) {
    if (!message || typeof message !== "object") return;
    handleAction(message.action, message.params || {}).then(function (payload) {
      reply(message, payload);
    }).catch(function (err) {
      reply(message, { ok: false, error: { code: "internal", message: String(err && err.message ? err.message : err) } });
    });
  }

  function disconnect() {
    if (port) {
      try { port.disconnect(); } catch (err) { /* already closed */ }
    }
    port = null;
    connecting = false;
  }

  function connect() {
    if (port || connecting) return Promise.resolve(!!port);
    connecting = true;
    return readStored().then(function (stored) {
      if (stored.mcpBridgeEnabled !== true) {
        connecting = false;
        return false;
      }
      return hasNativePermission().then(function (granted) {
        if (!granted || !chrome.runtime.connectNative) {
          connecting = false;
          return false;
        }
        try {
          port = chrome.runtime.connectNative(HOST_NAME);
        } catch (err) {
          connecting = false;
          port = null;
          return false;
        }
        connecting = false;
        port.onMessage.addListener(onNativeMessage);
        port.onDisconnect.addListener(function () {
          port = null;
        });
        return true;
      });
    }).catch(function () {
      connecting = false;
      port = null;
      return false;
    });
  }

  function sync() {
    return readStored().then(function (stored) {
      if (stored.mcpBridgeEnabled === true) return connect();
      disconnect();
      return false;
    });
  }

  function status() {
    return readStored().then(function (stored) {
      return hasNativePermission().then(function (granted) {
        var normalized = policyApi().normalize(stored);
        return {
          enabled: normalized.mcpBridgeEnabled,
          permission: granted,
          connected: !!port,
          allowedActions: normalized.mcpAllowedActions,
          allowedSites: normalized.mcpAllowedSites
        };
      });
    });
  }

  root.ocsMcpBridge = {
    HOST_NAME: HOST_NAME,
    connect: connect,
    disconnect: disconnect,
    sync: sync,
    status: status,
    handleAction: handleAction
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
