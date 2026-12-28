/**
 * Optional OCS Mode overlay. Re-renders a message from ParseResult
 * instead of relying on in-place host DOM mutation (P-8).
 */
(function (root) {
  var overlay = null;
  var lastFocus = null;
  var state = { text: "", normalizeLegacy: false, collapseByDefault: false, title: "OCS mode" };

  function cssType(type, known) {
    if (!known) return "unknown";
    var safe = String(type || "").toLowerCase().replace(/[^a-z0-9-]/g, "");
    return safe || "unknown";
  }

  function ensure() {
    if (overlay) return overlay;
    overlay = document.createElement("div");
    overlay.id = "ocs-overlay";
    overlay.className = "ocs-overlay-hidden";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "ocs-overlay-title");
    overlay.innerHTML =
      '<div class="ocs-overlay-backdrop" data-ocs-overlay-close="true"></div>' +
      '<div class="ocs-overlay-panel" tabindex="-1">' +
      '<div class="ocs-overlay-header">' +
      '<h2 id="ocs-overlay-title">OCS mode</h2>' +
      '<div class="ocs-overlay-actions">' +
      '<input type="search" class="ocs-overlay-search" data-ocs-overlay-search placeholder="Filter sections" aria-label="Filter sections">' +
      '<button type="button" class="ocs-overlay-btn" data-ocs-overlay-fold="all">Fold all</button>' +
      '<button type="button" class="ocs-overlay-btn" data-ocs-overlay-fold="none">Unfold all</button>' +
      '<button type="button" class="ocs-overlay-btn" data-ocs-overlay-copy="message">Copy</button>' +
      '<button type="button" class="ocs-overlay-btn" data-ocs-overlay-export="md">Markdown</button>' +
      '<button type="button" class="ocs-overlay-btn" data-ocs-overlay-export="txt">Text</button>' +
      '<button type="button" class="ocs-overlay-btn" data-ocs-overlay-export="kl">KickLang</button>' +
      '<button type="button" class="ocs-overlay-close" aria-label="Close OCS mode">Close</button>' +
      "</div></div>" +
      '<div class="ocs-overlay-filters" data-ocs-overlay-filters></div>' +
      '<div class="ocs-overlay-body" data-ocs-overlay-root="true"></div>' +
      "</div>";
    document.body.appendChild(overlay);

    overlay.addEventListener("click", function (event) {
      var target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest("[data-ocs-overlay-close], .ocs-overlay-close")) {
        close();
        return;
      }
      var copyBtn = target.closest("[data-ocs-overlay-copy]");
      if (copyBtn) {
        copyCurrent();
        return;
      }
      var exportBtn = target.closest("[data-ocs-overlay-export]");
      if (exportBtn) exportCurrent(exportBtn.getAttribute("data-ocs-overlay-export"));
      var foldBtn = target.closest("[data-ocs-overlay-fold]");
      if (foldBtn) foldAll(foldBtn.getAttribute("data-ocs-overlay-fold") === "all");
      var typeBtn = target.closest("[data-ocs-overlay-type]");
      if (typeBtn) toggleType(typeBtn.getAttribute("data-ocs-overlay-type"));
    });

    overlay.addEventListener("input", function (event) {
      var target = event.target;
      if (target && target.matches && target.matches("[data-ocs-overlay-search]")) applyOverlayFilter();
    });

    overlay.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== "Tab") return;
      var focusable = overlay.querySelectorAll("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])");
      if (!focusable.length) return;
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
    return overlay;
  }

  var hiddenTypes = {};

  function parsed() {
    return root.ocsParser.parseOcsMessage(state.text, { normalizeLegacy: state.normalizeLegacy });
  }

  function syncSectionPreview(section) {
    var folded = section.classList.contains("ocs-collapsed");
    var body = section.querySelector(".ocs-section-body");
    if (body) body.setAttribute("aria-hidden", folded ? "true" : "false");
  }

  function foldAll(folded) {
    if (!overlay) return;
    Array.prototype.forEach.call(overlay.querySelectorAll(".ocs-overlay-body .ocs-section"), function (section) {
      section.classList.toggle("ocs-collapsed", !!folded);
      var button = section.querySelector(".ocs-collapse-btn");
      if (button) {
        button.textContent = folded ? "\u25B8" : "\u25BE";
        button.setAttribute("aria-expanded", folded ? "false" : "true");
      }
      syncSectionPreview(section);
    });
    root.ocsHighlighter.applyNest(overlay.querySelector(".ocs-overlay-body"));
  }

  function toggleType(type) {
    hiddenTypes[type] = !hiddenTypes[type];
    applyOverlayFilter();
  }

  function applyOverlayFilter() {
    if (!overlay) return;
    var query = String((overlay.querySelector("[data-ocs-overlay-search]") || {}).value || "").toLowerCase();
    Array.prototype.forEach.call(overlay.querySelectorAll(".ocs-overlay-body .ocs-section"), function (section) {
      var type = section.dataset.ocsType || "";
      var text = (section.textContent || "").toLowerCase();
      var hide = !!hiddenTypes[type] || (query && text.indexOf(query) === -1);
      section.hidden = hide;
    });
    Array.prototype.forEach.call(overlay.querySelectorAll("[data-ocs-overlay-type]"), function (button) {
      button.setAttribute("aria-pressed", hiddenTypes[button.getAttribute("data-ocs-overlay-type")] ? "false" : "true");
    });
  }

  function renderFilters(sections) {
    var host = overlay.querySelector("[data-ocs-overlay-filters]");
    if (!host) return;
    host.innerHTML = "";
    var seen = {};
    sections.forEach(function (section) {
      if (seen[section.type]) return;
      seen[section.type] = true;
      var button = document.createElement("button");
      button.type = "button";
      button.className = "ocs-overlay-btn";
      button.dataset.ocsOverlayType = section.type;
      button.textContent = section.type;
      button.setAttribute("aria-pressed", "true");
      host.appendChild(button);
    });
  }

  function renderBody() {
    var host = overlay.querySelector(".ocs-overlay-body");
    var result = parsed();
    var nest = root.ocsParser.nestSections(result.sections);
    host.innerHTML = "";
    if (result.preamble) {
      var pre = document.createElement("p");
      pre.className = "ocs-overlay-preamble";
      pre.textContent = result.preamble;
      host.appendChild(pre);
    }
    if (!result.sections.length) {
      var empty = document.createElement("p");
      empty.className = "ocs-overlay-empty";
      empty.textContent = "No sections. A header has to start the line with \u2AFB.";
      host.appendChild(empty);
      return;
    }
    hiddenTypes = {};
    renderFilters(result.sections);
    var directives = root.ocsParser.readDisplayDirectives
      ? root.ocsParser.readDisplayDirectives(result)
      : { foldTypes: [], versionMismatch: false, version: "" };
    var foldWanted = {};
    (directives.foldTypes || []).forEach(function (type) { foldWanted[type] = true; });
    if (directives.versionMismatch) {
      var warn = document.createElement("p");
      warn.className = "ocs-overlay-spec-warn";
      warn.setAttribute("role", "status");
      warn.textContent = "Producer spec " + directives.version + " differs in MAJOR from this display.";
      host.appendChild(warn);
    }
    result.sections.forEach(function (section, index) {
      var info = nest[index] || { depth: 0 };
      var wrap = document.createElement("section");
      var folded = state.collapseByDefault || !!foldWanted[section.type];
      wrap.className = "ocs-section" + (folded ? " ocs-collapsed" : "");
      wrap.dataset.ocsType = section.type;
      wrap.dataset.ocsDepth = String(info.depth);
      wrap.dataset.ocsIndex = String(index);
      wrap.id = "ocs-overlay-" + index + "-" + section.type;
      wrap.style.setProperty("--ocs-depth", String(info.depth));

      var header = document.createElement("div");
      header.className = "ocs-section-header ocs-type-" + cssType(section.type, section.known);
      header.dataset.ocsType = section.type;
      header.dataset.ocsScope = section.scope;
      header.dataset.ocsValue = section.value;
      header.dataset.ocsKnown = section.known ? "true" : "false";

      var toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "ocs-collapse-btn";
      function paint() {
        var folded = wrap.classList.contains("ocs-collapsed");
        toggle.textContent = folded ? "\u25B8" : "\u25BE";
        toggle.setAttribute("aria-expanded", folded ? "false" : "true");
        toggle.setAttribute("aria-label", folded ? "Expand section" : "Fold section");
      }
      toggle.addEventListener("click", function () {
        wrap.classList.toggle("ocs-collapsed");
        paint();
        syncSectionPreview(wrap);
        root.ocsHighlighter.applyNest(host);
      });
      paint();

      var label = document.createElement("span");
      label.className = "ocs-overlay-header-text";
      label.textContent = section.header;

      var copy = document.createElement("button");
      copy.type = "button";
      copy.className = "ocs-copy-btn";
      copy.textContent = "Copy";
      copy.setAttribute("aria-label", "Copy section");
      copy.addEventListener("click", function () {
        root.ocsExport.copyText(root.ocsExport.sectionText(section)).then(function () {
          copy.textContent = "Copied";
          setTimeout(function () { copy.textContent = "Copy"; }, 1200);
        });
      });

      header.appendChild(toggle);
      header.appendChild(label);
      header.appendChild(copy);
      wrap.appendChild(header);

      if (section.body) {
        var body = document.createElement("div");
        body.className = "ocs-section-body";
        body.textContent = section.body;
        wrap.appendChild(body);
        syncSectionPreview(wrap);
      }
      host.appendChild(wrap);
    });
    root.ocsHighlighter.applyNest(host);
    applyOverlayFilter();
  }

  function copyCurrent() {
    root.ocsExport.copyText(root.ocsExport.toPlain(parsed()));
  }

  function exportCurrent(format) {
    var result = parsed();
    var stamp = root.ocsExport.stamp();
    if (format === "md") {
      root.ocsExport.download("ocs-message-" + stamp + ".md", root.ocsExport.toMarkdown(result), "text/markdown;charset=utf-8");
    } else if (format === "kl") {
      root.ocsExport.download("ocs-message-" + stamp + ".kl", root.ocsExport.toKickLang(result), "text/plain;charset=utf-8");
    } else {
      root.ocsExport.download("ocs-message-" + stamp + ".txt", root.ocsExport.toPlain(result), "text/plain;charset=utf-8");
    }
  }

  function open(opts) {
    state.text = (opts && opts.text) || "";
    state.normalizeLegacy = !!(opts && opts.normalizeLegacy);
    state.collapseByDefault = !!(opts && opts.collapseByDefault);
    state.title = (opts && opts.title) || "OCS mode";
    lastFocus = document.activeElement;
    var node = ensure();
    node.querySelector("#ocs-overlay-title").textContent = state.title;
    renderBody();
    node.classList.remove("ocs-overlay-hidden");
    document.documentElement.classList.add("ocs-overlay-open");
    var closeBtn = node.querySelector(".ocs-overlay-close");
    if (closeBtn) closeBtn.focus();
  }

  function close() {
    if (!overlay) return;
    overlay.classList.add("ocs-overlay-hidden");
    document.documentElement.classList.remove("ocs-overlay-open");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function isOpen() {
    return !!(overlay && !overlay.classList.contains("ocs-overlay-hidden"));
  }

  root.ocsOverlay = {
    open: open,
    close: close,
    isOpen: isOpen
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
