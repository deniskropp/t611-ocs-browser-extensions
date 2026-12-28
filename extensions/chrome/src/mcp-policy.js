/**
 * MCP bridge policy. Deny-all until the user opts in per action and site.
 * Pure helpers so Node tests can load this file without Chrome.
 */
(function (root) {
  var ACTIONS = ["status", "list_tabs", "get_outline", "get_parse", "search_index"];
  var ACTION_SET = {
    status: true,
    list_tabs: true,
    get_outline: true,
    get_parse: true,
    search_index: true
  };
  var HOSTS = [
    { id: "grok", hosts: ["grok.com", "grok.x.ai"] },
    { id: "chatgpt", hosts: ["chatgpt.com"] },
    { id: "claude", hosts: ["claude.ai"] },
    { id: "gemini", hosts: ["gemini.google.com"] },
    { id: "deepseek", hosts: ["chat.deepseek.com"] },
    { id: "openwebui", hosts: ["localhost", "127.0.0.1"] },
    { id: "librechat", hosts: ["localhost", "127.0.0.1"] },
    { id: "perplexity", hosts: ["www.perplexity.ai", "perplexity.ai"] },
    { id: "mistral", hosts: ["chat.mistral.ai"] },
    { id: "typingmind", hosts: ["www.typingmind.com"] }
  ];

  function defaultSites() {
    var sites = {};
    for (var i = 0; i < HOSTS.length; i++) sites[HOSTS[i].id] = false;
    return sites;
  }

  function defaultActions() {
    var actions = {};
    for (var i = 0; i < ACTIONS.length; i++) actions[ACTIONS[i]] = false;
    return actions;
  }

  function asBool(value) {
    return value === true;
  }

  function readSites(stored) {
    var next = defaultSites();
    var source = stored && typeof stored === "object" ? stored : {};
    Object.keys(next).forEach(function (id) {
      next[id] = asBool(source[id]);
    });
    return next;
  }

  function readActions(stored) {
    var next = defaultActions();
    var source = stored && typeof stored === "object" ? stored : {};
    Object.keys(next).forEach(function (id) {
      next[id] = asBool(source[id]);
    });
    return next;
  }

  function normalize(stored) {
    var source = stored || {};
    return {
      mcpBridgeEnabled: source.mcpBridgeEnabled === true,
      mcpAllowedSites: readSites(source.mcpAllowedSites),
      mcpAllowedActions: readActions(source.mcpAllowedActions)
    };
  }

  function hostnameOf(value) {
    var raw = String(value || "").trim().toLowerCase();
    if (!raw) return "";
    try {
      if (raw.indexOf("://") !== -1) return new URL(raw).hostname.replace(/\.$/, "");
    } catch (err) {
      return "";
    }
    return raw.replace(/\.$/, "");
  }

  function siteIdFromHost(hostname) {
    var host = hostnameOf(hostname);
    if (!host) return null;
    for (var i = 0; i < HOSTS.length; i++) {
      var adapter = HOSTS[i];
      for (var j = 0; j < adapter.hosts.length; j++) {
        var item = adapter.hosts[j];
        if (host === item || host.slice(-(item.length + 1)) === "." + item) return adapter.id;
      }
    }
    return null;
  }

  function allowedSiteIds(policy) {
    return Object.keys(policy.mcpAllowedSites).filter(function (id) {
      return policy.mcpAllowedSites[id] === true;
    });
  }

  function hostAllowed(policy, hostname) {
    var id = siteIdFromHost(hostname);
    if (!id) {
      var host = hostnameOf(hostname);
      if (host === "localhost" || host === "127.0.0.1") {
        return policy.mcpAllowedSites.openwebui === true || policy.mcpAllowedSites.librechat === true;
      }
      return false;
    }
    if (id === "openwebui" || id === "librechat") {
      return policy.mcpAllowedSites.openwebui === true || policy.mcpAllowedSites.librechat === true;
    }
    return policy.mcpAllowedSites[id] === true;
  }

  function authorize(stored, action, hostname) {
    var policy = normalize(stored);
    if (!policy.mcpBridgeEnabled) {
      return { ok: false, code: "bridge_disabled", message: "MCP bridge is off. Enable it in the OCS/Display popup." };
    }
    if (!ACTION_SET[action]) {
      return { ok: false, code: "unknown_action", message: "Unknown MCP action." };
    }
    if (action === "status") return { ok: true, policy: policy };
    if (policy.mcpAllowedActions[action] !== true) {
      return { ok: false, code: "action_denied", message: "This MCP action is not opted in." };
    }
    if (action === "list_tabs" || action === "search_index") {
      if (!allowedSiteIds(policy).length) {
        return { ok: false, code: "host_denied", message: "No MCP hosts are opted in." };
      }
      return { ok: true, policy: policy };
    }
    if (!hostAllowed(policy, hostname)) {
      return { ok: false, code: "host_denied", message: "This host is not opted in for MCP." };
    }
    return { ok: true, policy: policy };
  }

  root.ocsMcpPolicy = {
    ACTIONS: ACTIONS,
    HOSTS: HOSTS,
    defaultSites: defaultSites,
    defaultActions: defaultActions,
    normalize: normalize,
    siteIdFromHost: siteIdFromHost,
    hostAllowed: hostAllowed,
    allowedSiteIds: allowedSiteIds,
    authorize: authorize
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
