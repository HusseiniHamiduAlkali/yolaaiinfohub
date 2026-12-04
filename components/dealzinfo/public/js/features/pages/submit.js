// Price report with photos (3): resized in the browser, reviewed by admin.
import { el, icon, section, toast } from "../kit.js";
import { loadData, request } from "../data.js";

async function resize(file, max = 1024) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.72);
  } finally { URL.revokeObjectURL(url); }
}

const field = (ic, label, input) => el("label", { class: "stack-sm" }, [el("span", { class: "small strong" }, [icon(ic), ` ${label}`]), input]);

export default async function submit(mount) {
  const { data } = await loadData();
  const opt = (rows) => rows.map((r) => el("option", { value: r.id, text: r.name }));
  const commodity = el("select", { class: "input", required: true }, opt(data.commodities || []));
  const market = el("select", { class: "input", required: true }, opt(data.markets || []));
  const unit = el("input", { class: "input", value: (data.commodities || [])[0]?.defaultUnit || "kg", required: true });
  commodity.addEventListener("change", () => { unit.value = (data.commodities || []).find((c) => c.id === commodity.value)?.defaultUnit || "kg"; });
  const price = el("input", { class: "input", type: "number", min: "1", required: true, inputmode: "numeric" });
  const who = el("input", { class: "input", required: true, maxlength: 120 });
  const contact = el("input", { class: "input", maxlength: 120 });
  const note = el("textarea", { class: "input", rows: 2, maxlength: 600 });
  const files = el("input", { type: "file", accept: "image/*", multiple: true, class: "input" });
  const previews = el("div", { class: "photo-previews" });
  let photos = [];
  files.addEventListener("change", async () => {
    photos = [];
    previews.replaceChildren();
    for (const f of [...files.files].slice(0, 2)) {
      if (!f.type.startsWith("image/")) continue;
      const d = await resize(f);
      photos.push(d);
      previews.append(el("img", { src: d, alt: "Selected photo preview" }));
    }
    if (files.files.length > 2) toast("Only the first 2 photos will be sent");
  });
  const btn = el("button", { class: "button button-gold", type: "submit" }, [icon("paper-plane"), " Send price report"]);
  const result = el("div", { "aria-live": "polite" });
  const f = el("form", { class: "card stack", novalidate: true }, [
    el("div", { class: "grid grid-2" }, [
      field("basket-shopping", "Item", commodity), field("store", "Market", market),
      field("naira-sign", "Price (₦)", price), field("scale-balanced", "Unit", unit),
      field("user", "Your name", who), field("phone", "Phone or email (optional)", contact),
    ]),
    field("camera", "Receipt or stall photo (up to 2, optional)", files),
    previews,
    field("note-sticky", "Note (optional)", note),
    btn, result,
  ]);
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (who.value.trim().length < 2 || !(Number(price.value) > 0)) { toast("Add your name and a price", "error"); return; }
    btn.disabled = true;
    try {
      const r = await request("/submissions/photo", { method: "POST", body: { submittedBy: who.value, contact: contact.value || undefined, note: note.value || undefined, payload: { commodityId: commodity.value, marketId: market.value, unit: unit.value, price: Number(price.value) }, photos } });
      result.replaceChildren(el("div", { class: "notice notice-success" }, [icon("circle-check"), ` Thank you! Reference ${r.reference}. We'll check it before publishing.`]));
      f.reset(); previews.replaceChildren(); photos = [];
    } catch (err) {
      result.replaceChildren(el("div", { class: "notice notice-error" }, [icon("triangle-exclamation"), ` ${err.status ? err.message : "Couldn't send — check your connection and try again."}`]));
    } finally { btn.disabled = false; }
  });
  mount.append(section("Report a price with a photo", "camera", f, { sub: "A photo of the receipt or the stall helps us verify faster." }));
}
