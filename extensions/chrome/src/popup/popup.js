var defaults = globalThis.OCS_DEFAULTS;
var fields = ["enabled", "outlineOpen", "collapseByDefault", "normalizeLegacy", "showUnknown", "overlayEnabled"];
var themeIds = globalThis.OCS_THEME_IDS || { ocs: true, mono: true, "high-contrast": true, host: true };
var cssDraft = Object.assign({}, defaults.siteCss);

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
  var merged = Object.assign({}, defaults, stored || {});
  merged.sites = Object.assign({}, defaults.sites, (stored && stored.sites) || {});
  cssDraft = Object.assign({}, defaults.siteCss, (stored && stored.siteCss) || {});
  fields.forEach(function (key) {
    document.getElementById(key).checked = !!merged[key];
  });
  document.getElementById("theme").value = themeIds[merged.theme] ? merged.theme : defaults.theme;
  document.querySelectorAll("[data-site]").forEach(function (input) {
    var id = input.getAttribute("data-site");
    input.checked = merged.sites[id] !== false;
  });
  showCss();
});
