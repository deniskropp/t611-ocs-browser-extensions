/**
 * Site adapters. Innermost matching container wins.
 * Grok and ChatGPT are the primary targets; Claude and Gemini use the same table.
 */
(function (root) {
  var ADAPTERS = [
    {
      id: "grok",
      label: "Grok",
      hosts: ["grok.com", "grok.x.ai"],
      selectors: [
        '[data-testid="assistant-message"]',
        '[data-testid="user-message"]',
        '[data-testid="message"]',
        '[data-message-author-role="assistant"]',
        '[role="article"]',
        "article"
      ]
    },
    {
      id: "chatgpt",
      label: "ChatGPT",
      hosts: ["chatgpt.com"],
      selectors: [
        '[data-message-author-role="assistant"]',
        '[data-testid^="conversation-turn"]',
        "article"
      ]
    },
    {
      id: "claude",
      label: "Claude",
      hosts: ["claude.ai"],
      selectors: [
        '[data-testid="assistant-message"]',
        ".font-claude-response",
        "div.standard-markdown",
        "article"
      ]
    },
    {
      id: "gemini",
      label: "Gemini",
      hosts: ["gemini.google.com"],
      selectors: [
        "message-content",
        ".model-response-text",
        '[data-message-author-role="model"]',
        "article"
      ]
    },
    {
      id: "deepseek",
      label: "DeepSeek",
      optional: true,
      hosts: ["chat.deepseek.com"],
      origins: ["https://chat.deepseek.com/*"],
      selectors: [".ds-markdown", '[data-message-author-role="assistant"]', "article"]
    },
    {
      id: "openwebui",
      label: "Open WebUI",
      optional: true,
      hosts: ["localhost", "127.0.0.1"],
      origins: ["http://localhost/*", "http://127.0.0.1/*", "https://localhost/*"],
      selectors: ["[data-message-id]", ".chat-assistant", '[data-message-author-role="assistant"]', "article"]
    },
    {
      id: "librechat",
      label: "LibreChat",
      optional: true,
      hosts: ["localhost", "127.0.0.1"],
      origins: ["http://localhost/*", "http://127.0.0.1/*", "https://localhost/*"],
      selectors: ['[data-message-author-role="assistant"]', ".markdown", "article"]
    },
    {
      id: "perplexity",
      label: "Perplexity",
      optional: true,
      hosts: ["www.perplexity.ai", "perplexity.ai"],
      origins: ["https://www.perplexity.ai/*", "https://perplexity.ai/*"],
      selectors: [".prose", "article"]
    },
    {
      id: "mistral",
      label: "Mistral",
      optional: true,
      hosts: ["chat.mistral.ai"],
      origins: ["https://chat.mistral.ai/*"],
      selectors: ['[data-message-author-role="assistant"]', "article"]
    },
    {
      id: "typingmind",
      label: "TypingMind",
      optional: true,
      hosts: ["www.typingmind.com"],
      origins: ["https://www.typingmind.com/*"],
      selectors: ['[data-message-author-role="assistant"]', "article"]
    }
  ];

  function siteIdFromHost(hostname) {
    var host = String(hostname || "").toLowerCase().replace(/\.$/, "");
    for (var i = 0; i < ADAPTERS.length; i++) {
      var adapter = ADAPTERS[i];
      for (var j = 0; j < adapter.hosts.length; j++) {
        var item = adapter.hosts[j];
        if (host === item || host.endsWith("." + item)) return adapter.id;
      }
    }
    return null;
  }

  function adapterById(id) {
    for (var i = 0; i < ADAPTERS.length; i++) {
      if (ADAPTERS[i].id === id) return ADAPTERS[i];
    }
    return null;
  }

  function isEditableElement(el) {
    if (!el || el.nodeType !== 1 || !el.hasAttribute || !el.hasAttribute("contenteditable")) return false;
    return el.getAttribute("contenteditable") !== "false";
  }

  function closestEditable(el) {
    var node = el;
    while (node && node.nodeType === 1) {
      if (isEditableElement(node)) return node;
      node = node.parentElement;
    }
    return null;
  }

  function findMessageRoots(doc, adapter, marker, options) {
    var mark = marker || (root.ocsParser && root.ocsParser.MARKER) || "\u2AFB";
    var normalizeLegacy = !!(options && options.normalizeLegacy);
    var selectorByElement = new Map();
    adapter.selectors.forEach(function (selector) {
      var nodes;
      try {
        nodes = doc.querySelectorAll(selector);
      } catch (err) {
        return;
      }
      Array.prototype.forEach.call(nodes, function (el) {
        if (selectorByElement.has(el)) return;
        var text = el.textContent || "";
        var hasMarker = text.indexOf(mark) !== -1;
        var hasLegacy = normalizeLegacy && /(^|\n)[\u00D7\u2A3B](?=[A-Za-z])/.test(text);
        if (!hasMarker && !hasLegacy) return;
        if (el.closest && el.closest("#ocs-outline-panel, #ocs-outline-reopen, #ocs-overlay, #ocs-toast")) return;
        if (el.closest && el.closest("textarea, input, select, form")) return;
        var editable = closestEditable(el);
        if (editable && editable !== el) return;
        selectorByElement.set(el, selector);
      });
    });
    var all = Array.from(selectorByElement.keys());
    var inner = all.filter(function (el) {
      return !all.some(function (other) {
        return other !== el && el.contains(other);
      });
    });
    return inner.map(function (el) {
      return { el: el, selector: selectorByElement.get(el) };
    });
  }

  root.ocsAdapters = {
    ADAPTERS: ADAPTERS,
    siteIdFromHost: siteIdFromHost,
    adapterById: adapterById,
    findMessageRoots: findMessageRoots,
    isEditableElement: isEditableElement,
    closestEditable: closestEditable
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
