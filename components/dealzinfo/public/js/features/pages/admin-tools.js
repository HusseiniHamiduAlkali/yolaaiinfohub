// Admin tools (3, 6, 9, 17, 21, 33, street rates). Every call is checked by the
// Hub server's admin guard; this page only shows what the server allows.
import { el, emptyBox, icon, section, stars, toast } from "../kit.js";
import { request } from "../data.js";
import { CURRENCIES, DAY_NAMES, DEFAULT_FARES, MARKET_DAYS } from "../catalog.js";

const TABS = [["analytics", "Analytics", "chart-pie"], ["reviews", "Reviews", "star"], ["claims", "Claims", "id-badge"], ["edits", "Owner edits", "pen-to-square"], ["photos", "Photo reports", "camera"], ["rates", "Street rates", "coins"], ["fares", "Fares", "motorcycle"], ["calendar", "Calendar", "calendar-days"]];

const decide = (path, id, status, after) => async () => {
  try { const r = await request(`/admin/${path}/${id}`, { method: "PATCH", body: { status } }); toast(status === "approved" ? "Approved" : "Rejected"); after?.(r); }
  catch (e) { toast(e.message, "error"); }
};
const actions = (path, row, reload, after) => row.status === "pending" ? el("div", { class: "chip-row" }, [
  el("button", { class: "button button-gold button-sm", type: "button", onclick: decide(path, row.id, "approved", (r) => { after?.(r); reload(); }) }, [icon("check"), " Approve"]),
  el("button", { class: "button button-outline button-sm", type: "button", onclick: decide(path, row.id, "rejected", reload) }, [icon("xmark"), " Reject"]),
]) : el("span", { class: `badge ${row.status === "approved" ? "badge-down" : "badge-warn"}`, text: row.status });

const bar = (label, n, max) => el("div", { class: "bar-row" }, [el("span", { class: "small grow", text: label }), el("span", { class: "bar", style: `--w:${Math.round((n / (max || 1)) * 100)}%` }), el("strong", { class: "small", text: String(n) })]);

