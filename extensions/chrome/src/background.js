importScripts("shared/defaults.js");

chrome.runtime.onInstalled.addListener(function () {
  var defaults = globalThis.OCS_DEFAULTS;
  chrome.storage.local.get(null, function (current) {
    chrome.storage.local.set({
      enabled: current.enabled !== undefined ? current.enabled : defaults.enabled,
      outlineOpen: current.outlineOpen !== undefined ? current.outlineOpen : defaults.outlineOpen,
      collapseByDefault: current.collapseByDefault !== undefined ? current.collapseByDefault : defaults.collapseByDefault,
      normalizeLegacy: current.normalizeLegacy !== undefined ? current.normalizeLegacy : defaults.normalizeLegacy,
      showUnknown: current.showUnknown !== undefined ? current.showUnknown : defaults.showUnknown,
      sites: Object.assign({}, defaults.sites, current.sites || {})
    });
  });
});
