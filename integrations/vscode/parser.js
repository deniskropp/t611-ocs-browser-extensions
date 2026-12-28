/**
 * OCS Space-format parser.
 * Canon 2.4.0-draft · t333 SPEC §2 notation · t492 playbook vocabulary.
 * Keep behavior aligned with the workbench parser.
 *
 * Multi-level scopes (Phase 3 / P-3): `⫻type/scope/sub:value`.
 * `scope` is the `/`-joined path. Sections stay flat (G-16); depth is derived.
 */
(function (root) {
  var CANON_VERSION = "2.4.0-draft";
  var SPEC_VERSION = "1.1.0-draft";
  var MARKER = "\u2AFB";
  var KNOWN_TYPES = new Set([
    "data", "cmd", "logic", "flow", "plan", "display",
    "context", "protocol", "query", "end", "kicklang",
    "team", "layer", "rule", "spec", "tas"
  ]);
  var LEGACY_HEADER_RE = /^[\u00D7\u2A3B](?=[A-Za-z])/;
  var HEADER_RE = /^\u2AFB([A-Za-z][\w-]*)(?:\/([A-Za-z][\w.-]*(?:\/[A-Za-z][\w.-]*)*))?(?::\s*(.*))?$/;
  var ESCAPED_MARKER_RE = /^\\u2afb/i;
  var FENCE_OPEN_RE = /^( {0,3})(`{3,}|~{3,})(.*)$/;

  function isKnownType(type) {
    var t = String(type || "").toLowerCase();
    return KNOWN_TYPES.has(t) || /^x-t\d+$/.test(t);
  }

  function parseHeaderLine(line) {
    var match = String(line).match(HEADER_RE);
    if (!match) return null;
    var type = match[1].toLowerCase();
    return {
      type: type,
      scope: match[2] || "",
      value: (match[3] || "").trim(),
      header: line,
      known: isKnownType(type)
    };
  }

  function sectionLabel(section) {
    var label = section.type;
    if (section.scope) label += "/" + section.scope;
    if (section.value) label += ":" + section.value;
    return label;
  }

  function scopeDepth(scope) {
    if (!scope) return 0;
    return String(scope).split("/").length;
  }

  function isScopeAncestor(parent, child) {
    if (!parent || !child) return false;
    if (parent.type !== child.type) return false;
    if (!child.scope) return false;
    if (!parent.scope) return true;
    return child.scope.indexOf(parent.scope + "/") === 0;
  }

  function parentIndex(sections, index) {
    var child = sections[index];
    if (!child) return -1;
    for (var j = index - 1; j >= 0; j--) {
      if (isScopeAncestor(sections[j], child)) return j;
    }
    return -1;
  }

  function nestSections(sections) {
    var list = sections || [];
    return list.map(function (section, index) {
      var parent = parentIndex(list, index);
      var depth = 0;
      var walk = parent;
      while (walk >= 0) {
        depth += 1;
        walk = parentIndex(list, walk);
      }
      return {
        index: index,
        parent: parent,
        depth: depth,
        scopeDepth: scopeDepth(section.scope)
      };
    });
  }

  function descendantIndexes(sections, index) {
    var out = [];
    var nest = nestSections(sections);
    for (var i = index + 1; i < nest.length; i++) {
      var walk = nest[i].parent;
      while (walk >= 0) {
        if (walk === index) {
          out.push(i);
          break;
        }
        walk = nest[walk].parent;
      }
    }
    return out;
  }

  function fenceOpen(line) {
    var match = String(line).match(FENCE_OPEN_RE);
    if (!match) return null;
    var ticks = match[2];
    var info = match[3] || "";
    if (ticks.charAt(0) === "`" && info.indexOf("`") !== -1) return null;
    return { ch: ticks.charAt(0), len: ticks.length };
  }

  function fenceClose(line, fence) {
    if (!fence) return false;
    var match = String(line).match(/^( {0,3})(`{3,}|~{3,})[ \t]*$/);
    if (!match) return false;
    return match[2].charAt(0) === fence.ch && match[2].length >= fence.len;
  }

  function normalisedLines(text) {
    var source = text == null ? "" : String(text);
    if (source.charCodeAt(0) === 0xfeff) source = source.slice(1);
    return source.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n").map(function (line) {
      return line.replace(/[ \t]+$/g, "");
    });
  }

  function fencedLineFlags(text) {
    var lines = normalisedLines(text);
    var flags = [];
    var fence = null;
    for (var i = 0; i < lines.length; i++) {
      if (fence) {
        flags.push(true);
        if (fenceClose(lines[i], fence)) fence = null;
        continue;
      }
      var opened = fenceOpen(lines[i]);
      if (opened) {
        fence = opened;
        flags.push(true);
        continue;
      }
      flags.push(false);
    }
    return flags;
  }

  function parseOcsMessage(text, opts) {
    var normalize = !!(opts && opts.normalizeLegacy);
    var lines = normalisedLines(text);
    var sections = [];
    var preambleLines = [];
    var current = null;
    var legacyIgnored = 0;
    var legacyNormalized = 0;
    var malformed = 0;
    var escapedMarker = 0;
    var fence = null;

    function finish(section) {
      return {
        type: section.type,
        scope: section.scope,
        value: section.value,
        header: section.header,
        body: section.bodyLines.join("\n").replace(/\n+$/g, ""),
        lineStart: section.lineStart,
        lineEnd: section.lineEnd,
        known: section.known
      };
    }

    function flush(lineEnd) {
      if (!current) return;
      current.lineEnd = Math.max(lineEnd, current.lineStart);
      sections.push(finish(current));
      current = null;
    }

    for (var i = 0; i < lines.length; i++) {
      var stored = lines[i];
      if (ESCAPED_MARKER_RE.test(stored)) escapedMarker += 1;

      if (fence) {
        if (fenceClose(stored, fence)) fence = null;
        if (current) current.bodyLines.push(stored);
        else preambleLines.push(stored);
        continue;
      }
      var opened = fenceOpen(stored);
      if (opened) {
        fence = opened;
        if (current) current.bodyLines.push(stored);
        else preambleLines.push(stored);
        continue;
      }

      var candidate = stored;
      if (LEGACY_HEADER_RE.test(candidate)) {
        if (normalize) {
          candidate = MARKER + candidate.slice(1);
          legacyNormalized += 1;
        } else {
          legacyIgnored += 1;
          if (current) current.bodyLines.push(stored);
          else preambleLines.push(stored);
          continue;
        }
      }

      if (candidate.startsWith(MARKER)) {
        var header = parseHeaderLine(candidate);
        if (!header) {
          malformed += 1;
          if (current) current.bodyLines.push(stored);
          else preambleLines.push(stored);
          continue;
        }
        flush(i);
        current = {
          type: header.type,
          scope: header.scope,
          value: header.value,
          header: header.header,
          known: header.known,
          bodyLines: [],
          lineStart: i + 1,
          lineEnd: i + 1
        };
        continue;
      }

      if (current) current.bodyLines.push(stored);
      else preambleLines.push(stored);
    }

    flush(lines.length);

    return {
      preamble: preambleLines.join("\n").replace(/\n+$/g, ""),
      sections: sections,
      legacyIgnored: legacyIgnored,
      legacyNormalized: legacyNormalized,
      malformed: malformed,
      escapedMarker: escapedMarker,
      canon: CANON_VERSION
    };
  }

  function specMajor(version) {
    var match = String(version || "").match(/^(\d+)/);
    return match ? Number(match[1]) : null;
  }

  function readDisplayDirectives(parsed) {
    var foldTypes = [];
    var seen = {};
    var version = "";
    var sections = (parsed && parsed.sections) || [];
    for (var i = 0; i < sections.length; i++) {
      var section = sections[i];
      if (!section || section.type !== "x-t611") continue;
      if (section.scope === "fold") {
        String(section.value || "").split(",").forEach(function (part) {
          var type = String(part || "").trim().toLowerCase();
          if (!type || seen[type]) return;
          seen[type] = true;
          foldTypes.push(type);
        });
      }
      if (section.scope === "version" && !version) {
        version = String(section.value || "").trim();
      }
    }
    var producerMajor = specMajor(version);
    var localMajor = specMajor(SPEC_VERSION);
    return {
      foldTypes: foldTypes,
      version: version,
      versionMismatch: producerMajor != null && localMajor != null && producerMajor !== localMajor
    };
  }

  root.ocsParser = {
    CANON_VERSION: CANON_VERSION,
    SPEC_VERSION: SPEC_VERSION,
    MARKER: MARKER,
    KNOWN_TYPES: KNOWN_TYPES,
    isKnownType: isKnownType,
    parseHeaderLine: parseHeaderLine,
    parseOcsMessage: parseOcsMessage,
    fencedLineFlags: fencedLineFlags,
    sectionLabel: sectionLabel,
    scopeDepth: scopeDepth,
    isScopeAncestor: isScopeAncestor,
    parentIndex: parentIndex,
    nestSections: nestSections,
    descendantIndexes: descendantIndexes,
    readDisplayDirectives: readDisplayDirectives
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
