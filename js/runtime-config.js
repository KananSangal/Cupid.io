/* ============ CUPID — runtime environment config ============ */
(function () {
  "use strict";

  var injected = window.__CUPID_CONFIG__ || {};
  var defaults = {
    environment: "development",
    siteUrl: window.location.origin,
    apiBaseUrl: "",
    analyticsId: "",
    debug: false,
    version: "dev",
    commit: "unknown",
    builtAt: ""
  };

  var config = Object.assign({}, defaults, injected);
  if (!config.siteUrl) config.siteUrl = window.location.origin;
  Object.freeze(config);

  window.Cupid = window.Cupid || {};
  window.Cupid.config = config;
  window.Cupid.apiUrl = function (path) {
    if (!config.apiBaseUrl) return path;
    return config.apiBaseUrl.replace(/\/$/, "") + "/" + String(path || "").replace(/^\//, "");
  };

  document.documentElement.dataset.environment = config.environment;

  if (config.debug) {
    console.info(
      "[Cupid] environment=" + config.environment +
      " version=" + config.version +
      " commit=" + String(config.commit).slice(0, 7)
    );
  }
})();
