if (typeof importScripts === "function") importScripts("shared/defaults.js");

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
      siteCss: Object.assign({}, defaults.siteCss, current.siteCss || {})
    });
  });
});
