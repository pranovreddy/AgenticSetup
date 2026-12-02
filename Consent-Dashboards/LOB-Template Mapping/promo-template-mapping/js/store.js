/* PTM store — state, helpers, mutations */
(function () {
  "use strict";
  var D = window.PTM_DATA, TH = D.CONFIDENCE_THRESHOLD;
  var LOB_BY_ID = {}, KNOWN = {};
  D.LOBS.forEach(function (l) { LOB_BY_ID[l.id] = l; KNOWN[l.id] = true; });

  var PTM = (window.PTM = window.PTM || {});
  PTM.state = {
    templates: D.TEMPLATES.map(function (t) { return Object.assign({}, t); }),
    selectedKey: D.LOBS[0].id,
    tab: "mapped",
    query: "",
    confidence: "all",
    selection: [],
    filters: { lobs: [], headers: [], tsps: [], lastUsedDays: null, registeredDlt: null },
    page: 1,
    pageSize: 10,
    matcherLobKey: D.LOBS[0].id,
    bulkResult: null,
    aiDirty: false,
  };

  PTM.fmt = function (n) { return Number(n || 0).toLocaleString("en-IN"); };
  PTM.pct = function (n) { return Math.round((n || 0) * 100) + "%"; };
  PTM.fmtLastUsed = function (iso) {
    if (!iso) return "—";
    var p = iso.split("-").map(Number);
    return new Date(p[0], p[1] - 1, p[2]).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  };
  PTM.fmtDate = function (iso) {
    var d = new Date(iso);
    return String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0") + "/" + d.getFullYear();
  };
  PTM.escapeHtml = function (s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  };
  PTM.lobName = function (id) { return id && LOB_BY_ID[id] ? LOB_BY_ID[id].name : "Unmapped"; };
  PTM.lobById = function (id) { return LOB_BY_ID[id] || null; };
  PTM.lobs = function () { return D.LOBS; };
  PTM.isMapped = function (t) { return Boolean(t.assignedLobId && KNOWN[t.assignedLobId]); };
  PTM.isHigh = function (t) {
    return t.confidence >= TH && !t.conflictLobName && PTM.isMapped(t) && !t.approved && t.regulatorStatus !== "pending";
  };
  PTM.needsReview = function (t) {
    return PTM.isMapped(t) && !t.approved && t.regulatorStatus !== "pending" && (t.confidence < TH || Boolean(t.conflictLobName));
  };
  PTM.tabOf = function (t) {
    if (t.regulatorStatus === "pending") return "pending";
    if (t.regulatorStatus === "rejected") return "rejected";
    if (!PTM.isMapped(t)) return "unmapped";
    if (t.approved || t.confidence >= TH) return "mapped";
    return "unmapped";
  };
  PTM.metrics = function () {
    var c = { mapped: 0, unmapped: 0, pending: 0, rejected: 0, total: 0 };
    PTM.state.templates.forEach(function (t) { c[PTM.tabOf(t)]++; c.total++; });
    return c;
  };
  PTM.lobCounts = function (tab) {
    var map = {};
    D.LOBS.forEach(function (l) { map[l.id] = 0; });
    PTM.state.templates.forEach(function (t) {
      if (tab && PTM.tabOf(t) !== tab) return;
      if (t.assignedLobId && map[t.assignedLobId] != null) map[t.assignedLobId]++;
    });
    return map;
  };
  PTM.aiProgress = function () {
    var unmapped = 0, sent = 0;
    PTM.state.templates.forEach(function (t) {
      if (t.approved || t.regulatorStatus === "pending") sent++;
      else if (!t.assignedLobId || (PTM.isMapped(t) && !t.approved)) unmapped++;
    });
    return { unmapped: unmapped, sent: sent, total: unmapped + sent };
  };

  function withinDays(iso, days) {
    if (days == null) return true;
    var p = iso.split("-").map(Number), used = new Date(p[0], p[1] - 1, p[2]), cutoff = new Date();
    cutoff.setHours(0, 0, 0, 0); cutoff.setDate(cutoff.getDate() - days); used.setHours(0, 0, 0, 0);
    return used >= cutoff;
  }
  PTM.matchesQuery = function (t, q) {
    if (!q) return true;
    q = q.toLowerCase();
    return (t.id + t.title + t.sample + t.header + t.tsp).toLowerCase().indexOf(q) >= 0;
  };
  PTM.matchesFilters = function (t) {
    var f = PTM.state.filters;
    if (f.lobs.length && f.lobs.indexOf(t.assignedLobId) < 0) return false;
    if (f.headers.length && f.headers.indexOf(t.header) < 0) return false;
    if (f.tsps.length && f.tsps.indexOf(t.tsp) < 0) return false;
    if (f.lastUsedDays != null && !withinDays(t.lastUsed, f.lastUsedDays)) return false;
    return true;
  };
  PTM.filteredForInventory = function () {
    var tab = PTM.state.tab, q = PTM.state.query.trim().toLowerCase();
    return PTM.state.templates.filter(function (t) {
      if (PTM.tabOf(t) !== tab || !PTM.matchesQuery(t, q) || !PTM.matchesFilters(t)) return false;
      if (tab !== "unmapped" && PTM.state.selectedKey && t.assignedLobId !== PTM.state.selectedKey) return false;
      return true;
    });
  };
  PTM.paginate = function (rows, page, pageSize) {
    pageSize = pageSize || PTM.state.pageSize;
    var totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
    var safe = Math.min(Math.max(1, page || 1), totalPages);
    return { page: safe, totalPages: totalPages, slice: rows.slice((safe - 1) * pageSize, safe * pageSize), total: rows.length };
  };

  function inMatcherBucket(t, key) {
    if (key === "__no_mapping__") return !t.assignedLobId && !t.approved && t.regulatorStatus !== "pending";
    return t.assignedLobId === key && !t.approved && t.regulatorStatus !== "pending" && t.regulatorStatus !== "rejected";
  }
  PTM.isNoMappingRow = function (t) { return inMatcherBucket(t, "__no_mapping__"); };
  PTM.isOpenSuggestion = function (t) {
    return PTM.isMapped(t) && !t.approved && t.regulatorStatus !== "pending" && t.regulatorStatus !== "rejected";
  };
  PTM.matcherRows = function () {
    var key = PTM.state.matcherLobKey, q = PTM.state.query.trim().toLowerCase(), conf = PTM.state.confidence;
    return PTM.state.templates.filter(function (t) {
      if (!inMatcherBucket(t, key) || !PTM.matchesQuery(t, q) || !PTM.matchesFilters(t)) return false;
      if (conf === "high") return key !== "__no_mapping__" && t.confidence >= TH && !t.conflictLobName;
      if (conf === "needs") return key !== "__no_mapping__" && (t.confidence < TH || Boolean(t.conflictLobName));
      return true;
    });
  };
  PTM.matcherCounts = function () {
    var all = 0, high = 0, needs = 0, key = PTM.state.matcherLobKey;
    PTM.state.templates.forEach(function (t) {
      if (!inMatcherBucket(t, key)) return;
      all++;
      if (key === "__no_mapping__") return;
      if (t.confidence >= TH && !t.conflictLobName) high++; else needs++;
    });
    return { all: all, high: high, needs: needs };
  };
  PTM.matcherLobCounts = function () {
    var map = { __no_mapping__: 0 };
    D.LOBS.forEach(function (l) { map[l.id] = 0; });
    PTM.state.templates.forEach(function (t) {
      if (PTM.isNoMappingRow(t)) map.__no_mapping__++;
      else if (t.assignedLobId && map[t.assignedLobId] != null && !t.approved && t.regulatorStatus !== "pending" && t.regulatorStatus !== "rejected") map[t.assignedLobId]++;
    });
    return map;
  };

  PTM.toggleSelect = function (id) {
    var i = PTM.state.selection.indexOf(id);
    if (i >= 0) PTM.state.selection.splice(i, 1); else PTM.state.selection.push(id);
  };
  PTM.clearSelection = function () { PTM.state.selection = []; };
  PTM.isSelected = function (id) { return PTM.state.selection.indexOf(id) >= 0; };

  function mapIds(ids, fn) {
    var set = {};
    ids.forEach(function (id) { set[id] = true; });
    PTM.state.templates = PTM.state.templates.map(function (t) { return set[t.id] ? fn(t) : t; });
  }
  PTM.remap = function (ids, lobId) {
    mapIds(ids, function (t) {
      return Object.assign({}, t, { assignedLobId: lobId, approved: true, conflictLobName: undefined, confidence: t.confidence || 0.9 });
    });
  };
  PTM.unmap = function (ids) {
    mapIds(ids, function (t) {
      return Object.assign({}, t, { assignedLobId: null, approved: false, confidence: 0, conflictLobName: undefined });
    });
  };
  PTM.approve = function (ids) {
    mapIds(ids, function (t) {
      return Object.assign({}, t, { approved: true, regulatorStatus: t.regulatorStatus === "none" ? "pending" : t.regulatorStatus });
    });
  };
  PTM.assignDraft = function (ids, lobId) {
    mapIds(ids, function (t) {
      return Object.assign({}, t, { assignedLobId: lobId, approved: false, conflictLobName: undefined, confidence: Math.max(t.confidence || 0, 0.85), regulatorStatus: "none" });
    });
    PTM.state.aiDirty = true;
  };
  PTM.moveToNoMapping = function (ids) {
    mapIds(ids, function (t) {
      return Object.assign({}, t, { assignedLobId: null, approved: false, confidence: 0, conflictLobName: undefined, regulatorStatus: "none" });
    });
    PTM.state.aiDirty = true;
  };
  function inferLob(t) {
    if (t.header === "HDFCHL") return { lobId: "LOB-HL-002", confidence: 0.86 };
    if (t.header === "HDFCCC") return { lobId: "LOB-CC-003", confidence: 0.88 };
    var text = (t.title + " " + t.sample).toLowerCase();
    if (/(credit card|cashback|millennia|infinia)/.test(text)) return { lobId: "LOB-CC-003", confidence: 0.74 };
    if (/(home loan|property|plot|mortgage)/.test(text)) return { lobId: "LOB-HL-002", confidence: 0.76 };
    if (/(personal loan|top-up|emi|loan|pre-approved)/.test(text)) return { lobId: "LOB-PL-001", confidence: 0.82 };
    if (t.header === "HDFCBK") return { lobId: "LOB-PL-001", confidence: 0.52 };
    return null;
  }
  PTM.runAgentMapping = function () {
    var n = 0;
    PTM.state.templates = PTM.state.templates.map(function (t) {
      if (t.assignedLobId || t.regulatorStatus === "pending") return t;
      var inf = inferLob(t);
      if (!inf) return t;
      n++;
      return Object.assign({}, t, { assignedLobId: inf.lobId, confidence: inf.confidence, approved: false, regulatorStatus: "none" });
    });
    return n;
  };
  PTM.applyBulkDemo = function () {
    var unmapped = PTM.state.templates.filter(function (t) { return !t.assignedLobId; });
    var valid = Math.min(3, unmapped.length), errors = 1;
    var ids = unmapped.slice(0, valid).map(function (t) { return t.id; });
    if (ids.length) PTM.remap(ids, "LOB-PL-001");
    PTM.state.bulkResult = { valid: valid, errors: errors, fileName: "bulk-mappings.csv", submitted: valid + errors };
    return PTM.state.bulkResult;
  };
  PTM.submitBulkForApproval = function () {
    var r = PTM.state.bulkResult;
    if (!r) return;
    PTM.toast("Submitted for approval", PTM.fmt(r.valid) + " template" + (r.valid === 1 ? "" : "s") + " sent for regulator approval.");
    PTM.navigate("/inventory");
  };
  PTM.toast = function (title, msg) {
    var host = document.getElementById("toast-host");
    if (!host) return;
    var el = document.createElement("div");
    el.className = "toast";
    el.innerHTML = '<p class="toast-title"></p><p class="toast-msg"></p>';
    el.querySelector(".toast-title").textContent = title;
    el.querySelector(".toast-msg").textContent = msg || "";
    host.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 3200);
  };
  PTM.downloadText = function (filename, text) {
    var url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
    var a = document.createElement("a");
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  };
  PTM.downloadSuggestions = function () {
    var rows = PTM.state.templates.filter(function (t) { return PTM.isOpenSuggestion(t) || PTM.isNoMappingRow(t); });
    var body = rows.map(function (t) {
      return [t.id, '"' + t.title.replace(/"/g, '""') + '"', t.header, t.assignedLobId || "", PTM.pct(t.confidence)].join(",");
    }).join("\n");
    PTM.downloadText("ai-suggestions.csv", "template_id,title,header,assigned_lob_id,confidence\n" + body + "\n");
    PTM.toast("Download started", "AI suggestions CSV is downloading.");
  };
  PTM.resetFilters = function () {
    PTM.state.filters = { lobs: [], headers: [], tsps: [], lastUsedDays: null, registeredDlt: null };
  };
})();
