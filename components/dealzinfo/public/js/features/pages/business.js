// Single business: hours (19), reviews (17), claim (21), owner edits (21), save (22).
import { el, emptyBox, icon, section, stars, toast } from "../kit.js";
import { loadData, request } from "../data.js";
import { DAY_NAMES, openStatus } from "../catalog.js";
import { contactRow, saveButton, verifiedBadge } from "./businesses.js";

function form(fields, submitLabel, onSubmit) {
  const f = el("form", { class: "stack-sm", novalidate: true });
  for (const [name, label, type = "text", extra = {}] of fields) {
    const { options, ...attrs } = extra;
    const input = type === "textarea" ? el("textarea", { class: "input", name, rows: 3, ...attrs })
      : type === "select" ? el("select", { class: "input", name }, options.map(([v, t]) => el("option", { value: v, text: t })))
      : el("input", { class: "input", name, type, ...attrs });
    f.append(el("label", { class: "stack-sm" }, [el("span", { class: "small strong", text: label }), input]));
  }
  const btn = el("button", { class: "button button-gold", type: "submit" }, [icon("paper-plane"), ` ${submitLabel}`]);
  f.append(btn);
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    btn.disabled = true;
    try { await onSubmit(Object.fromEntries(new FormData(f))); f.reset(); }
    catch (err) { toast(err.message || "Couldn't send — check your connection", "error"); }
    finally { btn.disabled = false; }
  });
  return f;
}

export default async function business(mount) {
  const id = new URLSearchParams(location.search).get("id");
  const { data } = await loadData();
  const b = (data.businesses || []).find((x) => x.id === id);
  if (!b) { mount.append(emptyBox("Choose a business", "Open a business from the directory to see its hours, reviews and contacts.", { href: "/dealzinfo/businesses.html", label: "Go to directory" })); return; }
  const st = openStatus(b.hours);

  mount.append(el("section", { class: "card stack" }, [
    el("div", { class: "card-head" }, [el("div", {}, [el("h2", { text: b.name }), el("p", { class: "small muted", text: `${b.category} · ${b.area}` })]), saveButton("businesses", b.id, b.name)]),
    el("div", { class: "chip-row" }, [verifiedBadge(b), el("span", { class: `badge ${st.open ? "badge-down" : "badge-warn"}` }, [icon("clock"), ` ${st.text}`])]),
    b.description && el("p", { text: b.description }),
    b.hours?.days && el("ul", { class: "hours-list" }, DAY_NAMES.map((d, i) => el("li", { class: i === new Date().getDay() ? "is-today" : "" }, [el("span", { text: d }), el("span", { text: b.hours.days.includes(i) ? `${b.hours.open} – ${b.hours.close}` : "Closed" })]))),
    contactRow(b),
  ]));

  const list = el("div", { class: "stack-sm" }, [el("div", { class: "skeleton" })]);
  async function loadReviews() {
    try {
      const r = await request(`/reviews?businessId=${encodeURIComponent(id)}`);
      list.replaceChildren(
        r.count ? el("p", {}, [stars(r.avg), ` ${r.avg.toFixed(1)} from ${r.count} review${r.count === 1 ? "" : "s"}`]) : el("p", { class: "small muted", text: "No reviews yet — be the first." }),
        ...r.items.map((v) => el("article", { class: "card review" }, [el("div", { class: "row row-between" }, [el("strong", { text: v.name }), stars(v.rating)]), el("p", { class: "small", text: v.comment }), el("p", { class: "tiny muted", text: new Date(v.createdAt).toLocaleDateString() })])),
      );
    } catch { list.replaceChildren(el("p", { class: "small muted", text: "Reviews will appear when you're online." })); }
  }
  mount.append(section("Ratings & reviews", "star", [list, el("details", { class: "card" }, [el("summary", {}, [icon("pen"), " Write a review"]),
    form([["name", "Your name", "text", { required: true, maxlength: 80 }], ["rating", "Rating", "select", { options: [["5", "★★★★★ Excellent"], ["4", "★★★★ Good"], ["3", "★★★ OK"], ["2", "★★ Poor"], ["1", "★ Bad"]] }], ["comment", "Your experience", "textarea", { required: true, maxlength: 600 }]], "Send review", async (v) => {
      await request("/reviews", { method: "POST", body: { businessId: id, ...v, rating: Number(v.rating) } });
      toast("Thanks! Your review will show after a quick check.");
    })])]));
  loadReviews();

  mount.append(section("Is this your business?", "id-badge", [
    el("details", { class: "card" }, [el("summary", {}, [icon("hand"), " Claim this listing"]),
      el("p", { class: "small muted", text: "Our admin will call you to confirm. Once approved you get an owner code to send updates." }),
      form([["name", "Your full name", "text", { required: true }], ["phone", "Phone number", "tel", { required: true }], ["proof", "How can we confirm you own it?", "textarea", { placeholder: "e.g. CAC number, shop location, who to ask" }]], "Send claim", async (v) => {
        const r = await request("/claims", { method: "POST", body: { businessId: id, ...v } });
        toast(`Claim sent — reference ${r.reference}`);
      })]),
    el("details", { class: "card" }, [el("summary", {}, [icon("key"), " I have an owner code — update my details"]),
      el("p", { class: "small muted", text: "Changes are checked by our admin before they go live." }),
      form([["code", "Owner code", "text", { required: true, autocomplete: "off" }], ["phone", "New phone", "tel"], ["whatsapp", "New WhatsApp", "tel"], ["openingHours", "Opening hours (e.g. Mon–Sat 8:00–18:00)"], ["products", "Products / services (comma separated)"], ["description", "Description", "textarea"]], "Send update", async (v) => {
        const { code, ...changes } = v;
        for (const k of Object.keys(changes)) if (!changes[k]) delete changes[k];
        if (!Object.keys(changes).length) throw new Error("Fill in at least one field to change");
        await request("/owner/edits", { method: "POST", body: { businessId: id, code, changes } });
        toast("Update sent for approval");
      })]),
  ]));
}
