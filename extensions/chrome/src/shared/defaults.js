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
    theme: "ocs",
    overlayEnabled: false,
    sites: {
      grok: true, chatgpt: true, claude: true, gemini: true,
      deepseek: false, openwebui: false, librechat: false,
      perplexity: false, mistral: false, typingmind: false
    },
    siteCss: {
      grok: "", chatgpt: "", claude: "", gemini: "",
      deepseek: "", openwebui: "", librechat: "",
      perplexity: "", mistral: "", typingmind: ""
    },
    mcpBridgeEnabled: false,
    mcpAllowedSites: {
      grok: false, chatgpt: false, claude: false, gemini: false,
      deepseek: false, openwebui: false, librechat: false,
      perplexity: false, mistral: false, typingmind: false
    },
    mcpAllowedActions: {
      status: false, list_tabs: false, get_outline: false, get_parse: false, search_index: false
    }
  };

  root.OCS_THEMES = [
    { id: "ocs", label: "OCS" },
    { id: "mono", label: "Mono" },
    { id: "high-contrast", label: "High contrast" },
    { id: "host", label: "Host" }
  ];

  root.OCS_THEME_IDS = { ocs: true, mono: true, "high-contrast": true, host: true };
})(typeof globalThis !== "undefined" ? globalThis : this);
