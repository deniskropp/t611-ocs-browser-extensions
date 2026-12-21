var defaults = globalThis.OCS_DEFAULTS;
var fields = ["enabled", "outlineOpen", "collapseByDefault", "normalizeLegacy", "showUnknown", "overlayEnabled"];
var themeIds = globalThis.OCS_THEME_IDS || { ocs: true, mono: true, "high-contrast": true, host: true };
var cssDraft = Object.assign({}, defaults.siteCss);

function asBool(value, fallback) {
  return typeof value === "boolean" ? value : fallback;
}

function readSites() {
  var sites = Object.assign({}, defaults.sites);
  document.querySelectorAll("[data-site]").forEach(function (input) {
    sites[input.getAttribute("data-site")] = input.checked;
  });
  return sites;
}

function write(partial) {
  chrome.storage.local.set(partial);
}

function currentCssSite() {
  return document.getElementById("cssSite").value;
}

function showCss() {
  document.getElementById("siteCss").value = cssDraft[currentCssSite()] || "";
}

function saveCss() {
  cssDraft[currentCssSite()] = document.getElementById("siteCss").value;
  write({ siteCss: Object.assign({}, cssDraft) });
}

function applyStored(stored) {
  var source = stored || {};
  cssDraft = Object.assign({}, defaults.siteCss, source.siteCss && typeof source.siteCss === "object" ? source.siteCss : {});
  fields.forEach(function (key) {
    document.getElementById(key).checked = asBool(source[key], defaults[key]);
  });
  document.getElementById("theme").value = themeIds[source.theme] ? source.theme : defaults.theme;
  var sites = Object.assign({}, defaults.sites, source.sites && typeof source.sites === "object" ? source.sites : {});
  document.querySelectorAll("[data-site]").forEach(function (input) {
    var id = input.getAttribute("data-site");
    input.checked = sites[id] !== false;
  });
  showCss();
}

fields.forEach(function (key) {
  document.getElementById(key).addEventListener("change", function (event) {
    var next = {};
    next[key] = event.target.checked;
    write(next);
  });
});

document.getElementById("theme").addEventListener("change", function (event) {
  var value = themeIds[event.target.value] ? event.target.value : defaults.theme;
  write({ theme: value });
});

var OPTIONAL_ORIGINS = {
  deepseek: ["https://chat.deepseek.com/*"],
  openwebui: ["http://localhost/*", "http://127.0.0.1/*", "https://localhost/*"],
  librechat: ["http://localhost/*", "http://127.0.0.1/*", "https://localhost/*"],
  perplexity: ["https://www.perplexity.ai/*", "https://perplexity.ai/*"],
  mistral: ["https://chat.mistral.ai/*"],
  typingmind: ["https://www.typingmind.com/*"]
};

document.querySelectorAll("[data-site]").forEach(function (input) {
  input.addEventListener("change", function () {
    var id = input.getAttribute("data-site");
    if (input.getAttribute("data-optional") === "true" && input.checked && chrome.permissions) {
      chrome.permissions.request({ origins: OPTIONAL_ORIGINS[id] || [] }, function (granted) {
        if (!granted) input.checked = false;
        write({ sites: readSites() });
        chrome.runtime.sendMessage({ type: "ocs-sync-optional" });
      });
      return;
    }
    write({ sites: readSites() });
    if (input.getAttribute("data-optional") === "true") {
      chrome.runtime.sendMessage({ type: "ocs-sync-optional" });
    }
  });
});

document.getElementById("openSidePanel").addEventListener("click", function () {
  var panel = chrome.sidePanel;
  if (!panel || !chrome.windows) return;
  chrome.windows.getCurrent(function (win) {
    panel.open({ windowId: win.id });
  });
});

document.getElementById("cssSite").addEventListener("change", function () {
  showCss();
});

document.getElementById("siteCss").addEventListener("change", saveCss);
document.getElementById("siteCss").addEventListener("blur", saveCss);

function renderIndex(rows) {
  var host = document.getElementById("indexResults");
  host.innerHTML = "";
  (rows || []).forEach(function (row) {
    var item = document.createElement("div");
    item.className = "index-item";
    item.textContent = (row.host || "") + " · " + ((row.headers || []).slice(0, 4).join(", ") || row.title || "untitled");
    host.appendChild(item);
  });
}

function queryIndex() {
  var input = document.getElementById("indexQuery");
  chrome.runtime.sendMessage({ type: "ocs-index-query", query: input.value }, function (response) {
    renderIndex(response && response.rows);
  });
}

document.getElementById("indexQuery").addEventListener("input", queryIndex);

chrome.storage.local.get(null, function (stored) {
  applyStored(stored);
  queryIndex();
});

chrome.storage.onChanged.addListener(function (changes, area) {
  if (area !== "local") return;
  chrome.storage.local.get(null, function (stored) {
    applyStored(stored);
  });
});
