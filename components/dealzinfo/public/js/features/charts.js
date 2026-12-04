// Hand-drawn canvas line chart with tap/hover tooltip (13). No library needed.
import { el } from "./kit.js";
import { formatNaira } from "../shared/format.js";

const css = (name, fb) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fb;

export function lineChart(points, { height = 260, label = "Price" } = {}) {
  const wrap = el("div", { class: "chart-wrap" });
  const canvas = el("canvas", { role: "img", "aria-label": `${label} chart` });
  const tip = el("div", { class: "chart-tip", hidden: true });
  wrap.append(canvas, tip);
  if (!points.length) return wrap;

  const prices = points.map((p) => p.price);
  const min = Math.min(...prices), max = Math.max(...prices);
  const avg = prices.reduce((a, b) => a + b, 0) / prices.length;
  const up = prices.at(-1) >= prices[0];
  let coords = [];

  function draw() {
    const w = wrap.clientWidth || 600;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = w * dpr; canvas.height = height * dpr;
    canvas.style.width = `${w}px`; canvas.style.height = `${height}px`;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    const pad = { l: 8, r: 8, t: 16, b: 24 };
    const lo = min * 0.97, hi = max * 1.03 || 1;
    const x = (i) => pad.l + (i / Math.max(points.length - 1, 1)) * (w - pad.l - pad.r);
    const y = (v) => pad.t + (1 - (v - lo) / (hi - lo || 1)) * (height - pad.t - pad.b);
    coords = points.map((p, i) => [x(i), y(p.price)]);
    const line = up ? "#b23a2b" : "#1f8a4c";
    const muted = css("--dz-muted", "#6b756f");

    ctx.setLineDash([4, 4]); ctx.lineWidth = 1; ctx.font = "11px sans-serif";
    for (const [v, t] of [[max, "max"], [avg, "avg"], [min, "min"]]) {
      ctx.strokeStyle = muted; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.moveTo(pad.l, y(v)); ctx.lineTo(w - pad.r, y(v)); ctx.stroke();
      ctx.globalAlpha = 0.9; ctx.fillStyle = muted; ctx.fillText(`${t} ${formatNaira(v)}`, pad.l + 2, y(v) - 3);
    }
    ctx.setLineDash([]); ctx.globalAlpha = 1;
    const grad = ctx.createLinearGradient(0, pad.t, 0, height);
    grad.addColorStop(0, `${line}55`); grad.addColorStop(1, `${line}00`);
    ctx.beginPath(); coords.forEach(([cx, cy], i) => (i ? ctx.lineTo(cx, cy) : ctx.moveTo(cx, cy)));
    ctx.lineTo(coords.at(-1)[0], height - pad.b); ctx.lineTo(coords[0][0], height - pad.b); ctx.closePath();
    ctx.fillStyle = grad; ctx.fill();
    ctx.beginPath(); coords.forEach(([cx, cy], i) => (i ? ctx.lineTo(cx, cy) : ctx.moveTo(cx, cy)));
    ctx.strokeStyle = line; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = muted;
    ctx.fillText(points[0].date, pad.l, height - 6);
    const last = points.at(-1).date; ctx.fillText(last, w - pad.r - ctx.measureText(last).width, height - 6);
  }

  function showTip(clientX) {
    const rect = canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    let best = 0;
    coords.forEach(([cx], i) => { if (Math.abs(cx - px) < Math.abs(coords[best][0] - px)) best = i; });
    const p = points[best];
    tip.hidden = false;
    tip.textContent = `${p.date} · ${formatNaira(p.price)}`;
    tip.style.left = `${Math.min(Math.max(coords[best][0] - 60, 0), rect.width - 150)}px`;
    tip.style.top = `${Math.max(coords[best][1] - 40, 0)}px`;
  }
  canvas.addEventListener("pointermove", (e) => showTip(e.clientX));
  canvas.addEventListener("pointerdown", (e) => showTip(e.clientX));
  canvas.addEventListener("pointerleave", () => { tip.hidden = true; });
  new ResizeObserver(draw).observe(wrap);
  requestAnimationFrame(draw);
  return wrap;
}

/** Tiny sparkline for the converter rate history. */
export function sparkline(values, { width = 120, height = 32 } = {}) {
  const c = el("canvas", { width: width * 2, height: height * 2, style: `width:${width}px;height:${height}px`, "aria-hidden": "true" });
  if (values.length < 2) return c;
  const ctx = c.getContext("2d"); ctx.scale(2, 2);
  const lo = Math.min(...values), hi = Math.max(...values);
  ctx.beginPath();
  values.forEach((v, i) => {
    const x = (i / (values.length - 1)) * width;
    const y = height - 3 - ((v - lo) / (hi - lo || 1)) * (height - 6);
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  });
  ctx.strokeStyle = "#c9a227"; ctx.lineWidth = 1.6; ctx.stroke();
  return c;
}
