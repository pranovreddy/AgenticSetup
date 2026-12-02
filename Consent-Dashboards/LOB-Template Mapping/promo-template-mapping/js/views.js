/* View renderers — all screens mount into #view */
(function () {
  "use strict";
  var PTM = window.PTM, D = window.PTM_DATA;
  var esc = function (s) { return PTM.escapeHtml(s); };
  function searchIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>';
  }
  function grip() {
    return '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="6" r="1.5"/><circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="9" cy="18" r="1.5"/><circle cx="15" cy="18" r="1.5"/></svg>';
  }
  function pagHtml(p) {
    if (p.total <= PTM.state.pageSize) return "";
    return '<div class="pagination"><span>Page ' + p.page + " of " + p.totalPages + " · " + PTM.fmt(p.total) +
      ' total</span><div class="pagination-btns"><button type="button" class="btn btn-secondary btn-sm" data-action="page-prev"' +
      (p.page <= 1 ? " disabled" : "") + '>Previous</button><button type="button" class="btn btn-secondary btn-sm" data-action="page-next"' +
      (p.page >= p.totalPages ? " disabled" : "") + ">Next</button></div></div>";
  }
  function cartHtml(label, action, extra) {
    var n = PTM.state.selection.length;
    if (!n) return "";
    return '<div class="cart"><div class="cart-inner"><p class="cart-count">Selected ' + PTM.fmt(n) +
      '</p><div class="cart-actions"><button type="button" class="btn-clear" data-action="clear-selection">Clear</button>' +
      (extra || "") + '<button type="button" class="btn-map" data-action="' + action + '">' + esc(label) + "</button></div></div></div>";
  }
  function searchBar() {
    return '<div class="row-between mb-3"><div class="search-wrap">' + searchIcon() +
      '<input class="input" type="search" placeholder="Search templates" data-bind="query" value="' + esc(PTM.state.query) +
      '"/></div><button type="button" class="btn btn-secondary" data-action="open-filters">Filters</button></div>';
  }

  /* Charts */
  function donut(slices, total) {
    var size = 120, stroke = 18, r = (size - stroke) / 2, c = 2 * Math.PI * r, offset = 0;
    var rings = slices.filter(function (s) { return s.value > 0; }).map(function (s) {
      var len = total > 0 ? (s.value / total) * c : 0, off = -offset; offset += len;
      return '<circle cx="60" cy="60" r="' + r + '" fill="none" stroke="' + s.color + '" stroke-width="' + stroke +
        '" stroke-dasharray="' + len + " " + (c - len) + '" stroke-dashoffset="' + off + '"/>';
    }).join("");
    return '<div class="donut-wrap"><svg width="120" height="120" viewBox="0 0 120 120" style="transform:rotate(-90deg)">' +
      '<circle cx="60" cy="60" r="' + r + '" fill="none" stroke="#DBEAFE" stroke-width="' + stroke + '"/>' + rings +
      '</svg><div class="donut-center"><div><div class="label">Total</div><div class="value tabular">' + PTM.fmt(total) + "</div></div></div></div>";
  }
  function charts(m) {
    var slices = [
      { name: "Mapped", value: m.mapped, color: "var(--chart-mapped)", tab: "mapped" },
      { name: "Unmapped", value: m.unmapped, color: "var(--chart-unmapped)", tab: "unmapped" },
      { name: "Pending", value: m.pending, color: "var(--chart-pending)", tab: "pending" },
      { name: "Rejected", value: m.rejected, color: "var(--chart-rejected)", tab: "rejected" },
    ];
    var legend = slices.map(function (s) {
      return '<button type="button" class="legend-row" data-action="set-tab" data-tab="' + s.tab +
        '"><span class="legend-left"><span class="swatch" style="background:' + s.color + '"></span>' + esc(s.name) +
        '</span><span class="tabular">' + PTM.fmt(s.value) + "</span></button>";
    }).join("");
    var lobCounts = PTM.lobCounts(null), maxLob = 1;
    D.LOBS.forEach(function (l) { if (lobCounts[l.id] > maxLob) maxLob = lobCounts[l.id]; });
    var bars = D.LOBS.map(function (l) {
      var n = lobCounts[l.id] || 0;
      return '<div class="hbar-row"><div class="hbar-meta"><span>' + esc(l.name) + '</span><span class="tabular">' + PTM.fmt(n) +
        '</span></div><div class="hbar-track"><div class="hbar-fill" style="width:' + Math.round((n / maxLob) * 100) +
        "%;background:" + l.brandColor + '"></div></div></div>';
    }).join("");
    return '<div class="charts-row"><div class="card chart-card"><h3>Templates by status</h3><div class="chart-body">' +
      donut(slices, m.total) + '<div class="legend">' + legend + '</div></div></div><div class="card chart-card"><h3>Templates by LOB</h3><div class="hbar-list">' +
      bars + "</div></div></div>";
  }

  function templateCard(t) {
    var badges = "";
    if (t.regulatorStatus === "pending") badges += '<span class="badge badge-ai">Pending</span>';
    if (t.regulatorStatus === "rejected") badges += '<span class="badge badge-danger">Rejected</span>';
    if (t.conflictLobName) badges += '<span class="badge badge-warning">Conflict: ' + esc(t.conflictLobName) + "</span>";
    return '<div class="template-card"><div class="template-card-head"><div><h3 class="template-card-title">' + esc(t.title) +
      '</h3><div class="template-card-id">' + esc(t.id) + '</div></div><button type="button" class="btn-icon" title="Edit mapping" data-action="edit-template" data-id="' +
      esc(t.id) + '">✎</button></div><p class="template-card-sample line-clamp-2">' + esc(t.sample) +
      '</p><div class="template-meta"><span class="badge badge-muted">' + esc(t.header) + '</span><span class="badge badge-muted">' +
      esc(t.tsp) + '</span><span class="badge badge-muted">Last used ' + esc(PTM.fmtLastUsed(t.lastUsed)) + "</span>" + badges + "</div></div>";
  }
  function lobList(tab) {
    var counts = PTM.lobCounts(tab);
    return '<div class="lob-list">' + D.LOBS.map(function (l) {
      return '<button type="button" class="lob-item' + (PTM.state.selectedKey === l.id ? " is-active" : "") +
        '" data-action="select-lob" data-id="' + esc(l.id) + '"><div><div class="lob-item-name">' + esc(l.name) +
        '</div><div class="lob-item-brand">' + esc(l.brand) + '</div></div><span class="lob-item-count">' +
        PTM.fmt(counts[l.id] || 0) + "</span></button>";
    }).join("") + "</div>";
  }
  function mappedPane() {
    var rows = PTM.filteredForInventory();
    var cards = rows.length ? '<div class="template-grid">' + rows.map(templateCard).join("") + "</div>" :
      '<div class="empty">No templates match these filters.</div>';
    return '<div class="split">' + lobList(PTM.state.tab) + "<div>" + cards + "</div></div>";
  }
  function unmappedTable() {
    var rows = PTM.filteredForInventory(), p = PTM.paginate(rows, PTM.state.page);
    PTM.state.page = p.page;
    var allChecked = p.slice.length > 0 && p.slice.every(function (t) { return PTM.isSelected(t.id); });
    var body = p.slice.map(function (t) {
      var sel = PTM.isSelected(t.id);
      return '<tr class="' + (sel ? "is-selected" : "") + '"><td><input type="checkbox" data-action="toggle-row" data-id="' +
        esc(t.id) + '"' + (sel ? " checked" : "") + '/></td><td><div class="truncate" style="font-weight:550">' + esc(t.title) +
        '</div><div class="mono muted" style="font-size:11px">' + esc(t.id) + '</div></td><td><div class="line-clamp-2 muted" style="font-size:12px">' +
        esc(t.sample) + "</div></td><td>" + esc(t.header) + "</td><td>" + esc(t.tsp) + '</td><td class="tabular">' +
        PTM.fmt(t.traffic) + "</td><td>" + esc(PTM.fmtLastUsed(t.lastUsed)) + "</td></tr>";
    }).join("");
    return '<div class="data-table-wrap"><table class="data-table"><thead><tr><th><input type="checkbox" data-action="toggle-all-page"' +
      (allChecked ? " checked" : "") + "/></th><th>Template</th><th>Message</th><th>Header</th><th>TSP</th><th>Traffic</th><th>Last used</th></tr></thead><tbody>" +
      (body || '<tr><td colspan="7"><div class="empty">No unmapped templates.</div></td></tr>') +
      "</tbody></table></div>" + pagHtml(p) + cartHtml("Map Selected", "map-selected");
  }

  PTM.views = PTM.views || {};
  PTM.views.inventory = function () {
    var m = PTM.metrics();
    var tabs = [
      { id: "mapped", label: "Mapped" }, { id: "unmapped", label: "Unmapped" },
      { id: "pending", label: "Pending Approval" }, { id: "rejected", label: "Rejected" },
    ];
    return '<div class="toolbar"><div><h1 class="page-title">Promo Template Mapping</h1><p class="page-sub">Browse DLT templates by Line of Business.</p></div>' +
      '<div class="toolbar-actions"><div class="dropdown"><button type="button" class="btn btn-primary" data-action="toggle-map-menu">Map Templates ▾</button>' +
      '<div class="dropdown-menu hidden" id="map-menu"><button type="button" class="dropdown-item" data-action="go" data-path="/bulk">Bulk upload</button>' +
      '<button type="button" class="dropdown-item" data-action="go" data-path="/ai-loading">AI suggested</button></div></div></div></div>' +
      charts(m) + '<div class="tabs mb-4">' + tabs.map(function (t) {
        return '<button type="button" class="tab' + (PTM.state.tab === t.id ? " is-active" : "") + '" data-action="set-tab" data-tab="' +
          t.id + '">' + esc(t.label) + '<span class="tab-count">' + PTM.fmt(m[t.id]) + "</span></button>";
      }).join("") + "</div>" + searchBar() + (PTM.state.tab === "unmapped" ? unmappedTable() : mappedPane());
  };

  PTM.views["ai-loading"] = function () {
    return '<button type="button" class="back-link" data-action="ai-back">← Back</button><div class="card loading-panel">' +
      '<div class="loading-ring" aria-hidden="true"></div><h1 class="page-title">Running mapping agent</h1>' +
      '<p class="page-sub">Matching unmapped templates to LOBs…</p><div class="loading-bar"><span id="ai-progress-bar"></span></div>' +
      '<p class="muted" style="font-size:12px" id="ai-progress-label">0%</p>' +
      '<p class="mt-4"><button type="button" class="link-quiet" data-action="skip-ai">Skip to results</button></p></div>';
  };

  function matcherLobs() {
    var counts = PTM.matcherLobCounts();
    var items = D.LOBS.map(function (l) {
      return '<button type="button" class="matcher-lob' + (PTM.state.matcherLobKey === l.id ? " is-active" : "") +
        '" data-action="matcher-lob" data-id="' + esc(l.id) + '" data-drop-lob="' + esc(l.id) + '"><div><div class="lob-item-name">' +
        esc(l.name) + '</div><div class="lob-item-brand">' + esc(l.brand) + '</div></div><span class="lob-item-count">' +
        PTM.fmt(counts[l.id] || 0) + "</span></button>";
    }).join("");
    items += '<button type="button" class="matcher-lob is-nomap' + (PTM.state.matcherLobKey === "__no_mapping__" ? " is-active" : "") +
      '" data-action="matcher-lob" data-id="__no_mapping__" data-drop-lob="__no_mapping__"><div><div class="lob-item-name">No Mapping</div>' +
      '<div class="lob-item-brand">Park templates here</div></div><span class="lob-item-count">' + PTM.fmt(counts.__no_mapping__ || 0) + "</span></button>";
    return '<div class="matcher-lobs">' + items + "</div>";
  }
  function dragRows() {
    var rows = PTM.matcherRows();
    if (!rows.length) return '<div class="empty">No templates in this bucket.</div>';
    return rows.map(function (t) {
      var low = t.confidence < D.CONFIDENCE_THRESHOLD || t.conflictLobName;
      return '<div class="drag-row" draggable="true" data-drag-id="' + esc(t.id) + '"><span class="drag-handle">' + grip() +
        '</span><input type="checkbox" data-action="toggle-row" data-id="' + esc(t.id) + '"' + (PTM.isSelected(t.id) ? " checked" : "") +
        '/><div class="drag-row-body"><div class="row-between"><div class="min-w-0 flex-1"><div class="truncate" style="font-weight:550;font-size:0.875rem" title="' + esc(t.title) + '">' + esc(t.title) +
        '</div><div class="mono muted" style="font-size:11px">' + esc(t.id) + "</div></div>" +
        (t.confidence ? '<span class="confidence' + (low ? " is-low" : "") + '">' + PTM.pct(t.confidence) + "</span>" : "") +
        '</div><p class="template-card-sample line-clamp-2" title="' + esc(t.sample) + '">' + esc(t.sample) + "</p>" +
        (t.conflictLobName ? '<div class="mt-2"><span class="badge badge-warning">Conflict: ' + esc(t.conflictLobName) + "</span></div>" : "") +
        "</div></div>";
    }).join("");
  }

  PTM.views["ai-review"] = function () {
    var counts = PTM.matcherCounts(), conf = PTM.state.confidence;
    var approveN = conf === "high" ? counts.high : conf === "needs" ? counts.needs : counts.all;
    var hideApprove = PTM.state.matcherLobKey === "__no_mapping__";
    var selected = PTM.state.selection;
    var canApprove = selected.length > 0 && selected.every(function (id) {
      var t = PTM.state.templates.filter(function (x) { return x.id === id; })[0];
      return t && t.assignedLobId;
    });
    var showChange = selected.some(function (id) {
      var t = PTM.state.templates.filter(function (x) { return x.id === id; })[0];
      return t && (!t.assignedLobId || PTM.needsReview(t));
    });
    var extra = showChange ? '<button type="button" class="btn-clear" data-action="change-mapping">Change mapping</button>' : "";
    var cart = canApprove ? cartHtml("Send for approval", "send-selected", extra) :
      selected.length ? '<div class="cart"><div class="cart-inner"><p class="cart-count">Selected ' + PTM.fmt(selected.length) +
        '</p><div class="cart-actions"><button type="button" class="btn-clear" data-action="clear-selection">Clear</button>' + extra + "</div></div></div>" : "";
    var chips = [{ id: "all", label: "All", n: counts.all }, { id: "high", label: "High confidence", n: counts.high }, { id: "needs", label: "Needs review", n: counts.needs }];
    var prog = PTM.aiProgress(), uPct = prog.total ? Math.round((prog.unmapped / prog.total) * 100) : 0;
    return '<button type="button" class="back-link" data-action="go" data-path="/inventory">← Back to inventory</button>' +
      '<div class="toolbar"><div><h1 class="page-title">AI Template Mapping</h1><p class="page-sub">Review agent suggestions before sending for approval.</p></div>' +
      '<div class="toolbar-actions"><button type="button" class="btn btn-secondary" data-action="download-suggestions">Download suggestions</button>' +
      (!hideApprove ? '<button type="button" class="btn btn-primary" data-action="send-bucket">Send ' + PTM.fmt(approveN) + " for Approval</button>" : "") +
      '</div></div><div class="progress-block"><div class="progress-meta"><span>Unmapped ' + PTM.fmt(prog.unmapped) +
      "</span><span>Sent for approval " + PTM.fmt(prog.sent) + '</span></div><div class="progress-track">' +
      '<div class="progress-seg unmapped" style="width:' + uPct + '%"></div><div class="progress-seg sent" style="width:' + (100 - uPct) +
      '%"></div></div></div><div class="tip mt-3">Drag a template onto a LOB to map it. LOB changes are only saved once you send them for approval.</div>' +
      '<div class="matcher">' + matcherLobs() + "<div>" + searchBar() +
      (hideApprove ? "" : '<div class="mb-3 toolbar-actions gap-sm" style="flex-wrap:wrap">' + chips.map(function (ch) {
        return '<button type="button" class="chip' + (PTM.state.confidence === ch.id ? " is-active" : "") +
          '" data-action="set-confidence" data-id="' + ch.id + '"><span>' + esc(ch.label) + '</span><span class="chip-count">' +
          PTM.fmt(ch.n) + "</span></button>";
      }).join("") + "</div>") + dragRows() + "</div></div>" + cart;
  };

  function bulkSteps(active) {
    return '<div class="steps"><div class="step' + (active === "bulk" || active === "bulk-validating" ? " is-active" : "") +
      (active === "bulk-result" ? " is-done" : "") + '"><span class="step-n">1</span>Upload</div>' +
      '<div class="step' + (active === "bulk-result" ? " is-active" : "") + '"><span class="step-n">2</span>Review &amp; fix errors</div></div>';
  }
  PTM.views.bulk = function () {
    return '<button type="button" class="back-link" data-action="go" data-path="/inventory">← Back</button>' +
      '<div class="toolbar"><div><h1 class="page-title">Bulk upload mapping</h1><p class="page-sub">Upload a CSV of template → LOB assignments.</p></div></div>' +
      bulkSteps("bulk") + '<div class="dropzone" id="bulk-dropzone" data-action="bulk-dropzone"><div class="dropzone-icon">⬆</div>' +
      "<h3>Drop your CSV here</h3><p>or click to choose a file.</p>" +
      '<input type="file" accept=".csv,text/csv" class="hidden" id="bulk-file"/><div class="bulk-actions">' +
      '<button type="button" class="btn btn-primary" data-action="pick-file">Choose file</button>' +
      '<button type="button" class="btn btn-secondary" data-action="download-template">Download template CSV</button>' +
      '<button type="button" class="btn btn-ghost" data-action="go" data-path="/history">Upload history</button></div></div>';
  };
  PTM.views["bulk-validating"] = function () {
    var checks = ["Reading CSV structure", "Matching template IDs", "Matching LOB IDs", "Scanning for duplicates", "Preparing your report"];
    return '<button type="button" class="back-link" data-action="go" data-path="/bulk">← Cancel</button>' +
      '<div class="toolbar"><div><h1 class="page-title">Validating upload</h1><p class="page-sub">Checking rows against known templates and LOBs.</p></div></div>' +
      bulkSteps("bulk-validating") + '<div class="card validating-panel"><div class="loading-bar"><span id="bulk-progress-bar"></span></div>' +
      '<div class="check-list" id="bulk-check-list">' + checks.map(function (c, i) {
        return '<div class="check-item' + (i === 0 ? " is-active" : "") + '" data-check="' + i + '"><span class="dot"></span>' + esc(c) + "</div>";
      }).join("") + "</div></div>";
  };
  PTM.views["bulk-result"] = function () {
    var r = PTM.state.bulkResult || { valid: 0, errors: 0, submitted: 0, fileName: "—" };
    return '<button type="button" class="back-link" data-action="go" data-path="/bulk">← Back</button>' +
      '<div class="toolbar"><div><h1 class="page-title">Review &amp; fix errors</h1><p class="page-sub">File: ' + esc(r.fileName) +
      "</p></div></div>" + bulkSteps("bulk-result") + '<div class="result-stats">' +
      '<div class="stat"><div class="stat-label">Valid rows</div><div class="stat-value ok">' + PTM.fmt(r.valid) + "</div></div>" +
      '<div class="stat"><div class="stat-label">Errors</div><div class="stat-value err">' + PTM.fmt(r.errors) + "</div></div>" +
      '<div class="stat"><div class="stat-label">Submitted</div><div class="stat-value">' + PTM.fmt(r.submitted) +
      '</div></div></div><div class="toolbar-actions mt-4">' +
      '<button type="button" class="btn btn-secondary" data-action="go" data-path="/bulk">Upload again</button>' +
      '<button type="button" class="btn btn-primary" data-action="submit-bulk">Submit for approval</button></div>';
  };
  PTM.views.history = function () {
    var body = D.UPLOAD_HISTORY.map(function (r) {
      var badge = r.status === "completed" ? "badge-success" : r.status === "processing" ? "badge-warning" : "badge-danger";
      var label = r.status === "completed" ? "Completed" : r.status === "processing" ? "Processing" : "Failed";
      return "<tr><td class=\"mono\">" + esc(r.id) + "</td><td>" + esc(PTM.fmtDate(r.uploadedAt)) + "</td><td>" + esc(r.mode) +
        '</td><td class="tabular">' + PTM.fmt(r.submitted) + '</td><td class="tabular">' + PTM.fmt(r.processed) +
        '</td><td class="tabular">' + PTM.fmt(r.failed) + '</td><td><span class="badge ' + badge + '">' + label +
        "</span></td><td>" + esc(r.fileName || "—") + "</td></tr>";
    }).join("");
    return '<button type="button" class="back-link" data-action="go" data-path="/bulk">← Back to Bulk upload</button>' +
      '<div class="toolbar"><div><h1 class="page-title">Upload History</h1><p class="page-sub">Past bulk upload mapping runs.</p></div></div>' +
      '<div class="data-table-wrap"><table class="data-table"><thead><tr><th>Upload ID</th><th>Date</th><th>Mode</th><th>Submitted</th><th>Processed</th><th>Failed</th><th>Status</th><th>File</th></tr></thead><tbody>' +
      body + "</tbody></table></div>";
  };

  PTM.renderFiltersSheet = function () {
    var body = document.getElementById("sheet-body"), f = PTM.state.filters;
    if (!body) return;
    function checks(key, values, selected) {
      return values.map(function (v) {
        var id = typeof v === "object" ? v.id : v, label = typeof v === "object" ? v.name : v;
        return '<label class="check-row"><input type="checkbox" data-filter="' + key + '" value="' + esc(id) + '"' +
          (selected.indexOf(id) >= 0 ? " checked" : "") + "/> " + esc(label) + "</label>";
      }).join("");
    }
    body.innerHTML =
      '<div><div class="filter-group-title">LOB</div>' + checks("lob", D.LOBS, f.lobs) + "</div>" +
      '<div><div class="filter-group-title">Header</div>' + checks("header", D.HEADERS, f.headers) + "</div>" +
      '<div><div class="filter-group-title">Registered DLT</div>' +
      '<label class="check-row"><input type="radio" name="dlt" data-filter="dlt" value=""' + (f.registeredDlt == null ? " checked" : "") + "/> Any</label>" +
      '<label class="check-row"><input type="radio" name="dlt" data-filter="dlt" value="yes"' + (f.registeredDlt === true ? " checked" : "") + "/> Registered</label>" +
      '<label class="check-row"><input type="radio" name="dlt" data-filter="dlt" value="no"' + (f.registeredDlt === false ? " checked" : "") + "/> Not registered</label></div>" +
      '<div><div class="filter-group-title">TSP</div>' + checks("tsp", D.TSPS, f.tsps) + "</div>" +
      '<div class="field"><label for="filter-days">Last used</label><select class="select" id="filter-days" data-filter="days">' +
      '<option value="">Any time</option>' + D.LAST_USED_DAYS.map(function (d) {
        return '<option value="' + d + '"' + (f.lastUsedDays === d ? " selected" : "") + ">Last " + d + " days</option>";
      }).join("") + "</select></div>";
  };

  PTM.renderLobDialog = function (ids, title) {
    var panel = document.getElementById("dialog-panel");
    if (!panel) return;
    var current = ids.length === 1 ? (PTM.state.templates.filter(function (t) { return t.id === ids[0]; })[0] || {}).assignedLobId : null;
    panel.innerHTML = '<h2 class="dialog-title">' + esc(title || "Assign LOB") + '</h2><p class="dialog-desc">Choose a Line of Business for ' +
      PTM.fmt(ids.length) + " template" + (ids.length === 1 ? "" : "s") + '.</p><div id="lob-options">' +
      D.LOBS.map(function (l) {
        return '<button type="button" class="lob-option' + (current === l.id ? " is-selected" : "") + '" data-action="pick-lob" data-id="' +
          esc(l.id) + '"><span class="lob-option-dot" style="background:' + l.brandColor + '"></span><div><div style="font-weight:550;font-size:0.875rem">' +
          esc(l.name) + '</div><div class="muted" style="font-size:11px">' + esc(l.id) + " · " + esc(l.brand) + "</div></div></button>";
      }).join("") + '</div><div class="dialog-actions"><button type="button" class="btn btn-secondary" data-action="close-dialog">Cancel</button>' +
      '<button type="button" class="btn btn-primary" data-action="confirm-lob"' + (current ? "" : " disabled") + ">Save mapping</button></div>";
    panel.dataset.ids = JSON.stringify(ids);
    panel.dataset.picked = current || "";
    document.getElementById("dialog-overlay").classList.add("is-open");
    document.getElementById("dialog").classList.add("is-open");
  };
})();
