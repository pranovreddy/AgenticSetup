/* ============================================================
   Hash router — #/inventory, #/ai-loading, #/ai-review, …
   ============================================================ */
(function () {
  "use strict";

  var PTM = (window.PTM = window.PTM || {});

  var ROUTES = {
    inventory: true,
    "ai-loading": true,
    "ai-review": true,
    bulk: true,
    "bulk-validating": true,
    "bulk-result": true,
    history: true,
  };

  function parseHash() {
    var raw = (location.hash || "#/inventory").replace(/^#\/?/, "");
    var parts = raw.split("?");
    var path = parts[0] || "inventory";
    var query = {};
    if (parts[1]) {
      parts[1].split("&").forEach(function (pair) {
        var kv = pair.split("=");
        if (kv[0]) query[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || "");
      });
    }
    if (!ROUTES[path]) {
      path = "inventory";
      query = {};
    }
    return { path: path, query: query, full: "/" + path };
  }

  PTM.route = parseHash();

  PTM.navigate = function (path, query) {
    path = String(path || "/inventory").replace(/^\//, "");
    var q = "";
    if (query && typeof query === "object") {
      var keys = Object.keys(query).filter(function (k) {
        return query[k] != null && query[k] !== "";
      });
      if (keys.length) {
        q =
          "?" +
          keys
            .map(function (k) {
              return encodeURIComponent(k) + "=" + encodeURIComponent(query[k]);
            })
            .join("&");
      }
    }
    var next = "#/" + path + q;
    if (location.hash === next) {
      PTM.route = parseHash();
      if (typeof PTM.render === "function") PTM.render();
      return;
    }
    location.hash = next;
  };

  PTM.onRoute = function (fn) {
    window.addEventListener("hashchange", function () {
      PTM.route = parseHash();
      fn(PTM.route);
    });
  };

  PTM.syncRouteToState = function () {
    var r = PTM.route;
    if (r.path === "inventory") {
      var tab = r.query.tab;
      if (tab === "mapped" || tab === "unmapped" || tab === "pending" || tab === "rejected") {
        PTM.state.tab = tab;
      }
    }
  };
})();
