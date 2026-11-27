/* Admin console: report triage, status/assignment updates, stats, alerts. */

import { $, $$, autoInit, escapeHtml, fmtDate, timeAgo, toast } from "./ui.js";
import { api } from "./api.js";

autoInit();

const STATUSES = ["submitted", "reviewing", "assigned", "resolved", "rejected"];
let reports = [];
let filters = { status: "", severity: "", q: "" };

/* ---------------- data ---------------- */

async function loadReports() {
  const body = $("#rows");
  body.innerHTML = `<tr><td colspan="7"><div class="skeleton" style="height:18px"></div></td></tr>`;
  try {
    reports = await api.adminReports();
  } catch (err) {
    reports = [];
    renderStats();
    $("#rows").innerHTML = `<tr><td colspan="7" class="muted small" style="padding:20px">Unable to load EcoInfo reports. Check the EcoInfo service and administrator API access. ${escapeHtml(err.message)}</td></tr>`;
    toast(err.message, "err");
    return;
  }
  renderStats();
  renderTable();
  return true;
}

/* ---------------- rendering ---------------- */

function filtered() {
  return reports.filter((r) => {
    if (filters.status && r.status !== filters.status) return false;
    if (filters.severity && r.severity !== filters.severity) return false;
    if (filters.q) {
      const hay = `${r.code} ${r.landmark} ${r.ward} ${r.wasteType} ${r.description}`.toLowerCase();
      if (!hay.includes(filters.q.toLowerCase())) return false;
    }
    return true;
  });
}

function renderStats() {
  const open = reports.filter((r) => !["resolved", "rejected"].includes(r.status));
  const resolved = reports.filter((r) => r.status === "resolved");
  const high = open.filter((r) => r.severity === "high");
  const avgHours = resolved.length
    ? Math.round(
        resolved.reduce((a, r) => a + (new Date(r.resolvedAt || Date.now()) - new Date(r.createdAt)) / 3.6e6, 0) /
          resolved.length,
      )
    : 0;
  $("#stats").innerHTML = [
    ["Open reports", open.length],
    ["High severity", high.length],
    ["Resolved", resolved.length],
    ["Avg. resolution", `${avgHours} h`],
  ]
    .map(
      ([label, value]) =>
        `<div class="card" style="padding:18px"><div class="stat"><span class="stat-value">${value}</span><span class="stat-label">${label}</span></div></div>`,
    )
    .join("");
}

const CONTENT_COLLECTIONS = [
  { value: "centres", label: "Recycling centres" },
  { value: "waste-categories", label: "Waste categories" },
  { value: "schedule", label: "Collection schedule" },
  { value: "tips", label: "Eco tips" },
];

const contentState = { collection: "centres", data: null, savedData: null, selectedIndex: -1, dirty: false };

function cloneContent(data) {
  return data == null ? null : JSON.parse(JSON.stringify(data));
}

function contentRecords(data, collection) {
  if (collection === "centres") return Array.isArray(data) ? data : [];
  if (collection === "waste-categories") return data?.categories || [];
  if (collection === "schedule") return data?.zones || [];
  if (collection === "tips") return data?.tips || [];
  return [];
}

function setContentRecords(data, collection, records) {
  if (collection === "centres") return records;
  if (collection === "waste-categories") return { ...data, categories: records };
  if (collection === "schedule") return { ...data, zones: records };
  if (collection === "tips") return { ...data, tips: records };
  return data;
}

