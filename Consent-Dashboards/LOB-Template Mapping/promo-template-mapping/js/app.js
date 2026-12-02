/* App bootstrap — events, overlays, route → view */
(function () {
  "use strict";
  var PTM = window.PTM, timers = { ai: null, bulk: null };

  function closeOverlays() {
    ["sheet", "sheet-overlay", "dialog", "dialog-overlay"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.classList.remove("is-open");
    });
  }
  function closeDialog() {
    document.getElementById("dialog").classList.remove("is-open");
    document.getElementById("dialog-overlay").classList.remove("is-open");
  }
  function openFilters() {
    PTM.renderFiltersSheet();
    document.getElementById("sheet-overlay").classList.add("is-open");
    document.getElementById("sheet").classList.add("is-open");
  }
  function readFilters() {
    var body = document.getElementById("sheet-body");
    if (!body) return;
    function vals(sel) {
      return Array.prototype.map.call(body.querySelectorAll(sel), function (el) { return el.value; });
    }
    var dltEl = body.querySelector('[data-filter="dlt"]:checked');
    var daysEl = body.querySelector('[data-filter="days"]');
    PTM.state.filters = {
      lobs: vals('[data-filter="lob"]:checked'),
      headers: vals('[data-filter="header"]:checked'),
      tsps: vals('[data-filter="tsp"]:checked'),
      lastUsedDays: daysEl && daysEl.value ? Number(daysEl.value) : null,
      registeredDlt: dltEl && dltEl.value === "yes" ? true : dltEl && dltEl.value === "no" ? false : null,
    };
  }
  function clearTimers() {
    if (timers.ai) { clearInterval(timers.ai); timers.ai = null; }
    if (timers.bulk) { clearInterval(timers.bulk); timers.bulk = null; }
  }
  function titleFor(path) {
    return ({
      inventory: "Promo Template Mapping · WiselyConsent",
      "ai-loading": "Running mapping agent · WiselyConsent",
      "ai-review": "AI Template Mapping · WiselyConsent",
      bulk: "Bulk upload mapping · WiselyConsent",
      "bulk-validating": "Validating upload · WiselyConsent",
      "bulk-result": "Review & fix errors · WiselyConsent",
      history: "Upload History · WiselyConsent",
    })[path] || "WiselyConsent";
  }

  function startAiLoading() {
    clearTimers();
    var bar = document.getElementById("ai-progress-bar"), label = document.getElementById("ai-progress-label");
    var start = Date.now(), dur = 2500;
    timers.ai = setInterval(function () {
      var p = Math.min(1, (Date.now() - start) / dur);
      if (bar) bar.style.width = Math.round(p * 100) + "%";
      if (label) label.textContent = Math.round(p * 100) + "%";
      if (p >= 1) { clearInterval(timers.ai); timers.ai = null; PTM.runAgentMapping(); PTM.navigate("/ai-review"); }
    }, 50);
  }
  function startBulkValidating() {
    clearTimers();
    var bar = document.getElementById("bulk-progress-bar"), start = Date.now(), dur = 2800, checkIdx = 0;
    timers.bulk = setInterval(function () {
      var p = Math.min(1, (Date.now() - start) / dur);
      if (bar) bar.style.width = Math.round(p * 100) + "%";
      var next = Math.min(4, Math.floor(p * 5));
      if (next !== checkIdx) {
        checkIdx = next;
        document.querySelectorAll("#bulk-check-list .check-item").forEach(function (el, i) {
          el.classList.toggle("is-done", i < checkIdx);
          el.classList.toggle("is-active", i === checkIdx);
        });
      }
      if (p >= 1) { clearInterval(timers.bulk); timers.bulk = null; PTM.applyBulkDemo(); PTM.navigate("/bulk-result"); }
    }, 60);
  }

  function wireDragDrop(root) {
    var draggingIds = [];
    root.querySelectorAll("[data-drag-id]").forEach(function (row) {
      row.addEventListener("dragstart", function (e) {
        var id = row.getAttribute("data-drag-id");
        draggingIds = PTM.isSelected(id) && PTM.state.selection.length ? PTM.state.selection.slice() : [id];
        row.classList.add("is-dragging");
        e.dataTransfer.setData("text/plain", JSON.stringify(draggingIds));
        e.dataTransfer.effectAllowed = "move";
      });
      row.addEventListener("dragend", function () {
        row.classList.remove("is-dragging");
        document.querySelectorAll(".matcher-lob.is-drop-target").forEach(function (el) { el.classList.remove("is-drop-target"); });
      });
    });
    root.querySelectorAll("[data-drop-lob]").forEach(function (bucket) {
      bucket.addEventListener("dragover", function (e) { e.preventDefault(); bucket.classList.add("is-drop-target"); });
      bucket.addEventListener("dragleave", function () { bucket.classList.remove("is-drop-target"); });
      bucket.addEventListener("drop", function (e) {
        e.preventDefault();
        bucket.classList.remove("is-drop-target");
        var ids = draggingIds;
        try { var parsed = JSON.parse(e.dataTransfer.getData("text/plain")); if (Array.isArray(parsed)) ids = parsed; } catch (err) { /* keep */ }
        var target = bucket.getAttribute("data-drop-lob");
        if (target === "__no_mapping__") PTM.moveToNoMapping(ids); else PTM.assignDraft(ids, target);
        PTM.clearSelection();
        PTM.state.matcherLobKey = target;
        PTM.toast("Mapping updated", PTM.fmt(ids.length) + " template" + (ids.length === 1 ? "" : "s") + " moved. Send for approval to save.");
        PTM.render();
      });
    });
  }

  PTM.render = function () {
    PTM.syncRouteToState();
    var path = PTM.route.path, view = document.getElementById("view"), fn = PTM.views[path];
    document.querySelectorAll(".nav-item[data-nav]").forEach(function (el) {
      el.classList.toggle("is-active", el.getAttribute("data-nav") === "inventory");
    });
    view.innerHTML = fn ? fn() : '<div class="empty">Unknown route.</div>';
    document.title = titleFor(path);
    if (path === "ai-loading") startAiLoading();
    if (path === "bulk-validating") startBulkValidating();
    wireDragDrop(view);
  };

  function byId(id) { return PTM.state.templates.filter(function (t) { return t.id === id; })[0]; }

  function onClick(e) {
    var t = e.target.closest("[data-action]");
    if (!t) {
      var menu = document.getElementById("map-menu");
      if (menu && !e.target.closest(".dropdown")) menu.classList.add("hidden");
      return;
    }
    var action = t.getAttribute("data-action"), ids;
    switch (action) {
      case "go": PTM.navigate(t.getAttribute("data-path")); break;
      case "toggle-map-menu":
        var m = document.getElementById("map-menu"); if (m) m.classList.toggle("hidden"); break;
      case "set-tab":
        PTM.state.tab = t.getAttribute("data-tab"); PTM.state.page = 1; PTM.clearSelection();
        PTM.navigate("/inventory", { tab: PTM.state.tab }); break;
      case "select-lob": PTM.state.selectedKey = t.getAttribute("data-id"); PTM.render(); break;
      case "open-filters": openFilters(); break;
      case "close-sheet": closeOverlays(); break;
      case "apply-filters": readFilters(); PTM.state.page = 1; closeOverlays(); PTM.render(); break;
      case "reset-filters": PTM.resetFilters(); PTM.renderFiltersSheet(); break;
      case "clear-selection": PTM.clearSelection(); PTM.render(); break;
      case "map-selected": if (PTM.state.selection.length) PTM.renderLobDialog(PTM.state.selection.slice(), "Map Selected"); break;
      case "edit-template": PTM.renderLobDialog([t.getAttribute("data-id")], "Edit mapping"); break;
      case "change-mapping": if (PTM.state.selection.length) PTM.renderLobDialog(PTM.state.selection.slice(), "Change mapping"); break;
      case "close-dialog": closeDialog(); break;
      case "pick-lob":
        var panel = document.getElementById("dialog-panel");
        panel.dataset.picked = t.getAttribute("data-id");
        panel.querySelectorAll(".lob-option").forEach(function (el) {
          el.classList.toggle("is-selected", el.getAttribute("data-id") === panel.dataset.picked);
        });
        var saveBtn = panel.querySelector('[data-action="confirm-lob"]');
        if (saveBtn) saveBtn.disabled = !panel.dataset.picked;
        break;
      case "confirm-lob":
        var p = document.getElementById("dialog-panel");
        var ids = JSON.parse(p.dataset.ids || "[]"), lob = p.dataset.picked;
        if (!lob) return;
        if (PTM.route.path === "ai-review") PTM.assignDraft(ids, lob); else PTM.remap(ids, lob);
        PTM.clearSelection(); closeDialog();
        PTM.toast("Mapped", PTM.fmt(ids.length) + " template" + (ids.length === 1 ? "" : "s") + " assigned.");
        PTM.render(); break;
      case "page-prev": PTM.state.page = Math.max(1, PTM.state.page - 1); PTM.render(); break;
      case "page-next": PTM.state.page += 1; PTM.render(); break;
      case "ai-back":
        if (PTM.state.aiDirty && !confirm("Leave AI mapping? Unsaved LOB changes will be lost.")) return;
        clearTimers(); PTM.navigate("/inventory"); break;
      case "skip-ai": clearTimers(); PTM.runAgentMapping(); PTM.navigate("/ai-review"); break;
      case "matcher-lob":
        PTM.state.matcherLobKey = t.getAttribute("data-id"); PTM.state.confidence = "all";
        PTM.clearSelection(); PTM.render(); break;
      case "set-confidence": PTM.state.confidence = t.getAttribute("data-id"); PTM.clearSelection(); PTM.render(); break;
      case "download-suggestions": PTM.downloadSuggestions(); break;
      case "send-bucket":
        ids = PTM.matcherRows().filter(function (r) { return r.assignedLobId; }).map(function (r) { return r.id; });
        if (!ids.length) { PTM.toast("Nothing to send", "No mapped templates in this view."); return; }
        PTM.approve(ids); PTM.state.aiDirty = false; PTM.clearSelection();
        PTM.toast("Sent for approval", PTM.fmt(ids.length) + " template" + (ids.length === 1 ? "" : "s") + " submitted.");
        PTM.render(); break;
      case "send-selected":
        if (!PTM.state.selection.every(function (id) { return byId(id) && byId(id).assignedLobId; })) return;
        ids = PTM.state.selection.slice();
        PTM.approve(ids); PTM.state.aiDirty = false; PTM.clearSelection();
        PTM.toast("Sent for approval", PTM.fmt(ids.length) + " template" + (ids.length === 1 ? "" : "s") + " submitted.");
        PTM.render(); break;
      case "pick-file": document.getElementById("bulk-file").click(); break;
      case "download-template":
        PTM.downloadText("bulk-mapping-template.csv", window.PTM_DATA.BULK_TEMPLATE_CSV);
        PTM.toast("Download started", "Template CSV is downloading."); break;
      case "submit-bulk": PTM.submitBulkForApproval(); break;
      case "bulk-dropzone":
        if (!e.target.closest("button")) document.getElementById("bulk-file").click(); break;
    }
  }

  function onChange(e) {
    var t = e.target;
    if (t.matches('[data-bind="query"]')) {
      PTM.state.query = t.value; PTM.state.page = 1;
      var start = t.selectionStart;
      PTM.render();
      var again = document.querySelector('[data-bind="query"]');
      if (again) { again.focus(); if (typeof start === "number") again.setSelectionRange(start, start); }
      return;
    }
    if (t.matches('[data-action="toggle-row"]')) { PTM.toggleSelect(t.getAttribute("data-id")); PTM.render(); return; }
    if (t.matches('[data-action="toggle-all-page"]')) {
      var rows = PTM.paginate(PTM.filteredForInventory(), PTM.state.page).slice;
      if (t.checked) rows.forEach(function (r) { if (!PTM.isSelected(r.id)) PTM.state.selection.push(r.id); });
      else {
        var pageIds = {};
        rows.forEach(function (r) { pageIds[r.id] = true; });
        PTM.state.selection = PTM.state.selection.filter(function (id) { return !pageIds[id]; });
      }
      PTM.render(); return;
    }
    if (t.matches("#bulk-file") && t.files && t.files[0]) PTM.navigate("/bulk-validating");
  }

  function onDragOver(e) {
    var dz = e.target.closest("#bulk-dropzone");
    if (!dz) return;
    e.preventDefault(); dz.classList.add("is-over");
  }
  function onDragLeave(e) {
    var dz = e.target.closest("#bulk-dropzone");
    if (dz) dz.classList.remove("is-over");
  }
  function onDrop(e) {
    var dz = e.target.closest("#bulk-dropzone");
    if (!dz) return;
    e.preventDefault(); dz.classList.remove("is-over");
    PTM.navigate("/bulk-validating");
  }

  PTM.init = function () {
    if (!location.hash || location.hash === "#") location.replace("#/inventory");
    PTM.route = (function () {
      var raw = (location.hash || "#/inventory").replace(/^#\/?/, ""), parts = raw.split("?"), path = parts[0] || "inventory", query = {};
      if (parts[1]) parts[1].split("&").forEach(function (pair) {
        var kv = pair.split("=");
        if (kv[0]) query[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || "");
      });
      return { path: path, query: query, full: "/" + path };
    })();

    var app = document.getElementById("app");
    app.addEventListener("click", onClick);
    app.addEventListener("change", onChange);
    app.addEventListener("dragover", onDragOver);
    app.addEventListener("dragleave", onDragLeave);
    app.addEventListener("drop", onDrop);
    document.getElementById("sheet-overlay").addEventListener("click", closeOverlays);
    document.getElementById("dialog-overlay").addEventListener("click", closeDialog);
    PTM.onRoute(function () {
      clearTimers(); closeOverlays(); PTM.state.page = 1;
      if (PTM.route.path !== "ai-review") PTM.clearSelection();
      PTM.render();
    });
    PTM.render();
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", PTM.init);
  else PTM.init();
})();
