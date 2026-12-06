var defaults = globalThis.OCS_DEFAULTS;
var fields = ["enabled", "outlineOpen", "collapseByDefault", "normalizeLegacy", "showUnknown"];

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

fields.forEach(function (key) {
  document.getElementById(key).addEventListener("change", function (event) {
    var next = {};
    next[key] = event.target.checked;
    write(next);
  });
});

document.querySelectorAll("[data-site]").forEach(function (input) {
  input.addEventListener("change", function () {
    write({ sites: readSites() });
  });
});

chrome.storage.local.get(null, function (stored) {
  var merged = Object.assign({}, defaults, stored || {});
  merged.sites = Object.assign({}, defaults.sites, (stored && stored.sites) || {});
  fields.forEach(function (key) {
    document.getElementById(key).checked = !!merged[key];
  });
  document.querySelectorAll("[data-site]").forEach(function (input) {
    var id = input.getAttribute("data-site");
    input.checked = merged.sites[id] !== false;
  });
});
