// Shareable reports (28): branded image for WhatsApp + print/PDF view.
import { el, icon, toast, whatsappShare } from "./kit.js";

const C = { emerald: "#0b4d3b", emeraldDeep: "#06342a", gold: "#d4a82a", cream: "#fbf8ef", ink: "#1d2a25", muted: "#5c6b64", up: "#b23a2b", down: "#1f8a4c" };

/** rows: [[label, value, note?, direction?]] */
export function renderReport({ title, subtitle, rows }) {
  const w = 1080, rowH = 78, h = 300 + rows.length * rowH + 120;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d");
  ctx.fillStyle = C.cream; ctx.fillRect(0, 0, w, h);
  const g = ctx.createLinearGradient(0, 0, w, 220);
  g.addColorStop(0, C.emeraldDeep); g.addColorStop(1, C.emerald);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, 230);
  ctx.fillStyle = C.gold; ctx.fillRect(0, 230, w, 6);
  ctx.font = "700 34px Georgia, serif"; ctx.fillText("DealzInfo · Yola Market Pulse", 60, 80);
  ctx.fillStyle = "#ffffff"; ctx.font = "700 52px Georgia, serif"; ctx.fillText(title.slice(0, 34), 60, 150);
  ctx.font = "400 26px sans-serif"; ctx.fillStyle = "#e8efe9"; ctx.fillText(subtitle.slice(0, 70), 60, 198);
  rows.forEach(([label, value, note, dir], i) => {
    const y = 290 + i * rowH;
    if (i % 2 === 0) { ctx.fillStyle = "#f2ecd9"; ctx.fillRect(40, y - 48, w - 80, rowH - 6); }
    ctx.fillStyle = C.ink; ctx.font = "600 30px sans-serif"; ctx.fillText(String(label).slice(0, 34), 60, y);
    ctx.fillStyle = C.muted; ctx.font = "400 22px sans-serif"; if (note) ctx.fillText(String(note).slice(0, 50), 60, y + 22);
    ctx.fillStyle = dir === "up" ? C.up : dir === "down" ? C.down : C.emerald;
    ctx.font = "700 34px sans-serif"; const vw = ctx.measureText(value).width; ctx.fillText(value, w - 60 - vw, y + 6);
  });
  ctx.fillStyle = C.muted; ctx.font = "400 22px sans-serif";
  ctx.fillText(`Generated ${new Date().toLocaleString()} · Prices are guides — confirm with traders.`, 60, h - 50);
  return c;
}

export function shareButton(getReport) {
  return el("button", { class: "button button-outline button-sm", type: "button", onclick: () => openShare(getReport()) }, [icon("share-nodes"), " Share report"]);
}

function openShare(report) {
  const canvas = renderReport(report);
  const url = canvas.toDataURL("image/png");
  const text = `${report.title} — ${report.subtitle}\n${report.rows.map((r) => `• ${r[0]}: ${r[1]}`).join("\n")}\nvia DealzInfo`;
  const close = () => overlay.remove();
  const overlay = el("div", { class: "search-overlay", role: "dialog", "aria-modal": "true", "aria-label": "Share report" }, [
    el("div", { class: "card stack share-card" }, [
      el("div", { class: "row row-between" }, [el("h2", {}, [icon("share-nodes"), " Share report"]), el("button", { class: "icon-button", type: "button", "aria-label": "Close", onclick: close }, [icon("xmark")])]),
      el("img", { src: url, alt: `Report image: ${report.title}`, class: "share-preview" }),
      el("div", { class: "chip-row" }, [
        el("a", { class: "button button-gold button-sm", href: url, download: `dealzinfo-${Date.now()}.png` }, [icon("download"), " Download image"]),
        el("button", { class: "button button-outline button-sm", type: "button", onclick: () => nativeShare(canvas, report, text) }, [icon("whatsapp", "fab"), " Send on WhatsApp"]),
        el("button", { class: "button button-outline button-sm", type: "button", onclick: () => printReport(report) }, [icon("file-pdf"), " Print / save PDF"]),
      ]),
    ]),
  ]);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
  overlay.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  document.body.append(overlay);
}

function nativeShare(canvas, report, text) {
  canvas.toBlob(async (blob) => {
    const file = blob && new File([blob], "dealzinfo-report.png", { type: "image/png" });
    if (file && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: report.title, text }); return; } catch { /* cancelled */ }
    }
    window.open(whatsappShare(text), "_blank", "noopener");
    toast("Opening WhatsApp with the report text");
  });
}

function printReport(report) {
  const win = window.open("", "_blank");
  if (!win) { toast("Allow pop-ups to print the report", "error"); return; }
  const rows = report.rows.map((r) => `<tr><td>${esc(r[0])}<br><small>${esc(r[2] || "")}</small></td><td style="text-align:right"><b>${esc(r[1])}</b></td></tr>`).join("");
  win.document.write(`<!doctype html><title>${esc(report.title)}</title><style>body{font-family:sans-serif;color:#1d2a25;margin:32px}h1{font-family:Georgia,serif;color:#0b4d3b;margin:0}p{color:#5c6b64}.bar{height:6px;background:#d4a82a;margin:12px 0 20px}table{width:100%;border-collapse:collapse}td{padding:10px;border-bottom:1px solid #e6dfc9}small{color:#5c6b64}</style><p>DealzInfo · Yola Market Pulse</p><h1>${esc(report.title)}</h1><p>${esc(report.subtitle)}</p><div class="bar"></div><table>${rows}</table><p><small>Generated ${new Date().toLocaleString()}. Prices are guides — confirm with traders.</small></p><script>onload=()=>print()<\/script>`);
  win.document.close();
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