function recordLabel(key) {
  if (key === "id") return "Record ID";
  if (key === "pays") return "Pays for materials";
  return key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[-_]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function recordInput(key, value) {
  const label = recordLabel(key);
  if (typeof value === "boolean" || key === "pays") {
    return `<label>${escapeHtml(label)}
      <select data-record-field="${escapeHtml(key)}" data-value-type="boolean">
        <option value="" ${value == null ? "selected" : ""}>Not specified</option>
        <option value="true" ${value === true ? "selected" : ""}>Yes</option>
        <option value="false" ${value === false ? "selected" : ""}>No</option>
      </select>
    </label>`;
  }
  if (Array.isArray(value)) {
    return `<label class="wide">${escapeHtml(label)} <span class="field-help">Separate items with commas or new lines.</span>
      <textarea data-record-field="${escapeHtml(key)}" data-value-type="array" rows="3">${escapeHtml(value.join(", "))}</textarea>
    </label>`;
  }
  if (typeof value === "number" || ["lat", "lon"].includes(key)) {
    return `<label>${escapeHtml(label)}
      <input data-record-field="${escapeHtml(key)}" data-value-type="number" type="number" step="any" value="${escapeHtml(value ?? "")}">
    </label>`;
  }
  if (value !== null && typeof value === "object") {
    return `<label class="wide">${escapeHtml(label)} <span class="field-help">Enter a valid JSON value.</span>
      <textarea data-record-field="${escapeHtml(key)}" data-value-type="json" rows="4" spellcheck="false">${escapeHtml(JSON.stringify(value, null, 2))}</textarea>
    </label>`;
  }
  const text = value ?? "";
  const longText = ["body", "impact", "notes", "description"].includes(key) || String(text).length > 120;
  return longText
    ? `<label class="wide">${escapeHtml(label)}
        <textarea data-record-field="${escapeHtml(key)}" data-value-type="string" rows="4">${escapeHtml(text)}</textarea>
      </label>`
    : `<label>${escapeHtml(label)}
        <input data-record-field="${escapeHtml(key)}" data-value-type="string" value="${escapeHtml(text)}">
      </label>`;
}

function renderDatasetSettings() {
  const settings = $("#content-dataset-settings");
  if (contentState.collection === "schedule") {
    settings.hidden = false;
    settings.innerHTML = `
      <h3>Schedule details</h3>
      <div class="form-grid">
        <label>Service provider
          <input data-dataset-field="provider" value="${escapeHtml(contentState.data.provider || "")}">
        </label>
        <label class="wide">Schedule note
          <textarea data-dataset-field="note" rows="3">${escapeHtml(contentState.data.note || "")}</textarea>
        </label>
      </div>`;
  } else if (contentState.collection === "tips") {
    settings.hidden = false;
    const factors = Object.entries(contentState.data.carbonFactors || {});
    settings.innerHTML = `
      <h3>Carbon factors</h3>
      <p class="field-help">Edit each factor used by the eco calculator.</p>
      <div class="form-grid">
        ${factors.map(([key, value]) => `<label>${escapeHtml(recordLabel(key))}
          <input data-carbon-factor="${escapeHtml(key)}" type="number" min="0" step="any" value="${escapeHtml(value)}">
        </label>`).join("")}
      </div>`;
  } else {
    settings.hidden = true;
    settings.replaceChildren();
  }
}

function selectedRecord() {
  return contentRecords(contentState.data, contentState.collection)[contentState.selectedIndex] || null;
}

function renderContentEditor() {
  const records = contentRecords(contentState.data, contentState.collection);
  const record = selectedRecord();
  const fields = $("#content-record-fields");
  $("#collection-title").textContent = CONTENT_COLLECTIONS.find((item) => item.value === contentState.collection)?.label || "EcoInfo records";
  $("#content-records-count").textContent = `${records.length} record${records.length === 1 ? "" : "s"}`;
  $("#delete-content-record").hidden = !record;
  $("#save-content-record").disabled = !record;

  if (!record) {
    $("#record-editor-title").textContent = "No record selected";
    fields.innerHTML = '<p class="muted wide">There are no records in this dataset. Add a record to get started.</p>';
  } else {
    const title = record.name || record.label || record.title || record.id || "EcoInfo record";
    $("#record-editor-title").textContent = title;
    fields.innerHTML = Object.entries(record).map(([key, value]) => recordInput(key, value)).join("");
  }

  renderDatasetSettings();
  renderContentRecords();
}

function renderContentRecords() {
  const records = contentRecords(contentState.data, contentState.collection);
  const query = $("#content-search").value.trim().toLowerCase();
  const matching = records.map((record, index) => ({ record, index })).filter(({ record }) => {
    if (!query) return true;
    return JSON.stringify(record).toLowerCase().includes(query);
  });
  $("#content-records-count").textContent = `${matching.length} of ${records.length} record${records.length === 1 ? "" : "s"}`;
  $("#content-records-list").innerHTML = matching.length
    ? matching.map(({ record, index }) => {
      const title = record.name || record.label || record.title || record.id || "EcoInfo record";
      const detail = [
        record.type,
        record.category,
        record.material,
        Array.isArray(record.materials) ? record.materials.join(", ") : "",
        record.address,
        record.lga,
      ].filter(Boolean).join(" · ");
      return `<button class="record ${index === contentState.selectedIndex ? "active" : ""}" type="button" data-record-id="${escapeHtml(record.id)}">
        <strong>${escapeHtml(title)}</strong>
        <span>${escapeHtml(detail || record.id || "Select to edit")}</span>
      </button>`;
    }).join("")
    : '<p class="muted">No matching records.</p>';
}

function setContentStatus(message, type = "info") {
  const status = $("#content-status");
  status.textContent = message;
  status.className = `status${message ? ` ${type}` : ""}`;
}

function confirmDiscardChanges() {
  if (!contentState.dirty) return true;
  if (!window.confirm("Discard your unsaved EcoInfo record changes?")) return false;
  contentState.data = cloneContent(contentState.savedData);
  contentState.selectedIndex = Math.min(contentState.selectedIndex, contentRecords(contentState.data, contentState.collection).length - 1);
  contentState.dirty = false;
  return true;
}

async function loadSelectedContent() {
  if (!confirmDiscardChanges()) {
    $("#content-collection").value = contentState.collection;
    return;
  }
  const collection = $("#content-collection").value;
  contentState.collection = collection;
  contentState.data = null;
  contentState.savedData = null;
  contentState.selectedIndex = -1;
  contentState.dirty = false;
  $("#content-records-list").innerHTML = '<p class="muted">Loading records…</p>';
  $("#content-records-count").textContent = "Loading records…";
  $("#content-record-fields").innerHTML = '<p class="muted wide">Loading record details…</p>';
  setContentStatus("Loading EcoInfo records…");
  try {
    const result = await api.adminContent(collection);
    contentState.data = result.data;
    contentState.savedData = cloneContent(result.data);
    contentState.selectedIndex = contentRecords(result.data, collection).length ? 0 : -1;
    setContentStatus("");
    renderContentEditor();
  } catch (err) {
    contentState.data = null;
    contentState.savedData = null;
    $("#content-records-list").innerHTML = `<p class="muted">Unable to load records: ${escapeHtml(err.message)}</p>`;
    $("#content-record-fields").innerHTML = '<p class="muted wide">Check that the app backend is running on port 4000 and that you are signed in as an administrator.</p>';
    $("#content-records-count").textContent = "Records unavailable";
    setContentStatus(err.message || "Unable to load EcoInfo records.", "error");
    toast(err.message || "Unable to load EcoInfo records.", "err");
  }
}

function newContentRecord() {
  if (!contentState.data || !confirmDiscardChanges()) return;
  const records = contentRecords(contentState.data, contentState.collection);
  const prefixes = {
    centres: "centre",
    "waste-categories": "category",
    schedule: "zone",
    tips: "tip",
  };
  const baseId = `new-${prefixes[contentState.collection]}-${Date.now().toString(36)}`;
  let id = baseId;
  let suffix = 1;
  while (records.some((record) => String(record.id) === id)) id = `${baseId}-${suffix++}`;

  const defaults = {
    centres: { id, name: "", type: "", materials: [], address: "", lat: null, lon: null, hours: "", phone: null, pays: null, notes: "" },
    "waste-categories": { id, label: "", material: "", keywords: [] },
    schedule: { id, name: "", lga: "", general: [], recyclables: [], organic: [], window: "", crew: "" },
    tips: { id, category: "", title: "", body: "", impact: "" },
  };
  records.push(defaults[contentState.collection]);
  contentState.data = setContentRecords(contentState.data, contentState.collection, records);
  contentState.selectedIndex = records.length - 1;
  contentState.dirty = true;
  setContentStatus("New record added. Complete its fields and save to publish it.", "info");
  renderContentEditor();
}

function readRecordForm(record) {
  const updated = { ...record };
  for (const field of $("#content-record-fields").querySelectorAll("[data-record-field]")) {
    const key = field.dataset.recordField;
    const type = field.dataset.valueType;
    if (type === "array") {
      updated[key] = field.value.split(/[,\n]/).map((value) => value.trim()).filter(Boolean);
    } else if (type === "boolean") {
      updated[key] = field.value === "" ? null : field.value === "true";
    } else if (type === "number") {
      updated[key] = field.value.trim() === "" ? null : Number(field.value);
    } else if (type === "json") {
      updated[key] = JSON.parse(field.value);
    } else {
      updated[key] = record[key] === null && field.value === "" ? null : field.value.trim();
    }
  }
  return updated;
}

function readDatasetSettings(data, collection) {
  if (collection === "schedule") {
    return {
      ...data,
      provider: $("#content-dataset-settings [data-dataset-field='provider']").value.trim(),
      note: $("#content-dataset-settings [data-dataset-field='note']").value.trim(),
    };
  }
  if (collection === "tips") {
    const carbonFactors = {};
    for (const field of $("#content-dataset-settings").querySelectorAll("[data-carbon-factor]")) {
      const value = Number(field.value);
      if (!Number.isFinite(value) || value < 0) throw new Error(`${recordLabel(field.dataset.carbonFactor)} must be a non-negative number.`);
      carbonFactors[field.dataset.carbonFactor] = value;
    }
    return { ...data, carbonFactors };
  }
  return data;
}

async function saveSelectedContent(event) {
  event.preventDefault();
  const record = selectedRecord();
  if (!record) return;
  try {
    const updated = readRecordForm(record);
    const records = contentRecords(contentState.data, contentState.collection);
    records[contentState.selectedIndex] = updated;
    contentState.data = setRecordsWithSettings(records);
    contentState.dirty = true;

    const saveButton = $("#save-content-record");
    saveButton.disabled = true;
    saveButton.textContent = "Saving…";
    const result = await api.saveAdminContent(contentState.collection, contentState.data);
    contentState.data = result.data;
    contentState.savedData = cloneContent(result.data);
    contentState.dirty = false;
    setContentStatus(`${CONTENT_COLLECTIONS.find((item) => item.value === contentState.collection).label} saved.`, "success");
    toast("EcoInfo record saved.");
    renderContentEditor();
  } catch (err) {
    setContentStatus(err.message || "Unable to save this record.", "error");
    toast(err.message || "Unable to save this record.", "err");
  } finally {
    const saveButton = $("#save-content-record");
    saveButton.textContent = "Save record";
    saveButton.disabled = !selectedRecord();
  }
}

function setRecordsWithSettings(records) {
  let data = setContentRecords(contentState.data, contentState.collection, records);
  data = readDatasetSettings(data, contentState.collection);
  return data;
}

async function deleteSelectedContent() {
  const record = selectedRecord();
  if (!record || !window.confirm(`Delete "${record.name || record.label || record.title || record.id}"?`)) return;
  const deleteButton = $("#delete-content-record");
  deleteButton.disabled = true;
  setContentStatus("Deleting EcoInfo record…");
  const records = contentRecords(contentState.data, contentState.collection);
  records.splice(contentState.selectedIndex, 1);
  contentState.data = setRecordsWithSettings(records);
  contentState.selectedIndex = Math.min(contentState.selectedIndex, records.length - 1);
  contentState.dirty = true;
  try {
    const result = await api.saveAdminContent(contentState.collection, contentState.data);
    contentState.data = result.data;
    contentState.dirty = false;
    setContentStatus("Record deleted.", "success");
    toast("EcoInfo record deleted.");
    renderContentEditor();
  } catch (err) {
    setContentStatus(err.message || "Unable to delete this record.", "error");
    toast(err.message || "Unable to delete this record.", "err");
    renderContentEditor();
  } finally {
    deleteButton.disabled = !selectedRecord();
  }
}

function initContentEditor() {
  $("#content-collection").addEventListener("change", loadSelectedContent);
  $("#content-search").addEventListener("input", renderContentRecords);
  $("#new-content-record").addEventListener("click", newContentRecord);
  $("#refresh-content-records").addEventListener("click", loadSelectedContent);
  $("#content-records-list").addEventListener("click", (event) => {
    const button = event.target.closest("[data-record-id]");
    if (!button) return;
    if (!confirmDiscardChanges()) return;
    contentState.selectedIndex = contentRecords(contentState.data, contentState.collection)
      .findIndex((record) => String(record.id) === button.dataset.recordId);
    contentState.dirty = false;
    setContentStatus("");
    renderContentEditor();
  });
  $("#eco-record-form").addEventListener("input", () => { contentState.dirty = true; });
  $("#eco-record-form").addEventListener("submit", saveSelectedContent);
  $("#delete-content-record").addEventListener("click", deleteSelectedContent);
  loadSelectedContent();
}

function sevPill(s) {
  const map = { high: "pill-bad", medium: "pill-fair", low: "pill-good" };
  return `<span class="pill ${map[s] || ""}">${escapeHtml(s || "—")}</span>`;
}

function statusPill(s) {
  const map = { resolved: "pill-good", assigned: "pill-fair", reviewing: "pill-fair", rejected: "pill-poor" };
  return `<span class="pill ${map[s] || ""}">${escapeHtml(s)}</span>`;
}

function renderTable() {
  const rows = filtered();
  $("#count").textContent = `${rows.length} of ${reports.length} reports`;
  $("#rows").innerHTML = rows.length
    ? rows
        .map(
          (r) => `<tr>
        <td><strong>${escapeHtml(r.code)}</strong><div class="small muted">${timeAgo(r.createdAt)}</div></td>
        <td>${escapeHtml(r.wasteType || "")}</td>
        <td>${sevPill(r.severity)}</td>
        <td>${escapeHtml(r.landmark || "")}<div class="small muted">${escapeHtml(r.ward || "")}</div></td>
        <td>${statusPill(r.status)}</td>
        <td>${escapeHtml(r.assignee || "—")}</td>
        <td><button class="btn btn-ghost btn-sm" data-id="${r.id}">Open</button></td>
      </tr>`,
        )
        .join("")
    : `<tr><td colspan="7" class="muted small" style="padding:20px">No reports match these filters.</td></tr>`;
  $$("#rows button").forEach((b) => b.addEventListener("click", () => openDetail(Number(b.dataset.id))));
}

function openDetail(id) {
  const r = reports.find((x) => x.id === id);
  if (!r) return;
  const panel = $("#detail");
  panel.classList.remove("hidden");
  panel.innerHTML = `
    <div class="card" style="padding:24px">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">
        <div>
          <div class="eyebrow">Report</div>
          <h2 style="margin:.2rem 0">${escapeHtml(r.code)}</h2>
          <p class="small muted">Filed ${fmtDate(r.createdAt)} · ${escapeHtml(r.ward || "unknown ward")}</p>
        </div>
        <button class="btn btn-ghost btn-sm" id="close-detail">Close</button>
      </div>
      <p>${escapeHtml(r.description || "")}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0">
        ${sevPill(r.severity)} ${statusPill(r.status)} <span class="pill">${escapeHtml(r.wasteType || "")}</span>
      </div>
      ${
        r.photos && r.photos.length
          ? `<div class="thumbs">${r.photos.map((p) => `<div class="thumb"><img src="${p}" alt="Evidence"></div>`).join("")}</div>`
          : '<p class="small muted">No photo evidence attached.</p>'
      }
      <p class="small muted">Location: ${r.lat ? `${Number(r.lat).toFixed(5)}, ${Number(r.lon).toFixed(5)} · <a href="https://www.google.com/maps/search/?api=1&query=${r.lat},${r.lon}" target="_blank" rel="noopener">open map</a>` : "not provided"}</p>

      <div class="grid grid-2" style="margin-top:12px">
        <div class="field">
          <label class="label" for="d-status">Status</label>
          <select class="select" id="d-status">${STATUSES.map((s) => `<option ${s === r.status ? "selected" : ""}>${s}</option>`).join("")}</select>
        </div>
        <div class="field">
          <label class="label" for="d-assignee">Assign crew</label>
          <input class="input" id="d-assignee" value="${escapeHtml(r.assignee || "")}" placeholder="Crew A / contractor name">
        </div>
      </div>
      <div class="field">
        <label class="label" for="d-note">Officer note</label>
        <textarea class="textarea" id="d-note" placeholder="Action taken, findings, follow-up date…">${escapeHtml(r.officerNote || "")}</textarea>
      </div>
      <div class="hero-actions">
        <button class="btn btn-gold" id="save-detail">Save update</button>
        <button class="btn btn-ghost" id="resolve-detail">Mark resolved</button>
      </div>
    </div>`;
  panel.scrollIntoView({ behavior: "smooth", block: "start" });

  $("#close-detail").addEventListener("click", () => panel.classList.add("hidden"));
  $("#save-detail").addEventListener("click", () => save(r, { status: $("#d-status").value }));
  $("#resolve-detail").addEventListener("click", () => save(r, { status: "resolved", resolvedAt: new Date().toISOString() }));
}

async function save(r, extra) {
  const patch = {
    assignee: $("#d-assignee").value.trim(),
    officerNote: $("#d-note").value.trim(),
    ...extra,
  };
  const saveButton = $("#save-detail");
  const resolveButton = $("#resolve-detail");
  const isResolving = extra.status === "resolved";
  saveButton.disabled = true;
  resolveButton.disabled = true;
  if (isResolving) resolveButton.textContent = "Updating…";
  else saveButton.textContent = "Saving…";
  toast(isResolving ? "Marking report as resolved…" : "Saving report update…");
  try {
    const updated = await api.updateReport(r.id, patch);
    Object.assign(r, updated);
  } catch (err) {
    toast(err.message || "The report update could not be saved. Please try again.", "err");
    saveButton.disabled = false;
    resolveButton.disabled = false;
    saveButton.textContent = "Save update";
    resolveButton.textContent = "Mark resolved";
    return false;
  }
  toast(`${r.code} updated → ${r.status}`);
  renderStats();
  renderTable();
  $("#detail").classList.add("hidden");
}

/* ---------------- filters + alerts ---------------- */

$("#f-status")?.addEventListener("change", (e) => { filters.status = e.target.value; renderTable(); });
$("#f-severity")?.addEventListener("change", (e) => { filters.severity = e.target.value; renderTable(); });
$("#f-q")?.addEventListener("input", (e) => { filters.q = e.target.value; renderTable(); });
$("#refresh")?.addEventListener("click", async (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  button.textContent = "Refreshing…";
  try {
    const loaded = await loadReports();
    if (loaded) toast("EcoInfo reports refreshed.");
  } finally {
    button.disabled = false;
    button.textContent = "Refresh reports";
  }
});

$("#export")?.addEventListener("click", () => {
  const rows = filtered();
  const head = ["code", "wasteType", "severity", "ward", "landmark", "status", "assignee", "createdAt"];
  const csv = [head.join(","), ...rows.map((r) => head.map((k) => `"${String(r[k] ?? "").replace(/"/g, '""')}"`).join(","))].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `ecoinfo-reports-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  toast("Filtered EcoInfo report downloaded.");
});

$("#alert-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const payload = { title: $("#a-title").value.trim(), body: $("#a-body").value.trim(), level: $("#a-level").value };
  if (!payload.title || !payload.body) return toast("Title and message are required.", "err");
  const button = e.currentTarget.querySelector('button[type="submit"]');
  const originalLabel = button.textContent;
  button.disabled = true;
  button.textContent = "Publishing alert…";
  toast("Publishing EcoInfo alert…");
  try {
    await api.publishAlert(payload);
    const hostname = window.location.hostname || "localhost";
    const isLocalHost = hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1"
      || hostname.startsWith("192.168.") || hostname.startsWith("10.");
    const mainApiBase = String(
      window.MAIN_API_BASE
      || (/netlify\.app|yolaaiinfohub/i.test(hostname)
        ? "https://yolaaiinfohub-authentication.onrender.com"
        : isLocalHost
          ? `${window.location.protocol}//${hostname === "::1" ? "[::1]" : hostname}:4000`
          : window.location.origin)
    ).replace(/\/$/, "");
    const notificationResponse = await fetch(`${mainApiBase}/api/admin/notifications`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        title: payload.title,
        body: payload.body,
        url: "/index.html?section=ecoinfo",
        category: "EcoInfo",
      }),
    });
    const notification = await notificationResponse.json().catch(() => ({}));
    if (!notificationResponse.ok) {
      toast(`EcoInfo alert was saved, but notifications were not sent: ${notification.error || "notification service unavailable"}`, "err");
      return;
    }
    const push = notification.push;
    if (notification.alreadyPublished) {
      toast("This EcoInfo alert is already in the notification inboxes.");
    } else if (push?.skipped) {
      toast("EcoInfo alert published. In-app notifications are available; Web Push is not configured.");
    } else if (push?.error || push?.failed) {
      toast(`EcoInfo alert published to in-app notifications, but ${push.failed || 0} push deliveries failed.`, "err");
    } else {
      toast(`EcoInfo alert published to in-app notifications. Push sent to ${push?.sent || 0} subscriptions.`);
    }
  } catch (err) {
    toast(err instanceof TypeError
      ? "Could not connect to the EcoInfo service. Check your connection and retry."
      : err.message || "EcoInfo alert could not be published.", "err");
    return;
  } finally {
    button.disabled = false;
    button.textContent = originalLabel;
  }
  e.target.reset();
});

loadReports();
initContentEditor();
