/**
 * chrome.* shim for the Android WebView. Settings stay on device.
 * Native bridge: window.OcsAndroid. Tests without a bridge use localStorage.
 */
(function (root) {
  if (root.__ocsDisplayInjected) return;
  root.__ocsDisplayInjected = true;

  var localListeners = [];
  var localCache = null;
  var sessionCache = {};

  function nativeBridge() {
    return root.OcsAndroid || null;
  }

  function parseJson(text, fallback) {
    try {
      return JSON.parse(text);
    } catch (err) {
      return fallback;
    }
  }

  function readLocal() {
    if (localCache) return localCache;
    var bridge = nativeBridge();
    if (bridge && typeof bridge.getLocalJson === "function") {
      localCache = parseJson(bridge.getLocalJson(), {});
      return localCache;
    }
    try {
      localCache = parseJson(root.localStorage.getItem("ocs-display-settings-android") || "{}", {});
    } catch (err) {
      localCache = {};
    }
    return localCache;
  }

  function emitLocal(partial, next) {
    var changes = {};
    Object.keys(partial || {}).forEach(function (key) {
      changes[key] = { newValue: next[key] };
    });
    localListeners.forEach(function (fn) {
      fn(changes, "local");
    });
  }

  function writeLocal(partial) {
    var next = Object.assign({}, readLocal(), partial || {});
    localCache = next;
    var json = JSON.stringify(next);
    var bridge = nativeBridge();
    if (bridge && typeof bridge.setLocalJson === "function") bridge.setLocalJson(json);
    else {
      try {
        root.localStorage.setItem("ocs-display-settings-android", json);
      } catch (err) {}
    }
    emitLocal(partial, next);
  }

  function readSession() {
    var bridge = nativeBridge();
    if (bridge && typeof bridge.getSessionJson === "function") {
      return parseJson(bridge.getSessionJson(), {});
    }
    return sessionCache;
  }

  function writeSession(partial) {
    var next = Object.assign({}, readSession(), partial || {});
    sessionCache = next;
    var bridge = nativeBridge();
    if (bridge && typeof bridge.setSessionJson === "function") {
      bridge.setSessionJson(JSON.stringify(next));
    }
  }

  function applyGet(store, keys) {
    if (keys == null) return Object.assign({}, store);
    if (typeof keys === "string") {
      var one = {};
      if (store[keys] !== undefined) one[keys] = store[keys];
      return one;
    }
    if (Array.isArray(keys)) {
      var many = {};
      keys.forEach(function (key) {
        if (store[key] !== undefined) many[key] = store[key];
      });
      return many;
    }
    return Object.assign({}, keys, store);
  }

  function storageArea(reader, writer) {
    return {
      get: function (keys, cb) {
        var result = applyGet(reader(), keys);
        if (typeof cb === "function") cb(result);
        return Promise.resolve(result);
      },
      set: function (items, cb) {
        writer(items || {});
        if (typeof cb === "function") cb();
        return Promise.resolve();
      }
    };
  }

  root.chrome = root.chrome || {};
  root.chrome.storage = {
    local: storageArea(readLocal, writeLocal),
    session: storageArea(readSession, writeSession),
    onChanged: {
      addListener: function (fn) {
        localListeners.push(fn);
      },
      removeListener: function (fn) {
        localListeners = localListeners.filter(function (item) {
          return item !== fn;
        });
      }
    }
  };

  root.chrome.runtime = {
    lastError: null,
    sendMessage: function (message, cb) {
      var bridge = nativeBridge();
      var response = null;
      if (bridge && typeof bridge.onRuntimeMessage === "function") {
        var raw = bridge.onRuntimeMessage(JSON.stringify(message || {}));
        response = raw ? parseJson(raw, null) : null;
      }
      if (typeof cb === "function") cb(response);
      return Promise.resolve(response);
    },
    onMessage: {
      addListener: function () {}
    }
  };

  root.__ocsAndroidNotifySettings = function (json) {
    var next = parseJson(json, {});
    var prev = readLocal();
    localCache = next;
    var changes = {};
    Object.keys(next).forEach(function (key) {
      changes[key] = { oldValue: prev[key], newValue: next[key] };
    });
    localListeners.forEach(function (fn) {
      fn(changes, "local");
    });
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
