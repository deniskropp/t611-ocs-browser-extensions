/**
 * Type-aware header highlight and per-section collapse.
 * Does not treat unknown or malformed marker lines as headers.
 * Nested scopes indent and fold with their ancestors.
 */
(function (root) {
  var BLOCK_TAGS = {
    ADDRESS: 1, ARTICLE: 1, ASIDE: 1, BLOCKQUOTE: 1, DD: 1, DETAILS: 1, DIALOG: 1,
    DIV: 1, DL: 1, DT: 1, FIELDSET: 1, FIGCAPTION: 1, FIGURE: 1, FOOTER: 1, FORM: 1,
    H1: 1, H2: 1, H3: 1, H4: 1, H5: 1, H6: 1, HEADER: 1, HGROUP: 1, HR: 1, LI: 1,
    MAIN: 1, NAV: 1, OL: 1, P: 1, PRE: 1, SECTION: 1, TABLE: 1, UL: 1
  };
  var LINE_DISPLAY = {
    block: 1, flex: 1, "list-item": 1, table: 1, grid: 1, "flow-root": 1
  };

  function closestEditable(el) {
    if (root.ocsAdapters && root.ocsAdapters.closestEditable) return root.ocsAdapters.closestEditable(el);
    var node = el;
    while (node && node.nodeType === 1) {
      if (node.hasAttribute && node.hasAttribute("contenteditable") && node.getAttribute("contenteditable") !== "false") {
        return node;
      }
      node = node.parentElement;
    }
    return null;
  }

  function skipTextNode(node, scope) {
    var parent = node.parentElement;
    if (!parent) return true;
    if (parent.closest("#ocs-outline-panel, #ocs-outline-reopen, #ocs-overlay, .ocs-section-header, .ocs-message-tools, .ocs-copy-btn, .ocs-collapse-btn")) {
      return true;
    }
    if (parent.closest("textarea, input, select, form, pre, code")) return true;
    var editable = closestEditable(parent);
    if (editable && editable !== scope) return true;
    return false;
  }

  function nodeStartsLine(textNode) {
    var prev = textNode.previousSibling;
    if (!prev) return true;
    if (prev.nodeName === "BR") return true;
    if (prev.nodeType === 1) {
      if (BLOCK_TAGS[prev.nodeName]) return true;
      if (prev.nodeName.indexOf("-") !== -1) {
        var display = window.getComputedStyle(prev).display;
        if (LINE_DISPLAY[display]) return true;
      }
    }
    return false;
  }

  function cssType(type, known) {
    if (!known) return "unknown";
    var safe = String(type || "").toLowerCase().replace(/[^a-z0-9-]/g, "");
    return safe || "unknown";
  }

  function unwrapNode(node) {
    var parent = node.parentNode;
    if (!parent) return;
    while (node.firstChild) parent.insertBefore(node.firstChild, node);
    parent.removeChild(node);
  }

  function unwrapRoot(scope) {
    if (!scope) return;
    Array.prototype.forEach.call(scope.querySelectorAll(".ocs-message-tools"), function (tools) {
      tools.remove();
    });
    var sections = scope.querySelectorAll(".ocs-section");
    for (var i = sections.length - 1; i >= 0; i--) unwrapNode(sections[i]);
    Array.prototype.forEach.call(scope.querySelectorAll(".ocs-section-body"), unwrapNode);
    Array.prototype.forEach.call(scope.querySelectorAll(".ocs-section-header"), function (header) {
      Array.prototype.forEach.call(header.querySelectorAll(".ocs-collapse-btn, .ocs-copy-btn"), function (button) {
        button.remove();
      });
      var parent = header.parentNode;
      if (!parent) return;
      parent.replaceChild(document.createTextNode(header.textContent || ""), header);
    });
  }

  function lineBoundary(node) {
    if (!node) return true;
    if (node.nodeName === "BR") return true;
    if (node.nodeType === 1 && BLOCK_TAGS[node.nodeName]) return true;
    return false;
  }

  function collectLogicalLine(startNode) {
    var text = "";
    var pieces = [];
    var node = startNode;
    while (node) {
      if (node.nodeType === 3) {
        var value = node.textContent || "";
        var nl = value.indexOf("\n");
        if (nl !== -1) {
          pieces.push({ node: node, start: 0, end: nl });
          text += value.slice(0, nl);
          break;
        }
        pieces.push({ node: node, start: 0, end: value.length });
        text += value;
      } else if (lineBoundary(node) && node !== startNode) {
        break;
      } else if (node.nodeType === 1) {
        var inner = node.textContent || "";
        var innerNl = inner.indexOf("\n");
        pieces.push({ node: node, start: 0, end: inner.length, whole: true });
        text += innerNl === -1 ? inner : inner.slice(0, innerNl);
        if (innerNl !== -1) break;
      }
      var next = node.nextSibling;
      if (!next) {
        var parent = node.parentNode;
        while (parent && parent !== startNode.parentNode && !next) {
          if (parent.nodeType === 1 && BLOCK_TAGS[parent.nodeName]) break;
          next = parent.nextSibling;
          parent = parent.parentNode;
        }
      }
      if (next && lineBoundary(next)) break;
      node = next;
    }
    return { text: text, pieces: pieces };
  }

  function wrapLogicalHeader(startNode, headerText, header) {
    var span = document.createElement("span");
    span.className = "ocs-section-header ocs-type-" + cssType(header.type, header.known);
    span.dataset.ocsType = header.type;
    span.dataset.ocsScope = header.scope;
    span.dataset.ocsValue = header.value;
    span.dataset.ocsKnown = header.known ? "true" : "false";
    span.dataset.ocsDepth = String(root.ocsParser.scopeDepth(header.scope));
    span.title = header.known ? "OCS · " + header.type : "OCS · unknown type";
    span.textContent = headerText;
    var parent = startNode.parentNode;
    if (!parent) return false;
    var range = document.createRange();
    range.setStart(startNode, 0);
    var remaining = headerText.length;
    var node = startNode;
    var endNode = startNode;
    var endOffset = 0;
    while (node && remaining > 0) {
      if (node.nodeType === 3) {
        var take = Math.min(remaining, (node.textContent || "").length);
        remaining -= take;
        endNode = node;
        endOffset = take;
        if (remaining === 0) break;
      } else if (node.nodeType === 1) {
        var len = (node.textContent || "").length;
        if (len >= remaining) {
          remaining = 0;
          endNode = node;
          endOffset = node.childNodes.length;
          break;
        }
        remaining -= len;
        endNode = node;
        endOffset = node.childNodes.length;
      }
      node = node.nextSibling;
    }
    try {
      range.setEnd(endNode, endOffset);
      range.deleteContents();
      range.insertNode(span);
      return true;
    } catch (err) {
      if (startNode.nodeType === 3 && (startNode.textContent || "").indexOf(headerText) === 0) {
        var rest = startNode.textContent.slice(headerText.length);
        parent.insertBefore(span, startNode);
        startNode.textContent = rest;
        if (!rest) parent.removeChild(startNode);
        return true;
      }
      return false;
    }
  }

  function highlightSplitHeaders(scope, normalizeLegacy) {
    var marker = (root.ocsParser && root.ocsParser.MARKER) || "\u2AFB";
    var legacyRe = /^[\u00D7\u2A3B](?=[A-Za-z])/;
    var walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    var starts = [];
    var node;
    while ((node = walker.nextNode())) {
      if (!node.textContent || skipTextNode(node, scope) || !nodeStartsLine(node)) continue;
      starts.push(node);
    }
    starts.forEach(function (textNode) {
      if (!textNode.parentNode) return;
      if ((textNode.textContent || "").indexOf("\n") !== -1) return;
      var logical = collectLogicalLine(textNode).text;
      if (normalizeLegacy && legacyRe.test(logical)) logical = marker + logical.slice(1);
      var trimmed = logical.replace(/[ \t]+$/g, "");
      if (trimmed.charAt(0) !== marker) return;
      if ((textNode.textContent || "").replace(/[ \t]+$/g, "") === trimmed) return;
      var header = root.ocsParser && root.ocsParser.parseHeaderLine(trimmed);
      if (!header) return;
      wrapLogicalHeader(textNode, trimmed, header);
    });
  }

  function highlightHeaders(scope, normalizeLegacy) {
    if (!scope) return;
    highlightSplitHeaders(scope, normalizeLegacy);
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
      if (skipTextNode(node, scope)) continue;
      nodes.push(node);
    }

    var starts = nodes.map(nodeStartsLine);

    nodes.forEach(function (textNode, index) {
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
      var atStart = starts[index];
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

  function applyDirectiveFolds(messageEl, foldTypes) {
    var wanted = {};
    (foldTypes || []).forEach(function (type) {
      wanted[String(type || "").toLowerCase()] = true;
    });
    if (!Object.keys(wanted).length) return;
    sectionsOf(messageEl).forEach(function (section) {
      var type = String(section.dataset.ocsType || "").toLowerCase();
      if (wanted[type]) setCollapsed(section, true);
    });
  }

  root.ocsHighlighter = {
    highlightHeaders: highlightHeaders,
    sectionize: sectionize,
    setCollapsed: setCollapsed,
    applyNest: applyNest,
    applyDirectiveFolds: applyDirectiveFolds,
    sectionFromDom: sectionFromDom,
    sectionsOf: sectionsOf,
    unwrapRoot: unwrapRoot,
    cssType: cssType
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
