/**
 * Content script. Phase 2: site adapters, collapse, outline persistence, shortcuts.
 * Alt+J / Alt+K move, Alt+[ folds, Alt+] opens, Alt+O toggles the outline.
 */
(function () {
  var defaults = globalThis.OCS_DEFAULTS || {
    enabled: true,
    outlineOpen: true,
    collapseByDefault: false,
    normalizeLegacy: false,
    showUnknown: false,
    sites: { grok: true, chatgpt: true, claude: true, gemini: true }
  };

  var settings = {
    enabled: defaults.enabled,
    outlineOpen: defaults.outlineOpen,
    collapseByDefault: defaults.collapseByDefault,
    normalizeLegacy: defaults.normalizeLegacy,
    showUnknown: defaults.showUnknown,
    sites: Object.assign({}, defaults.sites)
  };

  var originals = new WeakMap();
  var settingsGen = 0;
  var activeIndex = -1;
  var outlinePanel = null;
  var reopenButton = null;

  function siteAllowed() {
    var id = globalThis.ocsAdapters.siteIdFromHost(location.hostname);
    if (!id) return true;
    return settings.sites[id] !== false;
  }

  function displayOn() {
    return settings.enabled && siteAllowed();
  }

  function applyRootClass() {
    document.documentElement.classList.toggle("ocs-display-off", !displayOn());
  }

  function headers() {
    return Array.prototype.filter.call(
      document.querySelectorAll(".ocs-section-header"),
      function (header) {
        if (settings.showUnknown) return true;
        return header.dataset.ocsKnown !== "false";
      }
    );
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
      '<div class="ocs-outline-list"></div>';
    document.body.appendChild(outlinePanel);
    outlinePanel.querySelector(".ocs-outline-close").addEventListener("click", function () {
      settings.outlineOpen = false;
      chrome.storage.local.set({ outlineOpen: false });
      updateOutline();
    });
    return outlinePanel;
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
    if (reopen) reopen.classList.add("ocs-reopen-hidden");
    var list = panel.querySelector(".ocs-outline-list");
    list.innerHTML = "";
    listHeaders.forEach(function (span, index) {
      var type = span.dataset.ocsType || "unknown";
      var label = globalThis.ocsParser.sectionLabel({
        type: type,
        scope: span.dataset.ocsScope || "",
        value: span.dataset.ocsValue || ""
      });
      var item = document.createElement("button");
      item.type = "button";
      item.className = "ocs-outline-item ocs-type-" + type;
      item.dataset.ocsType = type;
      item.dataset.ocsKnown = span.dataset.ocsKnown || "true";
      if (index === activeIndex) item.classList.add("ocs-outline-active");
      var typeEl = document.createElement("span");
      typeEl.className = "ocs-outline-type";
      typeEl.textContent = label;
      item.appendChild(typeEl);
      item.title = span.textContent || label;
      item.addEventListener("click", function () {
        activeIndex = index;
        span.scrollIntoView({ behavior: "smooth", block: "center" });
        span.classList.add("ocs-flash");
        setTimeout(function () { span.classList.remove("ocs-flash"); }, 1200);
        updateOutline();
      });
      list.appendChild(item);
    });
  }

  function processRoot(el) {
    var saved = originals.get(el);
    var ours = !!el.querySelector(".ocs-section, .ocs-section-header");
    if (ours && saved && saved.gen === settingsGen && el.dataset.ocsStamp === el.textContent) return;
    if (!ours) {
      originals.set(el, { html: el.innerHTML, gen: settingsGen });
    } else if (saved && saved.gen !== settingsGen) {
      el.innerHTML = saved.html;
      originals.set(el, { html: saved.html, gen: settingsGen });
    }
    globalThis.ocsHighlighter.highlightHeaders(el, settings.normalizeLegacy);
    globalThis.ocsHighlighter.sectionize(el, settings.collapseByDefault);
    el.dataset.ocsProcessed = "true";
    el.dataset.ocsStamp = el.textContent;
  }

  function processMessages() {
    applyRootClass();
    if (!displayOn()) {
      updateOutline();
      return;
    }
    var id = globalThis.ocsAdapters.siteIdFromHost(location.hostname);
    var adapter = (id && globalThis.ocsAdapters.adapterById(id)) || globalThis.ocsAdapters.ADAPTERS[0];
    var hits = globalThis.ocsAdapters.findMessageRoots(document, adapter);
    hits.forEach(function (hit) { processRoot(hit.el); });
    setTimeout(updateOutline, 40);
  }

  function readSettings(stored) {
    settings.enabled = stored.enabled !== false;
    settings.outlineOpen = stored.outlineOpen !== false;
    settings.collapseByDefault = stored.collapseByDefault === true;
    settings.normalizeLegacy = stored.normalizeLegacy === true;
    settings.showUnknown = stored.showUnknown === true;
    settings.sites = Object.assign({}, defaults.sites, stored.sites || {});
  }

  chrome.storage.local.get(null, function (stored) {
    readSettings(stored || {});
    processMessages();
  });

  chrome.storage.onChanged.addListener(function (changes, area) {
    if (area !== "local") return;
    var previousNormalize = settings.normalizeLegacy;
    var previousCollapse = settings.collapseByDefault;
    chrome.storage.local.get(null, function (stored) {
      readSettings(stored || {});
      if (previousNormalize !== settings.normalizeLegacy || previousCollapse !== settings.collapseByDefault) {
        settingsGen += 1;
      }
      document.querySelectorAll("[data-ocs-processed]").forEach(function (el) {
        if (previousNormalize !== settings.normalizeLegacy) delete el.dataset.ocsProcessed;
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
      if (el.closest("#ocs-outline-panel, #ocs-outline-reopen")) return false;
      return true;
    });
    if (!relevant) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(processMessages, 150);
  });
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });

  document.addEventListener("keydown", function (event) {
    if (!displayOn()) return;
    if (!event.altKey || event.metaKey || event.ctrlKey) return;
    var target = event.target;
    if (target && target.closest && target.closest("textarea, input, select, [contenteditable='true']")) return;
    var list = headers();
    if (event.key === "o" || event.key === "O" || event.code === "KeyO") {
      event.preventDefault();
      settings.outlineOpen = !settings.outlineOpen;
      chrome.storage.local.set({ outlineOpen: settings.outlineOpen });
      updateOutline();
      return;
    }
    if (!list.length) return;
    if (event.code === "KeyJ" || event.code === "KeyK") {
      event.preventDefault();
      var dir = event.code === "KeyJ" ? 1 : -1;
      if (activeIndex < 0 || activeIndex >= list.length) activeIndex = dir === 1 ? -1 : 0;
      activeIndex = (activeIndex + dir + list.length) % list.length;
      var span = list[activeIndex];
      span.scrollIntoView({ behavior: "smooth", block: "center" });
      span.classList.add("ocs-flash");
      setTimeout(function () { span.classList.remove("ocs-flash"); }, 1200);
      updateOutline();
      return;
    }
    if (event.key === "[" || event.key === "]" || event.code === "BracketLeft" || event.code === "BracketRight") {
      event.preventDefault();
      var current = list[activeIndex] || list[0];
      var section = current && current.closest(".ocs-section");
      if (!section) return;
      var fold = event.key === "[" || event.code === "BracketLeft";
      section.classList.toggle("ocs-collapsed", fold);
      var button = section.querySelector(".ocs-collapse-btn");
      if (button) {
        button.textContent = fold ? "\u25B8" : "\u25BE";
        button.setAttribute("aria-expanded", fold ? "false" : "true");
        button.setAttribute("aria-label", fold ? "Expand section" : "Fold section");
      }
    }
  });
})();
