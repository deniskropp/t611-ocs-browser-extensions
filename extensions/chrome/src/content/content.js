/**
 * Content script. Phase 3: theming, nested sections, export/copy,
 * optional OCS Mode overlay, and per-site custom CSS.
 * Alt+J / Alt+K move, Alt+[ folds, Alt+] opens, Alt+O toggles the outline,
 * Alt+M opens OCS mode for the active message.
 */
(function () {
  var defaults = globalThis.OCS_DEFAULTS || {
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
    }
  };
  var themeIds = globalThis.OCS_THEME_IDS || { ocs: true, mono: true, "high-contrast": true, host: true };

  var settings = {
    enabled: defaults.enabled,
    outlineOpen: defaults.outlineOpen,
    collapseByDefault: defaults.collapseByDefault,
    normalizeLegacy: defaults.normalizeLegacy,
    showUnknown: defaults.showUnknown,
    theme: defaults.theme,
    overlayEnabled: defaults.overlayEnabled,
    sites: Object.assign({}, defaults.sites),
    siteCss: Object.assign({}, defaults.siteCss)
  };

  var originals = new WeakMap();
  var settingsGen = 0;
  var activeIndex = -1;
  var outlinePanel = null;
  var reopenButton = null;
  var SITE_CSS_LIMIT = 20000;

  function currentSiteId() {
    return globalThis.ocsAdapters.siteIdFromHost(location.hostname);
  }

  function siteAllowed() {
    var id = currentSiteId();
    if (!id) return true;
    return settings.sites[id] !== false;
  }

  function displayOn() {
    return settings.enabled && siteAllowed();
  }

  function sanitizeCss(css) {
    return String(css || "")
      .replace(/\u0000/g, "")
      .replace(/<\/style/gi, "")
      .slice(0, SITE_CSS_LIMIT);
  }

  function applyTheme() {
    var theme = themeIds[settings.theme] ? settings.theme : "ocs";
    document.documentElement.setAttribute("data-ocs-theme", theme);
  }

  function parseCssColor(value) {
    var match = String(value || "").match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
    if (!match) return null;
    return { r: Number(match[1]), g: Number(match[2]), b: Number(match[3]), a: match[4] == null ? 1 : Number(match[4]) };
  }

  function relativeLuminance(color) {
    function channel(value) {
      var c = value / 255;
      return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    }
    return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
  }

  function hostIsLight() {
    var node = document.querySelector("[data-ocs-processed]") || document.body || document.documentElement;
    while (node) {
      var painted = parseCssColor(window.getComputedStyle(node).backgroundColor);
      if (painted && painted.a >= 0.5) return relativeLuminance(painted) > 0.45;
      node = node.parentElement;
    }
    var scheme = String(window.getComputedStyle(document.documentElement).colorScheme || "");
    if (/\blight\b/.test(scheme) && !/\bdark\b/.test(scheme)) return true;
    if (/\bdark\b/.test(scheme) && !/\blight\b/.test(scheme)) return false;
    return !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches);
  }

  function applyHostContrast() {
    document.documentElement.setAttribute("data-ocs-host", hostIsLight() ? "light" : "dark");
  }

  function isTypingTarget(target) {
    if (!target || !target.closest) return false;
    if (target.closest("textarea, input, select")) return true;
    var editable = globalThis.ocsAdapters && globalThis.ocsAdapters.closestEditable
      ? globalThis.ocsAdapters.closestEditable(target)
      : null;
    if (editable) return true;
    var node = target.nodeType === 1 ? target : target.parentElement;
    while (node) {
      if (node.hasAttribute && node.hasAttribute("contenteditable") && node.getAttribute("contenteditable") !== "false") {
        return true;
      }
      node = node.parentElement;
    }
    return false;
  }

  function applySiteCss() {
    var tag = document.getElementById("ocs-site-css");
    var id = currentSiteId();
    var css = displayOn() && id ? sanitizeCss(settings.siteCss[id]) : "";
    if (!css) {
      if (tag) tag.remove();
      return;
    }
    if (!tag) {
      tag = document.createElement("style");
      tag.id = "ocs-site-css";
      document.documentElement.appendChild(tag);
    }
    if (tag.textContent !== css) tag.textContent = css;
  }

  function applyRootClass() {
    document.documentElement.classList.toggle("ocs-display-off", !displayOn());
    applyTheme();
    applyHostContrast();
    applySiteCss();
    if (!displayOn() && globalThis.ocsOverlay) globalThis.ocsOverlay.close();
  }

  function headers() {
    return Array.prototype.filter.call(
      document.querySelectorAll(".ocs-section-header"),
      function (header) {
        if (header.closest("#ocs-overlay")) return false;
        if (settings.showUnknown) return true;
        return header.dataset.ocsKnown !== "false";
      }
    );
  }

  function messageText(el) {
    if (globalThis.ocsAdapters && globalThis.ocsAdapters.readMessageText) {
      return globalThis.ocsAdapters.readMessageText(el);
    }
    return (el && el.textContent) || "";
  }

  function originalText(el) {
    var saved = originals.get(el);
    if (saved && saved.text) return saved.text;
    return messageText(el);
  }

  function parsedFor(el) {
    return globalThis.ocsParser.parseOcsMessage(originalText(el), {
      normalizeLegacy: settings.normalizeLegacy
    });
  }

  function scrollBehavior() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  }

  function flash(message) {
    var note = document.getElementById("ocs-toast");
    if (!note) {
      note = document.createElement("div");
      note.id = "ocs-toast";
      note.setAttribute("role", "status");
      document.body.appendChild(note);
    }
    note.textContent = message;
    note.classList.add("ocs-toast-show");
    clearTimeout(note._timer);
    note._timer = setTimeout(function () { note.classList.remove("ocs-toast-show"); }, 1400);
  }

  function copyMessage(el) {
    var text = globalThis.ocsExport.toPlain(parsedFor(el));
    globalThis.ocsExport.copyText(text).then(function () { flash("Copied message"); }).catch(function () {
      flash("Copy failed");
    });
  }

  function exportMessage(el, format) {
    var parsed = parsedFor(el);
    var stamp = globalThis.ocsExport.stamp();
    if (format === "md") {
      globalThis.ocsExport.download("ocs-message-" + stamp + ".md", globalThis.ocsExport.toMarkdown(parsed), "text/markdown;charset=utf-8");
    } else if (format === "kl") {
      globalThis.ocsExport.download("ocs-message-" + stamp + ".kl", globalThis.ocsExport.toKickLang(parsed), "text/plain;charset=utf-8");
    } else {
      globalThis.ocsExport.download("ocs-message-" + stamp + ".txt", globalThis.ocsExport.toPlain(parsed), "text/plain;charset=utf-8");
    }
  }

  function openOverlay(el) {
    if (!el) return;
    globalThis.ocsOverlay.open({
      text: originalText(el),
      normalizeLegacy: settings.normalizeLegacy,
      collapseByDefault: settings.collapseByDefault,
      title: "OCS mode"
    });
  }

  function ensureTools(el) {
    var existing = el.querySelector(":scope > .ocs-message-tools");
    if (existing) existing.remove();
    var tools = document.createElement("div");
    tools.className = "ocs-message-tools";
    tools.setAttribute("role", "toolbar");
    tools.setAttribute("aria-label", "OCS message actions");

    function add(label, title, handler) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "ocs-tool-btn";
      button.textContent = label;
      button.title = title;
      button.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();
        handler();
      });
      tools.appendChild(button);
    }

    add("Copy", "Copy structured message", function () { copyMessage(el); });
    add("MD", "Export Markdown", function () { exportMessage(el, "md"); });
    add("TXT", "Export plain text", function () { exportMessage(el, "txt"); });
    add("KL", "Export KickLang", function () { exportMessage(el, "kl"); });
    if (settings.overlayEnabled) {
      add("OCS mode", "Open OCS mode overlay", function () { openOverlay(el); });
    }
    el.insertBefore(tools, el.firstChild);
  }

  function ensureReopen() {
    if (reopenButton) return reopenButton;
    reopenButton = document.createElement("button");
    reopenButton.id = "ocs-outline-reopen";
    reopenButton.type = "button";
    reopenButton.textContent = "\u2AFB";
    reopenButton.title = "Show OCS outline";
    reopenButton.addEventListener("click", function () {
      settings.outlineOpen = true;
      chrome.storage.local.set({ outlineOpen: true });
      updateOutline();
    });
    document.body.appendChild(reopenButton);
    return reopenButton;
  }

  function ensureOutlinePanel() {
    if (outlinePanel) return outlinePanel;
    outlinePanel = document.createElement("div");
    outlinePanel.id = "ocs-outline-panel";
    outlinePanel.innerHTML =
      '<div class="ocs-outline-header">' +
      "<span>\u2AFB Outline</span>" +
      '<button class="ocs-outline-close" type="button" title="Hide" aria-label="Hide outline">\u00D7</button>' +
      "</div>" +
      '<div class="ocs-outline-actions">' +
      '<button type="button" class="ocs-outline-action" data-ocs-outline-copy>Copy</button>' +
      '<button type="button" class="ocs-outline-action" data-ocs-outline-md>MD</button>' +
      '<button type="button" class="ocs-outline-action" data-ocs-outline-txt>TXT</button>' +
      '<button type="button" class="ocs-outline-action" data-ocs-outline-kl>KL</button>' +
      '<button type="button" class="ocs-outline-action" data-ocs-outline-overlay>OCS mode</button>' +
      "</div>" +
      '<div class="ocs-outline-list"></div>';
    document.body.appendChild(outlinePanel);
    outlinePanel.querySelector(".ocs-outline-close").addEventListener("click", function () {
      settings.outlineOpen = false;
      chrome.storage.local.set({ outlineOpen: false });
      updateOutline();
    });
    outlinePanel.querySelector("[data-ocs-outline-copy]").addEventListener("click", function () {
      var root = activeRoot();
      if (root) copyMessage(root);
    });
    outlinePanel.querySelector("[data-ocs-outline-md]").addEventListener("click", function () {
      var root = activeRoot();
      if (root) exportMessage(root, "md");
    });
    outlinePanel.querySelector("[data-ocs-outline-txt]").addEventListener("click", function () {
      var root = activeRoot();
      if (root) exportMessage(root, "txt");
    });
    outlinePanel.querySelector("[data-ocs-outline-kl]").addEventListener("click", function () {
      var root = activeRoot();
      if (root) exportMessage(root, "kl");
    });
    outlinePanel.querySelector("[data-ocs-outline-overlay]").addEventListener("click", function () {
      var root = activeRoot();
      if (root) openOverlay(root);
    });
    return outlinePanel;
  }

  function activeRoot() {
    var list = headers();
    var header = list[activeIndex] || list[0];
    if (header) return header.closest("[data-ocs-processed]");
    return document.querySelector("[data-ocs-processed]");
  }

  function updateOutline() {
    var listHeaders = headers();
    var panel = outlinePanel;
    var reopen = reopenButton;
    if (!displayOn() || listHeaders.length === 0 || !settings.outlineOpen) {
      if (panel) panel.classList.add("ocs-outline-hidden");
      if (reopen) {
        var showReopen = displayOn() && listHeaders.length > 0 && !settings.outlineOpen;
        reopen.classList.toggle("ocs-reopen-hidden", !showReopen);
      } else if (displayOn() && listHeaders.length > 0 && !settings.outlineOpen) {
        ensureReopen().classList.remove("ocs-reopen-hidden");
      }
      return;
    }

    panel = ensureOutlinePanel();
    panel.classList.remove("ocs-outline-hidden");
    var overlayBtn = panel.querySelector("[data-ocs-outline-overlay]");
    if (overlayBtn) overlayBtn.hidden = !settings.overlayEnabled;
    if (reopen) reopen.classList.add("ocs-reopen-hidden");
    var list = panel.querySelector(".ocs-outline-list");
    list.innerHTML = "";
    listHeaders.forEach(function (span, index) {
      var type = span.dataset.ocsType || "unknown";
      var known = span.dataset.ocsKnown !== "false";
      var section = span.closest(".ocs-section");
      var depth = section ? Number(section.dataset.ocsDepth || 0) : 0;
      var label = globalThis.ocsParser.sectionLabel({
        type: type,
        scope: span.dataset.ocsScope || "",
        value: span.dataset.ocsValue || ""
      });
      var item = document.createElement("button");
      item.type = "button";
      item.className = "ocs-outline-item ocs-type-" + globalThis.ocsHighlighter.cssType(type, known);
      item.dataset.ocsType = type;
      item.dataset.ocsKnown = span.dataset.ocsKnown || "true";
      item.dataset.ocsDepth = String(depth);
      item.style.setProperty("--ocs-depth", String(depth));
      if (index === activeIndex) item.classList.add("ocs-outline-active");
      var typeEl = document.createElement("span");
      typeEl.className = "ocs-outline-type";
      typeEl.textContent = label;
      item.appendChild(typeEl);
      item.title = span.getAttribute("title") || label;
      item.addEventListener("click", function () {
        activeIndex = index;
        span.scrollIntoView({ behavior: scrollBehavior(), block: "center" });
        span.classList.add("ocs-flash");
        setTimeout(function () { span.classList.remove("ocs-flash"); }, 1200);
        updateOutline();
      });
      list.appendChild(item);
    });
  }

  function hasOurMarkup(el) {
    return !!el.querySelector(".ocs-section, .ocs-section-header, .ocs-message-tools");
  }

  function foldKey(el) {
    var parsed = parsedFor(el);
    var raw = parsed.sections.map(function (section) { return section.header; }).join("\n");
    var hash = 5381;
    for (var i = 0; i < raw.length; i++) hash = ((hash << 5) + hash) + raw.charCodeAt(i);
    return "ocs-fold-" + (hash >>> 0).toString(16);
  }

  function sessionStore() {
    return chrome.storage && chrome.storage.session ? chrome.storage.session : null;
  }

  function saveFolds(el) {
    var store = sessionStore();
    if (!store || !el) return;
    var folded = [];
    Array.prototype.forEach.call(el.querySelectorAll(":scope .ocs-section"), function (section, index) {
      if (section.classList.contains("ocs-collapsed")) folded.push(index);
    });
    var payload = {};
    payload[foldKey(el)] = folded;
    store.set(payload);
  }

  function restoreFolds(el) {
    var store = sessionStore();
    if (!store || !el) return;
    var key = foldKey(el);
    store.get(key, function (stored) {
      var folded = stored && stored[key];
      if (!Array.isArray(folded) || !folded.length) return;
      var sections = el.querySelectorAll(".ocs-section");
      folded.forEach(function (index) {
        if (sections[index]) globalThis.ocsHighlighter.setCollapsed(sections[index], true);
      });
    });
  }

  function indexMessage(el) {
    if (!el || !chrome.runtime || !chrome.runtime.sendMessage) return;
    var parsed = parsedFor(el);
    chrome.runtime.sendMessage({
      type: "ocs-index",
      record: {
        id: location.hostname + ":" + (el.dataset.ocsMsg || "0") + ":" + foldKey(el),
        host: location.hostname,
        path: location.pathname,
        title: document.title || "",
        headers: parsed.sections.map(function (section) {
          return globalThis.ocsParser.sectionLabel(section);
        }),
        updated: Date.now()
      }
    });
  }

  function processRoot(el, msgIndex) {
    var saved = originals.get(el);
    var ours = hasOurMarkup(el);
    if (ours && saved && saved.gen === settingsGen && el.dataset.ocsStamp === el.textContent) return;
    if (ours) globalThis.ocsHighlighter.unwrapRoot(el);
    originals.set(el, { html: el.innerHTML, text: messageText(el), gen: settingsGen });
    globalThis.ocsHighlighter.highlightHeaders(el, settings.normalizeLegacy);
    globalThis.ocsHighlighter.sectionize(el, settings.collapseByDefault, { msgIndex: msgIndex });
    var directives = globalThis.ocsParser.readDisplayDirectives
      ? globalThis.ocsParser.readDisplayDirectives(parsedFor(el))
      : { foldTypes: [], versionMismatch: false, version: "" };
    if (globalThis.ocsHighlighter.applyDirectiveFolds) {
      globalThis.ocsHighlighter.applyDirectiveFolds(el, directives.foldTypes);
    }
    restoreFolds(el);
    ensureTools(el);
    if (directives.versionMismatch) {
      el.dataset.ocsSpecWarn = directives.version;
    } else {
      delete el.dataset.ocsSpecWarn;
    }
    el.dataset.ocsProcessed = "true";
    el.dataset.ocsMsg = String(msgIndex);
    el.dataset.ocsStamp = el.textContent;
    indexMessage(el);
  }

  function processMessages() {
    applyRootClass();
    if (!displayOn()) {
      updateOutline();
      return;
    }
    var id = currentSiteId();
    var adapter = (id && globalThis.ocsAdapters.adapterById(id)) || globalThis.ocsAdapters.ADAPTERS[0];
    var hits = globalThis.ocsAdapters.findMessageRoots(document, adapter, undefined, {
      normalizeLegacy: settings.normalizeLegacy
    });
    hits.forEach(function (hit, index) { processRoot(hit.el, index); });
    setTimeout(updateOutline, 40);
  }

  function asTheme(value) {
    return themeIds[value] ? value : defaults.theme;
  }

  function readSiteCss(stored) {
    var next = Object.assign({}, defaults.siteCss);
    var source = stored && stored.siteCss && typeof stored.siteCss === "object" ? stored.siteCss : {};
    Object.keys(next).forEach(function (id) {
      next[id] = typeof source[id] === "string" ? source[id] : "";
    });
    return next;
  }

  function readSettings(stored) {
    settings.enabled = stored.enabled !== false;
    settings.outlineOpen = stored.outlineOpen !== false;
    settings.collapseByDefault = stored.collapseByDefault === true;
    settings.normalizeLegacy = stored.normalizeLegacy === true;
    settings.showUnknown = stored.showUnknown === true;
    settings.theme = asTheme(stored.theme);
    settings.overlayEnabled = stored.overlayEnabled === true;
    settings.sites = Object.assign({}, defaults.sites, stored.sites || {});
    settings.siteCss = readSiteCss(stored);
  }

  function structuralChange(previous) {
    return previous.normalizeLegacy !== settings.normalizeLegacy ||
      previous.collapseByDefault !== settings.collapseByDefault ||
      previous.overlayEnabled !== settings.overlayEnabled ||
      previous.theme !== settings.theme;
  }

  chrome.storage.local.get(null, function (stored) {
    readSettings(stored || {});
    processMessages();
  });

  chrome.storage.onChanged.addListener(function (changes, area) {
    if (area !== "local") return;
    var previous = {
      normalizeLegacy: settings.normalizeLegacy,
      collapseByDefault: settings.collapseByDefault,
      overlayEnabled: settings.overlayEnabled,
      theme: settings.theme
    };
    chrome.storage.local.get(null, function (stored) {
      readSettings(stored || {});
      if (structuralChange(previous)) settingsGen += 1;
      document.querySelectorAll("[data-ocs-processed]").forEach(function (el) {
        if (previous.normalizeLegacy !== settings.normalizeLegacy) delete el.dataset.ocsProcessed;
      });
      processMessages();
    });
  });

  var timer = null;
  var observer = new MutationObserver(function (mutations) {
    var relevant = mutations.some(function (mutation) {
      var target = mutation.target;
      var el = target.nodeType === 1 ? target : target.parentElement;
      if (!el || !el.closest) return true;
      if (el.closest("#ocs-outline-panel, #ocs-outline-reopen, #ocs-overlay, #ocs-toast, #ocs-site-css, .ocs-message-tools, .ocs-copy-btn, .ocs-collapse-btn")) return false;
      if (mutation.type === "attributes" && mutation.attributeName && mutation.attributeName.indexOf("data-ocs-") === 0) return false;
      return true;
    });
    if (!relevant) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(processMessages, 150);
  });
  observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["class", "style"] });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-color-mode"] });

  document.addEventListener("keydown", function (event) {
    if (!displayOn()) return;
    if (event.key === "Escape" && globalThis.ocsOverlay && globalThis.ocsOverlay.isOpen()) {
      event.preventDefault();
      globalThis.ocsOverlay.close();
      return;
    }
    if (!event.altKey || event.metaKey || event.ctrlKey) return;
    if (isTypingTarget(event.target)) return;
    var list = headers();
    if (event.code === "KeyO") {
      event.preventDefault();
      settings.outlineOpen = !settings.outlineOpen;
      chrome.storage.local.set({ outlineOpen: settings.outlineOpen });
      updateOutline();
      return;
    }
    if (event.code === "KeyM") {
      if (!settings.overlayEnabled) return;
      event.preventDefault();
      if (globalThis.ocsOverlay.isOpen()) globalThis.ocsOverlay.close();
      else openOverlay(activeRoot());
      return;
    }
    if (!list.length) return;
    if (event.code === "KeyJ" || event.code === "KeyK") {
      event.preventDefault();
      var dir = event.code === "KeyJ" ? 1 : -1;
      if (activeIndex < 0 || activeIndex >= list.length) activeIndex = dir === 1 ? -1 : 0;
      activeIndex = (activeIndex + dir + list.length) % list.length;
      var span = list[activeIndex];
      span.scrollIntoView({ behavior: scrollBehavior(), block: "center" });
      span.classList.add("ocs-flash");
      setTimeout(function () { span.classList.remove("ocs-flash"); }, 1200);
      updateOutline();
      return;
    }
    if (event.code === "BracketLeft" || event.code === "BracketRight") {
      event.preventDefault();
      var current = list[activeIndex] || list[0];
      var section = current && current.closest(".ocs-section");
      if (!section) return;
      globalThis.ocsHighlighter.setCollapsed(section, event.code === "BracketLeft");
      saveFolds(section.closest("[data-ocs-processed]"));
    }
  });

  document.addEventListener("click", function (event) {
    var target = event.target;
    if (!(target instanceof Element)) return;
    var button = target.closest(".ocs-collapse-btn");
    if (!button) return;
    var section = button.closest(".ocs-section");
    var rootEl = section && section.closest("[data-ocs-processed]");
    if (rootEl) setTimeout(function () { saveFolds(rootEl); }, 0);
  }, true);

  function outlineFromParsed(parsed) {
    var nested = globalThis.ocsParser.nestSections(parsed.sections);
    return parsed.sections.map(function (section, index) {
      var nest = nested[index] || { depth: 0 };
      return {
        index: index,
        type: section.type,
        scope: section.scope,
        value: section.value,
        label: globalThis.ocsParser.sectionLabel(section),
        known: section.known,
        depth: nest.depth
      };
    });
  }

  function snapshotRoots() {
    var processed = Array.prototype.slice.call(document.querySelectorAll("[data-ocs-processed]"));
    if (processed.length) return processed;
    var id = currentSiteId();
    var adapter = (id && globalThis.ocsAdapters.adapterById(id)) || globalThis.ocsAdapters.ADAPTERS[0];
    return globalThis.ocsAdapters.findMessageRoots(document, adapter, undefined, {
      normalizeLegacy: settings.normalizeLegacy
    }).map(function (hit) { return hit.el; });
  }

  function mcpSnapshot(options) {
    var includeParse = !!(options && options.includeParse);
    var wanted = options && options.msgIndex;
    var roots = snapshotRoots();
    var messages = [];
    roots.forEach(function (el, index) {
      var msgIndex = el.dataset && el.dataset.ocsMsg != null ? Number(el.dataset.ocsMsg) : index;
      if (wanted != null && Number(wanted) !== msgIndex) return;
      var parsed = parsedFor(el);
      var row = {
        msgIndex: msgIndex,
        outline: outlineFromParsed(parsed)
      };
      if (includeParse) row.parse = parsed;
      messages.push(row);
    });
    return {
      host: location.hostname,
      path: location.pathname,
      title: document.title || "",
      messages: messages
    };
  }

  chrome.runtime.onMessage.addListener(function (message, _sender, sendResponse) {
    if (!message || message.type !== "ocs-mcp-snapshot") return;
    sendResponse(mcpSnapshot(message));
    return true;
  });
})();
