/**
 * Type-aware header highlight and per-section collapse.
 * Does not treat unknown or malformed marker lines as headers.
 * Nested scopes indent and fold with their ancestors.
 */
(function (root) {
  function nodeStartsLine(textNode) {
    var prev = textNode.previousSibling;
    if (!prev) return true;
    if (prev.nodeName === "BR") return true;
    if (prev.nodeType === 1) {
      var display = window.getComputedStyle(prev).display;
      if (display === "block" || display === "flex" || display === "list-item" || display === "table") return true;
    }
    return false;
  }

  function cssType(type, known) {
    if (!known) return "unknown";
    var safe = String(type || "").toLowerCase().replace(/[^a-z0-9-]/g, "");
    return safe || "unknown";
  }

  function highlightHeaders(scope, normalizeLegacy) {
    if (!scope) return;
    var marker = (root.ocsParser && root.ocsParser.MARKER) || "\u2AFB";
    var legacyRe = /^[\u00D7\u2A3B](?=[A-Za-z])/;
    var walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    var nodes = [];
    var node;
    while ((node = walker.nextNode())) {
      if (!node.textContent) continue;
      var hasMarker = node.textContent.indexOf(marker) !== -1;
      var hasLegacy = normalizeLegacy && /(^|\n)[\u00D7\u2A3B](?=[A-Za-z])/.test(node.textContent);
      if (!hasMarker && !hasLegacy) continue;
      if (node.parentElement && node.parentElement.closest("#ocs-outline-panel, #ocs-outline-reopen, #ocs-overlay, .ocs-section-header, .ocs-message-tools, textarea, input")) {
        continue;
      }
      nodes.push(node);
    }

    nodes.forEach(function (textNode) {
      var parent = textNode.parentElement;
      if (!parent || (parent.closest && parent.closest(".ocs-section-header"))) return;
      var text = textNode.textContent;
      if (normalizeLegacy) {
        text = text.split("\n").map(function (line) {
          if (legacyRe.test(line)) return marker + line.slice(1);
          return line;
        }).join("\n");
      }
      if (text.indexOf(marker) === -1) return;
      var parts = text.split(new RegExp("(" + marker + "[^\\n]*)", "g"));
      if (parts.length < 2) return;
      var atStart = nodeStartsLine(textNode);
      var fragment = document.createDocumentFragment();
      var did = false;
      var cursor = 0;
      parts.forEach(function (part) {
        if (!part) return;
        var lineStart = (cursor === 0 && atStart) || (cursor > 0 && text.charAt(cursor - 1) === "\n");
        cursor += part.length;
        if (part.charAt(0) !== marker || !lineStart) {
          fragment.appendChild(document.createTextNode(part));
          return;
        }
        var trimmed = part.replace(/[ \t]+$/g, "");
        var trail = part.slice(trimmed.length);
        var header = root.ocsParser && root.ocsParser.parseHeaderLine(trimmed);
        if (!header) {
          fragment.appendChild(document.createTextNode(part));
          return;
        }
        var span = document.createElement("span");
        span.className = "ocs-section-header ocs-type-" + cssType(header.type, header.known);
        span.dataset.ocsType = header.type;
        span.dataset.ocsScope = header.scope;
        span.dataset.ocsValue = header.value;
        span.dataset.ocsKnown = header.known ? "true" : "false";
        span.dataset.ocsDepth = String(root.ocsParser.scopeDepth(header.scope));
        span.title = header.known ? "OCS · " + header.type : "OCS · unknown type";
        span.textContent = trimmed;
        fragment.appendChild(span);
        if (trail) fragment.appendChild(document.createTextNode(trail));
        did = true;
      });
      if (did) parent.replaceChild(fragment, textNode);
    });
  }

  function blockFor(header, messageEl) {
    var node = header;
    while (node.parentElement && node.parentElement !== messageEl) {
      var parent = node.parentElement;
      if (parent.querySelectorAll(".ocs-section-header").length > 1) break;
      node = parent;
    }
    return node;
  }

  function paintToggle(section, button) {
    var folded = section.classList.contains("ocs-collapsed");
    button.textContent = folded ? "\u25B8" : "\u25BE";
    button.setAttribute("aria-expanded", folded ? "false" : "true");
    button.setAttribute("aria-label", folded ? "Expand section" : "Fold section");
  }

  function makeToggle(section) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "ocs-collapse-btn";
    button.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      setCollapsed(section, !section.classList.contains("ocs-collapsed"));
    });
    paintToggle(section, button);
    return button;
  }

  function makeCopy(section) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "ocs-copy-btn";
    button.textContent = "Copy";
    button.title = "Copy section with marker";
    button.setAttribute("aria-label", "Copy section");
    button.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      var parsed = sectionFromDom(section);
      var text = root.ocsExport ? root.ocsExport.sectionText(parsed) : (section.textContent || "");
      if (!root.ocsExport) return;
      root.ocsExport.copyText(text).then(function () {
        button.textContent = "Copied";
        setTimeout(function () { button.textContent = "Copy"; }, 1200);
      }).catch(function () {
        button.textContent = "Failed";
        setTimeout(function () { button.textContent = "Copy"; }, 1200);
      });
    });
    return button;
  }

  function sectionFromDom(sectionEl) {
    var header = sectionEl.querySelector(".ocs-section-header");
    var type = (header && header.dataset.ocsType) || sectionEl.dataset.ocsType || "";
    var scope = (header && header.dataset.ocsScope) || "";
    var value = (header && header.dataset.ocsValue) || "";
    var marker = (root.ocsParser && root.ocsParser.MARKER) || "\u2AFB";
    var headerText = marker + type + (scope ? "/" + scope : "") + (header && header.textContent && header.textContent.indexOf(":") !== -1 ? ":" + value : (value ? ":" + value : ""));
    if (header) {
      var raw = "";
      Array.prototype.forEach.call(header.childNodes, function (child) {
        if (child.nodeType === 3) raw += child.textContent;
      });
      if (raw) headerText = raw.replace(/[ \t]+$/g, "");
    }
    var bodyEl = null;
    for (var i = 0; i < sectionEl.children.length; i++) {
      if (sectionEl.children[i].classList.contains("ocs-section-body")) bodyEl = sectionEl.children[i];
    }
    var body = bodyEl ? bodyEl.textContent.replace(/^\n+/, "").replace(/\n+$/g, "") : "";
    return { type: type, scope: scope, value: value, header: headerText, body: body };
  }

  function sectionsOf(messageEl) {
    return Array.prototype.filter.call(messageEl.querySelectorAll(".ocs-section"), function (section) {
      return section.closest("[data-ocs-processed], [data-ocs-overlay-root]") === messageEl || messageEl.contains(section);
    }).filter(function (section) {
      return section.parentElement && (section.parentElement === messageEl || messageEl.contains(section));
    });
  }

  function applyNest(messageEl) {
    var sections = Array.prototype.filter.call(messageEl.querySelectorAll(".ocs-section"), function (section) {
      var host = section.closest("[data-ocs-processed], [data-ocs-overlay-root]");
      return !host || host === messageEl || messageEl.contains(section);
    });
    var model = sections.map(function (el) {
      var header = el.querySelector(".ocs-section-header");
      return {
        type: (header && header.dataset.ocsType) || el.dataset.ocsType || "",
        scope: (header && header.dataset.ocsScope) || ""
      };
    });
    var nest = root.ocsParser && root.ocsParser.nestSections ? root.ocsParser.nestSections(model) : [];
    sections.forEach(function (el, index) {
      var info = nest[index] || { depth: 0, parent: -1, scopeDepth: 0 };
      el.dataset.ocsDepth = String(info.depth);
      el.dataset.ocsScopeDepth = String(info.scopeDepth);
      el.dataset.ocsParent = String(info.parent);
      el.style.setProperty("--ocs-depth", String(info.depth));
      var hidden = false;
      var walk = info.parent;
      while (walk >= 0) {
        if (sections[walk] && sections[walk].classList.contains("ocs-collapsed")) {
          hidden = true;
          break;
        }
        walk = nest[walk] ? nest[walk].parent : -1;
      }
      el.classList.toggle("ocs-ancestor-collapsed", hidden);
    });
  }

  function setCollapsed(section, folded) {
    if (!section) return;
    section.classList.toggle("ocs-collapsed", !!folded);
    var button = section.querySelector(".ocs-collapse-btn");
    if (button) paintToggle(section, button);
    var rootEl = section.closest("[data-ocs-processed], [data-ocs-overlay-root]") || section.parentElement;
    if (rootEl) applyNest(rootEl);
  }

  function sectionize(messageEl, collapseByDefault, options) {
    var opts = options || {};
    var msgIndex = opts.msgIndex == null ? 0 : opts.msgIndex;
    var headers = Array.prototype.filter.call(
      messageEl.querySelectorAll(".ocs-section-header"),
      function (header) { return !header.closest(".ocs-section"); }
    );
    var blocks = headers.map(function (header) { return blockFor(header, messageEl); });
    headers.forEach(function (header, index) {
      var block = blocks[index];
      var parent = block.parentNode;
      if (!parent) return;
      var section = document.createElement("span");
      section.className = "ocs-section" + (collapseByDefault ? " ocs-collapsed" : "");
      section.dataset.ocsType = header.dataset.ocsType || "";
      section.dataset.ocsIndex = String(index);
      section.id = "ocs-" + msgIndex + "-" + index + "-" + (header.dataset.ocsType || "section");
      parent.insertBefore(section, block);
      section.appendChild(block);
      var body = document.createElement("span");
      body.className = "ocs-section-body";
      var nextBlock = blocks[index + 1] || null;
      var n = section.nextSibling;
      while (n) {
        if (n === nextBlock) break;
        if (nextBlock && n.nodeType === 1 && n.contains(nextBlock)) break;
        var next = n.nextSibling;
        body.appendChild(n);
        n = next;
      }
      if (body.childNodes.length) section.appendChild(body);
      header.insertBefore(makeToggle(section), header.firstChild);
      header.appendChild(makeCopy(section));
    });
    applyNest(messageEl);
  }

  root.ocsHighlighter = {
    highlightHeaders: highlightHeaders,
    sectionize: sectionize,
    setCollapsed: setCollapsed,
    applyNest: applyNest,
    sectionFromDom: sectionFromDom,
    sectionsOf: sectionsOf
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
