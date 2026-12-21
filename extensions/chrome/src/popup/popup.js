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

document.querySelectorAll("[data-site]").forEach(function (input) {
  input.addEventListener("change", function () {
    write({ sites: readSites() });
  });
});

document.getElementById("cssSite").addEventListener("change", function () {
  showCss();
});

document.getElementById("siteCss").addEventListener("change", saveCss);
document.getElementById("siteCss").addEventListener("blur", saveCss);

chrome.storage.local.get(null, function (stored) {
  applyStored(stored);
});

chrome.storage.onChanged.addListener(function (changes, area) {
  if (area !== "local") return;
  chrome.storage.local.get(null, function (stored) {
    applyStored(stored);
  });
});
