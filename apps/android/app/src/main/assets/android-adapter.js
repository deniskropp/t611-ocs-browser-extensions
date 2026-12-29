/**
 * Unmatched hosts use a generic adapter so OCS Display can read any page.
 * Known chat hosts keep the shipped adapter table.
 */
(function (root) {
  var adapters = root.ocsAdapters;
  if (!adapters || adapters.__ocsAndroidGeneric) return;

  var GENERIC = {
    id: "generic",
    label: "Any page",
    hosts: [],
    selectors: [
      '[data-testid="assistant-message"]',
      '[data-message-author-role="assistant"]',
      '[data-message-author-role="model"]',
      "message-content",
      '[role="article"]',
      "article",
      "[data-ocs-root]",
      "main",
      '[role="main"]',
      ".markdown",
      ".prose",
      "body"
    ]
  };

  adapters.ADAPTERS.push(GENERIC);
  var originalSiteId = adapters.siteIdFromHost;
  var originalById = adapters.adapterById;

  adapters.siteIdFromHost = function (hostname) {
    return originalSiteId(hostname) || "generic";
  };

  adapters.adapterById = function (id) {
    if (id === "generic") return GENERIC;
    return originalById(id);
  };

  adapters.__ocsAndroidGeneric = true;
})(typeof globalThis !== "undefined" ? globalThis : this);