const views = {
  async analytics(box) {
    const a = await request("/admin/analytics");
    const maxV = Math.max(...a.views.map((v) => v.n), 1);
    box.append(
      el("div", { class: "grid grid-4" }, [["Reviews waiting", a.pending.reviews, "star"], ["Claims waiting", a.pending.claims, "id-badge"], ["Owner edits waiting", a.pending.ownerEdits, "pen-to-square"], ["Page views (30 days)", a.views.reduce((s, v) => s + v.n, 0), "eye"]].map(([l, v, ic]) => el("div", { class: "card stat" }, [el("p", { class: "label" }, [icon(ic), ` ${l}`]), el("p", { class: "value", text: String(v) })]))),
      el("div", { class: "grid grid-2" }, [
        el("div", { class: "card stack-sm" }, [el("h3", {}, [icon("chart-column"), " Views per day"]), el("div", { class: "spark-bars" }, a.views.map((v) => el("span", { title: `${v._id}: ${v.n}`, style: `--h:${Math.round((v.n / maxV) * 100)}%` })))]),
        el("div", { class: "card stack-sm" }, [el("h3", {}, [icon("magnifying-glass"), " Popular searches"]), ...(a.searches.length ? a.searches.map((s) => bar(s._id, s.n, a.searches[0].n)) : [el("p", { class: "small muted", text: "No searches yet" })])]),
        el("div", { class: "card stack-sm" }, [el("h3", {}, [icon("file"), " Most visited pages"]), ...a.pages.map((s) => bar(s._id, s.n, a.pages[0]?.n))]),
        el("div", { class: "card stack-sm" }, [el("h3", {}, [icon("users"), " Top contributors"]), ...a.contributors.map((s) => bar(s._id, s.n, a.contributors[0]?.n))]),
        el("div", { class: "card stack-sm" }, [el("h3", {}, [icon("inbox"), " Submissions by status"]), ...a.submissions.map((s) => bar(s._id, s.n, Math.max(...a.submissions.map((x) => x.n))))]),
      ]),
    );
  },
  async reviews(box, reload) {
    const rows = await request("/admin/reviews");
    box.append(...(rows.length ? rows.map((r) => el("article", { class: "card stack-sm" }, [el("div", { class: "row row-between" }, [el("strong", { text: `${r.name} → ${r.businessId}` }), stars(r.rating)]), el("p", { class: "small", text: r.comment }), actions("reviews", r, reload)])) : [emptyBox("No reviews yet")]));
  },
  async claims(box, reload) {
    const rows = await request("/admin/claims");
    box.append(...(rows.length ? rows.map((c) => el("article", { class: "card stack-sm" }, [el("strong", { text: `${c.name} claims ${c.businessId}` }), el("p", { class: "small" }, [icon("phone"), ` ${c.phone}`]), c.proof && el("p", { class: "small muted", text: c.proof }),
      actions("claims", c, reload, (r) => r.ownerCode && window.alert(`Owner code for ${c.name}: ${r.ownerCode}\n\nGive this code to the owner by phone. They use it on the business page to send updates.`))])) : [emptyBox("No claims yet")]));
  },
  async edits(box, reload) {
    const rows = await request("/admin/owner-edits");
    box.append(...(rows.length ? rows.map((e) => el("article", { class: "card stack-sm" }, [el("strong", { text: `Update for ${e.businessId}` }), el("dl", { class: "kv" }, Object.entries(e.changes || {}).flatMap(([k, v]) => [el("dt", { text: k }), el("dd", { text: String(v) })])), actions("owner-edits", e, reload)])) : [emptyBox("No owner edits yet")]));
  },
  async photos(box) {
    const rows = await request("/admin/photo-submissions");
    box.append(el("p", { class: "small muted" }, [icon("circle-info"), " Approve or reject these in the main DealzInfo admin submissions list."]), ...(rows.length ? rows.map((s) => el("article", { class: "card stack-sm" }, [el("strong", { text: `${s.payload?.commodityId} at ${s.payload?.marketId}: ₦${s.payload?.price} / ${s.payload?.unit}` }), el("p", { class: "tiny muted", text: `${s.submittedBy} · ${new Date(s.createdAt).toLocaleString()} · ${s.status}` }), el("div", { class: "photo-previews" }, (s.photos || []).map((p) => el("a", { href: p, target: "_blank", rel: "noopener" }, [el("img", { src: p, alt: "Submitted photo" })])))])) : [emptyBox("No photo reports yet")]));
  },
  async rates(box) {
    const s = await request("/admin/settings");
    const current = Object.fromEntries((s.streetRates || []).map((r) => [r.code, r.rate]));
    const inputs = CURRENCIES.filter((c) => c.code !== "NGN").map((c) => [c.code, el("input", { class: "input", type: "number", min: "0", step: "any", value: current[c.code] ?? "", placeholder: "Not set", "aria-label": `Naira per 1 ${c.code}` })]);
    box.append(el("div", { class: "card stack" }, [
      el("p", { class: "small muted", text: "Enter how many naira BDC traders in Yola give for 1 unit of each currency. Leave blank to hide." }),
      el("div", { class: "grid grid-3" }, inputs.map(([code, input]) => el("label", { class: "stack-sm" }, [el("span", { class: "small strong", text: `${CURRENCIES.find((c) => c.code === code).flag} ₦ per 1 ${code}` }), input]))),
      el("button", { class: "button button-gold", type: "button", onclick: async () => {
        const streetRates = inputs.filter(([, i]) => Number(i.value) > 0).map(([code, i]) => ({ code, rate: Number(i.value) }));
        try { await request("/admin/settings", { method: "PUT", body: { streetRates } }); toast("Street rates saved"); } catch (e) { toast(e.message, "error"); }
      } }, [icon("floppy-disk"), " Save street rates"]),
    ]));
  },
  async fares(box) {
    const s = await request("/admin/settings");
    const f = { ...DEFAULT_FARES, ...(s.farePerKm || {}) };
    const inputs = Object.keys(DEFAULT_FARES).map((k) => [k, el("input", { class: "input", type: "number", min: "0", value: f[k] })]);
    box.append(el("div", { class: "card stack" }, [
      el("p", { class: "small muted", text: "Naira per km, one way. Used for the transport-aware basket comparison." }),
      el("div", { class: "grid grid-4" }, inputs.map(([k, i]) => el("label", { class: "stack-sm" }, [el("span", { class: "small strong", text: k }), i]))),
      el("button", { class: "button button-gold", type: "button", onclick: async () => {
        try { await request("/admin/settings", { method: "PUT", body: { farePerKm: Object.fromEntries(inputs.map(([k, i]) => [k, Number(i.value) || 0])) } }); toast("Fares saved"); } catch (e) { toast(e.message, "error"); }
      } }, [icon("floppy-disk"), " Save fares"]),
    ]));
  },
  async calendar(box, reload) {
    const [s, cal] = await Promise.all([request("/admin/settings"), request("/calendar")]);
    const days = { ...MARKET_DAYS, ...(s.marketDays || {}) };
    const rows = Object.entries(days).map(([id, h]) => {
      const checks = DAY_NAMES.map((d, i) => el("label", { class: "check tiny" }, [el("input", { type: "checkbox", checked: h.days.includes(i) || undefined, "data-day": i }), d.slice(0, 3)]));
      const open = el("input", { class: "input", type: "time", value: h.open }), close = el("input", { class: "input", type: "time", value: h.close });
      const busy = el("input", { class: "input", value: h.busy || "", placeholder: "Busy times" });
      const big = el("select", { class: "input" }, [el("option", { value: "", text: "No big day" }), ...DAY_NAMES.map((d, i) => el("option", { value: i, text: d, selected: h.bigDay === i || undefined }))]);
      return { id, read: () => ({ days: checks.map((c) => c.querySelector("input")).filter((c) => c.checked).map((c) => Number(c.dataset.day)), open: open.value, close: close.value, busy: busy.value, bigDay: big.value === "" ? null : Number(big.value) }), node: el("div", { class: "card stack-sm" }, [el("strong", { text: id }), el("div", { class: "chip-row" }, checks), el("div", { class: "row" }, [open, close, big]), busy]) };
    });
    const title = el("input", { class: "input", placeholder: "Event title" }), date = el("input", { class: "input", type: "date" }), note = el("input", { class: "input", placeholder: "Note (optional)" });
    box.append(...rows.map((r) => r.node),
      el("button", { class: "button button-gold", type: "button", onclick: async () => { try { await request("/admin/settings", { method: "PUT", body: { marketDays: Object.fromEntries(rows.map((r) => [r.id, r.read()])) } }); toast("Market days saved"); } catch (e) { toast(e.message, "error"); } } }, [icon("floppy-disk"), " Save market days"]),
      el("div", { class: "card stack-sm" }, [el("h3", {}, [icon("champagne-glasses"), " Special events"]),
        ...(cal.events || []).map((e) => el("div", { class: "row row-between" }, [el("span", { class: "small", text: `${e.date} · ${e.title}` }), el("button", { class: "icon-button", type: "button", "aria-label": "Delete event", onclick: async () => { await request(`/admin/events/${e.id}`, { method: "DELETE" }); reload(); } }, [icon("trash-can")])])),
        el("div", { class: "row" }, [title, date, note, el("button", { class: "button button-outline button-sm", type: "button", onclick: async () => { try { await request("/admin/events", { method: "POST", body: { title: title.value, date: date.value, note: note.value || undefined } }); reload(); } catch (e) { toast(e.message, "error"); } } }, [icon("plus"), " Add"])]),
      ]),
    );
  },
};

export default async function adminTools(mount) {
  const tabs = el("div", { class: "tabs", role: "tablist" });
  const box = el("div", { class: "stack" });
  let current = location.hash.slice(1) || "analytics";
  async function show(name) {
    current = name; history.replaceState(null, "", `#${name}`);
    tabs.replaceChildren(...TABS.map(([id, label, ic]) => el("button", { class: `tab${id === name ? " is-active" : ""}`, role: "tab", "aria-selected": String(id === name), type: "button", onclick: () => show(id) }, [icon(ic), ` ${label}`])));
    box.replaceChildren(el("div", { class: "skeleton", style: "height:120px" }));
    try { const frag = el("div", { class: "stack" }); await views[name](frag, () => show(current)); box.replaceChildren(frag); }
    catch (e) {
      box.replaceChildren(el("div", { class: "notice notice-error" }, [icon("lock"), e.status === 401 || e.status === 403 ? " Please sign in to the Yola AI Info Hub with an administrator account, then reload this page." : ` ${e.message || "Couldn't load — the server may be offline."}`]));
    }
  }
  mount.append(section("Admin tools", "user-shield", [tabs, box], { sub: "Moderate reviews, claims and owner updates; set street rates, fares and market days; see usage." }));
  show(current);
}
