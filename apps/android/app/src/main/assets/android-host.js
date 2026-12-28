/**
 * Android host helpers: native downloads and toolbar commands.
 */
(function (root) {
  if (root.__ocsAndroidHost) return;
  root.__ocsAndroidHost = true;

  if (root.ocsExport && typeof root.ocsExport.download === "function") {
    var original = root.ocsExport.download;
    root.ocsExport.download = function (filename, text, mime) {
      if (root.OcsAndroid && typeof root.OcsAndroid.saveDownload === "function") {
        root.OcsAndroid.saveDownload(
          String(filename || "ocs-export.txt"),
          String(text == null ? "" : text),
          String(mime || "text/plain;charset=utf-8")
        );
        return;
      }
      return original(filename, text, mime);
    };
  }

  root.__ocsAndroidCommand = function (command) {
    if (command === "toggle-outline") {
      var panel = document.getElementById("ocs-outline-panel");
      var reopen = document.getElementById("ocs-outline-reopen");
      if (panel && !panel.classList.contains("ocs-outline-hidden")) {
        var close = panel.querySelector(".ocs-outline-close");
        if (close) close.click();
        return true;
      }
      if (reopen) {
        reopen.click();
        return true;
      }
      return false;
    }
    if (command === "overlay-open") {
      return !!(root.ocsOverlay && root.ocsOverlay.isOpen && root.ocsOverlay.isOpen());
    }
    if (command === "close-overlay") {
      if (root.ocsOverlay && root.ocsOverlay.close) root.ocsOverlay.close();
      return true;
    }
    return false;
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
