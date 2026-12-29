/**
 * Android browser defaults. Generic pages are on so Display can run
 * outside the flagship chat hosts.
 */
(function (root) {
  if (!root.OCS_DEFAULTS) return;
  root.OCS_DEFAULTS.sites = Object.assign({ generic: true }, root.OCS_DEFAULTS.sites);
  root.OCS_DEFAULTS.siteCss = Object.assign({ generic: "" }, root.OCS_DEFAULTS.siteCss);
})(typeof globalThis !== "undefined" ? globalThis : this);
