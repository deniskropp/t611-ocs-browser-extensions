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

  var BLOCK_TAGS = {
    ADDRESS: 1, ARTICLE: 1, ASIDE: 1, BLOCKQUOTE: 1, DD: 1, DETAILS: 1, DIALOG: 1,
    DIV: 1, DL: 1, DT: 1, FIELDSET: 1, FIGCAPTION: 1, FIGURE: 1, FOOTER: 1, FORM: 1,
    H1: 1, H2: 1, H3: 1, H4: 1, H5: 1, H6: 1, HEADER: 1, HGROUP: 1, HR: 1, LI: 1,
    MAIN: 1, NAV: 1, OL: 1, P: 1, PRE: 1, SECTION: 1, TABLE: 1, TR: 1, UL: 1
  };
  var SKIP_SELECTOR = [
    "[data-no-copy]",
    ".sr-only",
    ".thinking-container",
    "[data-pdf-exclude]",
    ".ocs-message-tools",
    ".ocs-copy-btn",
    ".ocs-collapse-btn",
    "#ocs-outline-panel",
    "#ocs-outline-reopen",
    "#ocs-overlay",
    "#ocs-toast",
    "script",
    "style",
    "noscript"
  ].join(",");

  function contentRoot(el) {
    if (!el || !el.querySelector) return el;
    return el.querySelector("[data-response-markdown]") || el;
  }

  function isSkipped(node) {
    if (!node || node.nodeType !== 1 || !node.matches) return false;
    try {
      return node.matches(SKIP_SELECTOR);
    } catch (err) {
      return false;
    }
  }

  function isInvisible(node) {
    if (!node || node.nodeType !== 1) return false;
    if (node.hidden) return true;
    try {
      var view = node.ownerDocument && node.ownerDocument.defaultView;
      var style = view && view.getComputedStyle ? view.getComputedStyle(node) : null;
      if (!style) return false;
      return style.display === "none" || style.visibility === "hidden" || style.visibility === "collapse";
    } catch (err) {
      return false;
    }
  }

  function endsWithNewline(parts) {
    if (!parts.length) return true;
    var last = parts[parts.length - 1];
    return !last || last.charAt(last.length - 1) === "\n";
  }

  function insidePre(node) {
    var parent = node && node.parentElement;
    while (parent) {
      if (parent.nodeName === "PRE") return true;
      parent = parent.parentElement;
    }
    return false;
  }

  function serializeNode(node, skipHidden, parts) {
    if (!node) return;
    if (node.nodeType === 3) {
      var value = node.textContent || "";
      if (!insidePre(node) && /^\s*$/.test(value)) return;
      parts.push(value);
      return;
    }
    if (node.nodeType !== 1) return;
    if (isSkipped(node)) return;
    if (skipHidden && isInvisible(node)) return;
    if (node.nodeName === "BR") {
      parts.push("\n");
      return;
    }
    var block = !!BLOCK_TAGS[node.nodeName];
    if (block && !endsWithNewline(parts)) parts.push("\n");
    Array.prototype.forEach.call(node.childNodes, function (child) {
      serializeNode(child, skipHidden, parts);
    });
    if (block && !endsWithNewline(parts)) parts.push("\n");
  }

  function normalizeExtracted(text) {
    return String(text || "").replace(/\u00a0/g, " ").replace(/[ \t]+\n/g, "\n").replace(/^\n+/g, "").replace(/\n+$/g, "");
  }

  function serializeRoot(rootEl, skipHidden) {
    var parts = [];
    serializeNode(rootEl, skipHidden, parts);
    return normalizeExtracted(parts.join(""));
  }

  /**
   * Message body for parse, copy, and the overlay.
   * Host `textContent` glues Grok's speaker label onto the reply and drops
   * block line breaks, so headers no longer start a line.
   */
  function readMessageText(el) {
    if (!el) return "";
    var rootEl = contentRoot(el);
    var marker = (root.ocsParser && root.ocsParser.MARKER) || "\u2AFB";
    var visible = serializeRoot(rootEl, true);
    var full = serializeRoot(rootEl, false);
    if (visible.indexOf(marker) !== -1) return visible;
    if (full.indexOf(marker) !== -1) return full;
    return visible.trim() ? visible : full;
  }

  root.ocsAdapters = {
    ADAPTERS: ADAPTERS,
    siteIdFromHost: siteIdFromHost,
    adapterById: adapterById,
    findMessageRoots: findMessageRoots,
    readMessageText: readMessageText,
    isEditableElement: isEditableElement,
    closestEditable: closestEditable
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
