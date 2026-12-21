/**
 * Structured copy and export. Always emits U+2AFB, never a legacy sigil (P-4).
 */
(function (root) {
  function sectionText(section) {
    if (!section) return "";
    return section.body ? section.header + "\n" + section.body : section.header;
  }

  function reconstruct(parsed) {
    var parts = [];
    if (parsed && parsed.preamble) parts.push(parsed.preamble);
    var sections = (parsed && parsed.sections) || [];
    for (var i = 0; i < sections.length; i++) parts.push(sectionText(sections[i]));
    return parts.join("\n");
  }

  function toPlain(parsed) {
    return reconstruct(parsed);
  }

  function toKickLang(parsed) {
    var blocks = ["kicklang 1"];
    if (parsed && parsed.preamble) {
      blocks.push("\u2AFBcontext/preamble");
      blocks.push(parsed.preamble);
    }
    var sections = (parsed && parsed.sections) || [];
    for (var i = 0; i < sections.length; i++) blocks.push(sectionText(sections[i]));
    return blocks.join("\n");
  }

  function toMarkdown(parsed) {
    var blocks = [];
    if (parsed && parsed.preamble) blocks.push(parsed.preamble);
    var sections = (parsed && parsed.sections) || [];
    for (var i = 0; i < sections.length; i++) {
      var section = sections[i];
      var depth = 2;
      if (root.ocsParser && root.ocsParser.scopeDepth) {
        depth = Math.min(6, 2 + root.ocsParser.scopeDepth(section.scope));
      }
      var heading = "";
      for (var h = 0; h < depth; h++) heading += "#";
      blocks.push(heading + " " + section.header);
      if (section.body) blocks.push(section.body);
    }
    return blocks.join("\n\n");
  }

  function copyText(text) {
    var value = String(text == null ? "" : text);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(value);
    }
    return new Promise(function (resolve, reject) {
      try {
        var area = document.createElement("textarea");
        area.value = value;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.left = "-9999px";
        document.body.appendChild(area);
        area.select();
        var ok = document.execCommand("copy");
        document.body.removeChild(area);
        if (ok) resolve();
        else reject(new Error("copy failed"));
      } catch (err) {
        reject(err);
      }
    });
  }

  function download(filename, text, mime) {
    var blob = new Blob([String(text == null ? "" : text)], { type: mime || "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.rel = "noopener";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function stamp() {
    var now = new Date();
    function pad(n) { return n < 10 ? "0" + n : String(n); }
    return now.getFullYear() + pad(now.getMonth() + 1) + pad(now.getDate()) + "-" + pad(now.getHours()) + pad(now.getMinutes());
  }

  root.ocsExport = {
    sectionText: sectionText,
    reconstruct: reconstruct,
    toPlain: toPlain,
    toMarkdown: toMarkdown,
    toKickLang: toKickLang,
    copyText: copyText,
    download: download,
    stamp: stamp
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
