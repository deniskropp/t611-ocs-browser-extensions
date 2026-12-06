/**
 * Shared defaults. Assigned on globalThis so classic scripts and the
 * service worker (via importScripts) see the same object.
 */
(function (root) {
  root.OCS_DEFAULTS = {
    enabled: true,
    outlineOpen: true,
    collapseByDefault: false,
    normalizeLegacy: false,
    showUnknown: false,
    sites: { grok: true, chatgpt: true, claude: true, gemini: true }
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
