import { api } from "../dealzinfo/public/js/api.js";
import { formatDateTime, formatNaira } from "../dealzinfo/public/js/shared/format.js";
import { $, clear, el, emptyState, toast } from "../dealzinfo/public/js/ui.js";
import { DEALZ_COMMODITIES } from "../dealzinfo/public/js/market-information.js";

const app = $("#app");
const status = $("#admin-status");
let user = null;
let ref = { categories: [], commodities: [], markets: [], marketCommodities: [], prices: [], currentPrices: [] };
let tab = "submissions";
let selectedPriceMarketId = "";

const TABS = [
  ["submissions", "Submissions"],
  ["prices", "Prices"],
  ["markets", "Markets"],
  ["catalogue", "Catalogue"],
  ["availability", "Availability"],
  ["businesses", "Businesses"],
  ["featured", "Featured"],
  ["announcements", "Announcements"],
];

const btn = (label, onclick, cls = "button-outline") => el("button", { class: `button button-sm ${cls}`, type: "button", text: label, onclick });
const input = (name, label, attrs = {}) => el("label", { class: "dealz-admin-field", for: `a-${name}` }, [label, el("input", { id: `a-${name}`, name, type: "text", ...attrs })]);
const selectField = (name, label, options) => el("label", { class: "dealz-admin-field", for: `a-${name}` }, [label, el("select", { id: `a-${name}`, name }, options.map(([v, l]) => el("option", { value: v, text: l })))]);
const checkboxField = (name, label, checked = false) => el("label", { class: "dealz-admin-featured" }, [el("input", { id: `a-${name}`, name, type: "checkbox", checked: checked || undefined }), label]);

function setStatus(message, type = "") {
  status.textContent = message;
  status.className = `status ${type}`.trim();
}

async function run(action, success) {
  setStatus("Saving your changes…");
  try {
    await action();
  } catch (error) {
    const message = error.status === 401
      ? "Your admin session may have expired. Sign in again, then retry."
      : error.status === 403
        ? "Your account does not have permission to make that change."
        : error.status >= 500
          ? "The DealzInfo service could not save your changes right now. Please try again shortly."
          : error instanceof TypeError
            ? "Could not connect to the DealzInfo service. Check your connection and retry."
            : error.message || "Unable to save your changes. Please try again.";
    setStatus(message, "error");
    toast(message, "error");
    if (error.status === 401) init();
    return;
  }

  const message = success || "Changes saved successfully.";
  setStatus(message, "success");
  toast(message);
  try {
    await renderDashboard();
  } catch (error) {
    const refreshMessage = message + " However, the page could not refresh. Reload it to confirm the latest information.";
    setStatus(refreshMessage, "error");
    toast(refreshMessage, "error");
  }
}

/* --------------------------------- login ---------------------------------- */

function renderLogin() {
  clear(app);
  app.append(el("section", { class: "panel dealz-admin-record" }, [
    el("h2", { text: "Administrator sign-in required" }),
    el("p", { text: "Sign in with your existing Yola AI Info Hub administrator account. DealzInfo does not have a separate login." }),
    el("a", { class: "button", href: "/pages/auth.html#signin", text: "Sign in to Yola AI Info Hub" }),
  ]));
}

function renderAccessDenied() {
  clear(app);
  app.append(el("section", { class: "panel dealz-admin-record" }, [
    el("h2", { text: "Administrator access required" }),
    el("p", { text: `You are signed in as ${user.name || user.username}, but this account does not have administrator access.` }),
    el("a", { class: "button button-outline", href: "/pages/auth.html#signin", text: "Switch account" }),
  ]));
}

/* ------------------------------- dashboard -------------------------------- */

async function renderDashboard() {
  clear(app);
  ref = await api.admin.catalog();
  const tabs = el("div", { class: "dealz-admin-tabs", role: "tablist", "aria-label": "DealzInfo administration" });
  TABS.forEach(([key, label]) =>
    tabs.append(el("button", {
      class: "dealz-admin-tab",
      role: "tab",
      "aria-selected": String(key === tab),
      text: label,
      onclick: async () => {
        tab = key;
        try {
          await renderDashboard();
        } catch (error) {
          setStatus(error.message, "error");
        }
      },
    })),
  );
  app.append(
    el("div", { class: "panel panel-heading dealz-admin-toolbar" }, [
      el("p", { text: `Signed in as ${user.name || user.username} (${user.role})` }),
      btn("Sign out", async () => { await api.auth.logout(); user = null; renderLogin(); }),
    ]),
    el("div", { class: "dealz-admin-stats", id: "admin-stats" }),
    tabs,
    el("div", { id: "panel", class: "dealz-admin-panels" }),
  );
  const o = await api.admin.overview();
  const stat = (l, v) => el("article", { class: "dealz-admin-stat" }, [el("span", { text: l }), el("strong", { text: String(v) })]);
  $("#admin-stats").append(stat("Pending submissions", o.pending), stat("Price records", o.stats.records), stat("Markets", o.stats.markets), stat("Unapproved businesses", o.unapprovedBusinesses));
  await renderTab();
}

async function renderTab() {
  const panel = clear($("#panel"));
  if (!panel) return;
  const name = (list, id) => list.find((x) => x.id === id)?.name ?? id;

  if (tab === "submissions") {
    const subs = await api.admin.submissions();
    if (!subs.length) return panel.append(emptyState("No submissions yet"));
    for (const s of subs) {
      const p = s.payload ?? {};
      const summary =
        s.kind === "price" ? `${name(ref.commodities, p.commodityId)} at ${name(ref.markets, p.marketId)}: ${formatNaira(p.price)} / ${p.unit}` : s.kind === "business" ? `${p.name} (${p.category ?? "Other"})` : s.note;
      const note = el("input", { class: "dealz-admin-note", type: "text", placeholder: "Note to contributor (optional)", value: s.moderatorNote ?? "", "aria-label": "Moderator note" });
      const act = (status, label) => btn(label, () => run(() => api.admin.moderate(s.id, { status, moderatorNote: note.value }), `Marked ${status}`), status === "approved" ? "" : status === "rejected" ? "button-danger" : "button-outline");
      panel.append(
        el("article", { class: "panel dealz-admin-record" }, [
          el("div", { class: "dealz-admin-record-head" }, [el("span", { class: "dealz-admin-badge", text: s.kind.toUpperCase() }), el("span", { class: `dealz-admin-badge ${s.status === "pending" ? "is-pending" : ""}`, text: s.status })]),
          el("p", { class: "strong", text: summary }),
          el("p", { class: "small muted", text: `${s.submittedBy}${s.contact ? ` · ${s.contact}` : ""} · ${formatDateTime(s.createdAt)}` }),
          s.note && s.kind !== "correction" && el("p", { class: "small", text: s.note }),
          note,
          el("div", { class: "dealz-admin-actions" }, [act("approved", "Approve"), act("clarification", "Ask for clarification"), act("rejected", "Reject")]),
        ]),
      );
    }
  }

  if (tab === "prices") {
    const activeCommodities = ref.commodities.filter((commodity) => commodity.active !== false);
    const activeMarkets = ref.markets.filter((market) => market.active !== false);
    const board = el("section", { class: "panel dealz-admin-record dealz-price-board-panel" });
    const boardMarket = el("select", { id: "a-price-board-market", "aria-label": "Choose market for commodity price updates" }, [
      ...activeMarkets.map((market) => el("option", { value: market.id, text: market.name })),
    ]);
    const boardCards = el("div", { class: "dealz-price-board" });
    if (activeMarkets.some((market) => market.id === selectedPriceMarketId)) boardMarket.value = selectedPriceMarketId;

    function renderPriceBoard() {
      selectedPriceMarketId = boardMarket.value;
      const market = activeMarkets.find((item) => item.id === selectedPriceMarketId);
      if (!market) {
        boardCards.replaceChildren(emptyState("No active markets are available"));
        return;
      }

      boardCards.replaceChildren(...DEALZ_COMMODITIES.map((listedCommodity) => {
        const commodity = activeCommodities.find((item) => item.id === listedCommodity.id);
        if (!commodity) {
          return el("article", { class: "dealz-price-board-card" }, [
            el("h3", { text: listedCommodity.name }),
            el("p", { class: "small muted", text: "This commodity is not in the active Dealz catalogue yet." }),
          ]);
        }

        const current = (ref.currentPrices || []).find((price) =>
          price.commodityId === commodity.id && price.marketId === market.id);
        const association = ref.marketCommodities.find((row) =>
          row.marketId === market.id && row.commodityId === commodity.id);
        const configuredUnits = association?.units?.length ? association.units : commodity.units || [];
        const units = [...new Set([
          ...configuredUnits,
          commodity.defaultUnit,
          current?.unit,
        ].filter(Boolean))];
        const unit = el("select", { name: "unit", required: true }, units.map((value) => el("option", {
          value,
          text: value,
          selected: value === (current?.unit || commodity.defaultUnit),
        })));
        const priceInput = el("input", {
          name: "price",
          type: "number",
          min: "0.01",
          step: "any",
          required: true,
          value: current?.price ?? "",
          "aria-label": `${listedCommodity.name} price at ${market.name}`,
        });
        const varietyInput = el("input", {
          name: "variety",
          type: "text",
          maxlength: "80",
          value: current?.variety || "",
          placeholder: "Variety (optional)",
          "aria-label": `${listedCommodity.name} variety at ${market.name}`,
        });
        const priceType = el("select", { name: "priceType", "aria-label": `${listedCommodity.name} price type` }, [
          el("option", { value: "retail", text: "Retail", selected: !current || current.priceType !== "wholesale" }),
          el("option", { value: "wholesale", text: "Wholesale", selected: current?.priceType === "wholesale" }),
        ]);
        const form = el("form", { class: "dealz-price-board-form" }, [
          el("label", { class: "dealz-admin-field" }, ["Price (₦)", priceInput]),
          el("label", { class: "dealz-admin-field" }, ["Unit", unit]),
          el("label", { class: "dealz-admin-field" }, ["Price type", priceType]),
          el("label", { class: "dealz-admin-field" }, ["Variety", varietyInput]),
          el("button", { class: "button button-primary", type: "submit", text: "Update price" }),
        ]);
        form.addEventListener("submit", (event) => {
          event.preventDefault();
          const fd = Object.fromEntries(new FormData(form));
          run(() => api.admin.addPrice({
            commodityId: commodity.id,
            marketId: market.id,
            unit: fd.unit,
            price: Number(fd.price),
            priceType: fd.priceType,
            variety: fd.variety,
            source: "Dealz admin price board",
            status: "VERIFIED",
          }), `${listedCommodity.name} price updated at ${market.name}; previous records are retained.`);
        });

        return el("article", { class: "dealz-price-board-card" }, [
          el("div", { class: "dealz-price-board-head" }, [
            el("div", {}, [
              el("h3", { text: listedCommodity.name }),
              el("p", {
                class: "small muted",
                text: current
                  ? `Current verified price: ${formatNaira(current.price)} / ${current.unit} · ${formatDateTime(current.date)}`
                  : "No verified price recorded for this market yet.",
              }),
            ]),
          ]),
          form,
        ]);
      }));
    }

    board.append(
      el("h2", { text: "Update listed commodity prices" }),
      el("p", { class: "small muted", text: "Choose a market, then update any of the ten listed commodities. Each update is saved as a new verified price record; previous records remain in the history." }),
      el("label", { class: "dealz-admin-field", for: "a-price-board-market" }, ["Market", boardMarket]),
      boardCards,
    );
    boardMarket.addEventListener("change", renderPriceBoard);
    renderPriceBoard();

    const unitSelect = el("select", { id: "a-unit", name: "unit", required: true });
    const form = el("form", { class: "panel dealz-admin-form" }, [
      el("h2", { text: "Record a price update" }),
      el("p", { class: "small muted", text: "Each update is appended as a new historical record; older prices are retained." }),
      el("div", { class: "dealz-admin-fields" }, [
        selectField("commodityId", "Commodity", activeCommodities.map((c) => [c.id, c.name])),
        selectField("marketId", "Market", activeMarkets.map((m) => [m.id, m.name])),
        el("label", { class: "dealz-admin-field", for: "a-unit" }, ["Measurement unit", unitSelect]),
        input("price", "Price (₦)", { type: "number", min: "0.01", step: "any", required: true }),
        input("variety", "Variety (optional)", { placeholder: "e.g. White maize" }),
        selectField("priceType", "Price type", [["retail", "Retail"], ["wholesale", "Wholesale"]]),
        selectField("status", "Status", [["VERIFIED", "Verified"], ["PENDING", "Pending"], ["OUTDATED", "Outdated"]]),
        input("source", "Source", { value: "Market survey" }),
        input("date", "Recorded at (optional)", { type: "datetime-local" }),
        input("notes", "Notes (optional)", { maxlength: "600" }),
      ]),
      el("h3", { text: "Livestock details (optional)" }),
      el("div", { class: "dealz-admin-fields" }, [
        input("animalType", "Animal type", { placeholder: "e.g. Cow, ram" }),
        input("breed", "Breed"),
        selectField("sex", "Sex", [["", "Not provided"], ["male", "Male"], ["female", "Female"], ["unknown", "Unknown"]]),
        selectField("ageGroup", "Age group", [["", "Not provided"], ["calf", "Calf"], ["young", "Young"], ["adult", "Adult"], ["old", "Old"]]),
        input("weightKg", "Weight in kg", { type: "number", min: "0.01", step: "any" }),
        input("animalsAvailable", "Number available", { type: "number", min: "0", step: "1" }),
        input("condition", "Health / condition notes", { maxlength: "300" }),
      ]),
      el("div", { class: "form-actions" }, [el("button", { class: "button button-primary", type: "submit", text: "Save price" })]),
    ]);
    function updateUnits() {
      const selected = activeCommodities.find((c) => c.id === $("#a-commodityId", form)?.value);
      const association = ref.marketCommodities.find((row) =>
        row.marketId === $("#a-marketId", form)?.value && row.commodityId === selected?.id);
      const configured = association?.units?.length ? association.units : selected?.units || [];
      const units = [...new Set([...configured, ...(selected?.defaultUnit ? [selected.defaultUnit] : [])])];
      unitSelect.replaceChildren(...units.map((unit) => el("option", { value: unit, text: unit })));
    }
    $("#a-commodityId", form)?.addEventListener("change", updateUnits);
    $("#a-marketId", form)?.addEventListener("change", updateUnits);
    updateUnits();
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(form));
      const livestock = {
        animalType: fd.animalType,
        breed: fd.breed,
        sex: fd.sex || undefined,
        ageGroup: fd.ageGroup || undefined,
        weightKg: fd.weightKg ? Number(fd.weightKg) : undefined,
        animalsAvailable: fd.animalsAvailable === "" ? undefined : Number(fd.animalsAvailable),
        condition: fd.condition,
      };
      run(() => api.admin.addPrice({
        ...fd,
        price: Number(fd.price),
        date: fd.date ? new Date(fd.date).toISOString() : undefined,
        livestock: Object.values(livestock).some((value) => value !== undefined && value !== "") ? livestock : undefined,
      }), "Price update recorded");
    });
    const body = el("tbody");
    ref.prices.slice(0, 30).forEach((p) =>
      body.append(el("tr", {}, [
        el("td", { text: formatDateTime(p.date) }),
        el("td", { text: `${name(ref.commodities, p.commodityId)}${p.variety ? ` · ${p.variety}` : ""}` }),
        el("td", { text: name(ref.markets, p.marketId) }),
        el("td", { class: "num", text: `${formatNaira(p.price)} / ${p.unit}` }),
        el("td", { text: p.priceType || "retail" }),
        el("td", { text: p.status }),
      ])),
    );
    panel.append(board, form, el("h2", { text: "Latest records (history is retained)" }), el("div", { class: "dealz-admin-table-wrap" }, [el("table", {}, [el("thead", {}, [el("tr", {}, ["Date", "Commodity / variety", "Market", "Price / unit", "Price type", "Status"].map((h) => el("th", { scope: "col", text: h })))]), body])]));
  }

  if (tab === "markets") {
    const form = el("form", { class: "panel dealz-admin-form" });
    const fields = el("div", { class: "dealz-admin-fields" }, [
      input("id", "Market ID (leave blank for new)"),
      input("name", "Market name", { required: true }),
      input("area", "Area / locality"),
      input("address", "Address"),
      input("marketType", "Market type"),
      input("openingHours", "Opening hours"),
      input("phone", "Contact phone"),
      input("lat", "Latitude", { type: "number", step: "any" }),
      input("lng", "Longitude", { type: "number", step: "any" }),
      input("categories", "Market categories (comma-separated)"),
      input("specializations", "Specializations (comma-separated)"),
    ]);
    const description = el("textarea", { id: "a-description", name: "description", maxlength: "600", rows: "3" });
    form.append(
      el("h2", { text: "Add or edit a market" }),
      fields,
      el("label", { class: "dealz-admin-field", for: "a-description" }, ["Description", description]),
      el("div", { class: "dealz-admin-actions" }, [
        checkboxField("catalogueManaged", "Include in the five-market commodity catalogue"),
        checkboxField("active", "Active", true),
        el("button", { class: "button button-primary", type: "submit", text: "Save market" }),
        btn("Clear", () => { form.reset(); $("#a-id", form).value = ""; $("#a-active", form).checked = true; }),
      ]),
    );
    function editMarket(market) {
      for (const key of ["id", "name", "area", "address", "marketType", "openingHours", "phone", "lat", "lng"]) {
        const field = $(`#a-${key}`, form);
        if (field) field.value = market[key] ?? "";
      }
      $("#a-categories", form).value = (market.categories || []).join(", ");
      $("#a-specializations", form).value = (market.specializations || []).join(", ");
      $("#a-description", form).value = market.description || "";
      $("#a-catalogueManaged", form).checked = Boolean(market.catalogueManaged);
      $("#a-active", form).checked = market.active !== false;
      form.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const fd = Object.fromEntries(new FormData(form));
      const lat = fd.lat === "" ? undefined : Number(fd.lat);
      const lng = fd.lng === "" ? undefined : Number(fd.lng);
      run(() => api.admin.saveMarket({
        id: fd.id || undefined,
        name: fd.name.trim(),
        area: fd.area,
        address: fd.address,
        marketType: fd.marketType,
        openingHours: fd.openingHours,
        phone: fd.phone,
        lat,
        lng,
        description: fd.description,
        categories: fd.categories.split(",").map((value) => value.trim()).filter(Boolean),
        specializations: fd.specializations.split(",").map((value) => value.trim()).filter(Boolean),
        catalogueManaged: fd.catalogueManaged === "on",
        active: fd.active === "on",
      }), "Market saved");
    });
    panel.append(form, el("h2", { text: "Markets" }));
    ref.markets.forEach((market) => panel.append(el("article", { class: "panel dealz-admin-record" }, [
      el("div", { class: "dealz-admin-record-head" }, [
        el("div", {}, [el("p", { class: "strong", text: market.name }), el("p", { class: "small muted", text: `${market.area || "Location not provided"} · ${market.marketType || "Market"}${market.catalogueManaged ? " · Catalogue market" : ""}` })]),
        el("span", { class: `dealz-admin-badge ${market.active === false ? "is-pending" : ""}`, text: market.active === false ? "Inactive" : "Active" }),
      ]),
      el("div", { class: "dealz-admin-actions" }, [
        btn("Edit", () => editMarket(market)),
        btn(market.active === false ? "Activate" : "Deactivate", () => run(() => api.admin.updateMarket(market.id, { active: market.active === false }), "Market status updated")),
        user.role === "admin" && btn("Delete", () => confirm(`Delete ${market.name}? Markets with price history cannot be deleted.`) && run(() => api.admin.deleteMarket(market.id), "Market deleted"), "button-danger"),
      ]),
    ])));
  }

  if (tab === "catalogue") {
    const categoryOptions = ref.categories.map((category) => [category.id, category.name]);
    const categoryIds = el("select", { id: "a-categoryIds", name: "categoryIds", multiple: true, size: Math.min(Math.max(categoryOptions.length, 2), 6), "aria-label": "All categories for this commodity" },
      categoryOptions.map(([id, label]) => el("option", { value: id, text: label })),
    );
    const form = el("form", { class: "panel dealz-admin-form" });
    form.append(
      el("h2", { text: "Add or edit a catalogue item" }),
      el("div", { class: "dealz-admin-fields" }, [
        input("id", "Commodity ID (leave blank for new)"),
        input("name", "Name", { required: true }),
        input("localName", "Local name (optional)"),
        selectField("categoryId", "Primary category", [["", "Choose a category"], ...categoryOptions]),
        el("label", { class: "dealz-admin-field", for: "a-categoryIds" }, ["Categories (select multiple)", categoryIds]),
        input("subcategory", "Subcategory"),
        input("units", "Measurement units (comma-separated)", { required: true, placeholder: "kg, bag, mudu" }),
        input("defaultUnit", "Default unit", { required: true, placeholder: "kg" }),
        input("variants", "Varieties / variants (comma-separated)"),
        input("aliases", "Search aliases (comma-separated)"),
        input("image", "Image path"),
        input("icon", "Icon name"),
        checkboxField("active", "Active in the public catalogue", true),
      ]),
      el("label", { class: "dealz-admin-field", for: "a-description" }, ["Description", el("textarea", { id: "a-description", name: "description", maxlength: "600", rows: "3" })]),
      el("div", { class: "dealz-admin-actions" }, [
        el("button", { class: "button button-primary", type: "submit", text: "Save catalogue item" }),
        btn("Clear", () => { form.reset(); $("#a-id", form).value = ""; $("#a-active", form).checked = true; categoryIds.selectedIndex = -1; }),
      ]),
    );
    const search = el("input", { type: "search", placeholder: "Search names, aliases, or categories", "aria-label": "Search catalogue" });
    const list = el("div", { class: "stack-md" });
    function editCommodity(commodity) {
      for (const key of ["id", "name", "localName", "subcategory", "defaultUnit", "image", "icon"]) {
        const field = $(`#a-${key}`, form);
        if (field) field.value = commodity[key] ?? "";
      }
      $("#a-categoryId", form).value = commodity.categoryId || commodity.categoryIds?.[0] || "";
      const selectedCategories = new Set(commodity.categoryIds?.length ? commodity.categoryIds : [commodity.categoryId].filter(Boolean));
      [...categoryIds.options].forEach((option) => { option.selected = selectedCategories.has(option.value); });
      $("#a-units", form).value = (commodity.units || []).join(", ");
      $("#a-variants", form).value = (commodity.variants || []).join(", ");
      $("#a-aliases", form).value = (commodity.aliases || []).join(", ");
      $("#a-description", form).value = commodity.description || "";
      $("#a-active", form).checked = commodity.active !== false;
      form.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    function renderCommodities() {
      const query = search.value.trim().toLocaleLowerCase();
      const filtered = ref.commodities.filter((commodity) => {
        const categoryNames = (commodity.categoryIds || [commodity.categoryId]).map((id) => name(ref.categories, id)).join(" ");
        return `${commodity.name} ${commodity.localName || ""} ${(commodity.aliases || []).join(" ")} ${categoryNames}`.toLocaleLowerCase().includes(query);
      });
      list.replaceChildren(...(filtered.length ? filtered.map((commodity) => el("article", { class: "panel dealz-admin-record" }, [
        el("div", { class: "dealz-admin-record-head" }, [
          el("div", {}, [
            el("p", { class: "strong", text: `${commodity.name}${commodity.localName ? ` · ${commodity.localName}` : ""}` }),
            el("p", { class: "small muted", text: `${name(ref.categories, commodity.categoryId)} · ${(commodity.units || []).join(", ")} · ${commodity.active === false ? "Inactive" : "Active"}` }),
          ]),
        ]),
        el("div", { class: "dealz-admin-actions" }, [
          btn("Edit", () => editCommodity(commodity)),
          btn(commodity.active === false ? "Activate" : "Deactivate", () => run(() => api.admin.updateCommodity(commodity.id, { active: commodity.active === false }), "Catalogue status updated")),
        ]),
      ])) : [emptyState("No catalogue items match that search")]));
    }
    search.addEventListener("input", renderCommodities);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const fd = Object.fromEntries(new FormData(form));
      const units = [...new Set(fd.units.split(",").map((value) => value.trim()).filter(Boolean))];
      const selectedCategories = [...new Set([...Array.from(categoryIds.selectedOptions, (option) => option.value), fd.categoryId].filter(Boolean))];
      run(() => api.admin.saveCommodity({
        id: fd.id || undefined,
        name: fd.name.trim(),
        englishName: fd.name.trim(),
        localName: fd.localName,
        category: name(ref.categories, fd.categoryId),
        categoryId: fd.categoryId,
        categoryIds: selectedCategories,
        subcategory: fd.subcategory,
        description: fd.description,
        units,
        defaultUnit: fd.defaultUnit.trim(),
        variants: fd.variants.split(",").map((value) => value.trim()).filter(Boolean),
        aliases: fd.aliases.split(",").map((value) => value.trim()).filter(Boolean),
        image: fd.image,
        icon: fd.icon,
        active: fd.active === "on",
      }), "Catalogue item saved");
    });
    panel.append(form, el("h2", { text: "Catalogue" }), el("label", { class: "dealz-admin-field" }, ["Search catalogue", search]), list);
    renderCommodities();
  }

  if (tab === "availability") {
    const activeMarkets = ref.markets.filter((market) => market.active !== false);
    const activeCommodities = ref.commodities.filter((commodity) => commodity.active !== false);
    const form = el("form", { class: "panel dealz-admin-form" });
    const note = el("textarea", { id: "a-notes", name: "notes", maxlength: "600", rows: "2" });
    form.append(
      el("h2", { text: "Record market availability" }),
      el("p", { class: "small muted", text: "Only explicitly recorded pairs appear here. An unlisted commodity is not assumed to be sold or unavailable." }),
      el("div", { class: "dealz-admin-fields" }, [
        selectField("marketId", "Market", activeMarkets.map((market) => [market.id, market.name])),
        selectField("commodityId", "Commodity", activeCommodities.map((commodity) => [commodity.id, commodity.name])),
        selectField("availability", "Availability", [
          ["unknown", "Not yet confirmed"],
          ["available", "Available"],
          ["not_sold", "Not sold here"],
          ["temporarily_unavailable", "Temporarily unavailable"],
          ["seasonal", "Seasonal"],
        ]),
        input("units", "Units sold here (comma-separated)", { placeholder: "kg, bag, mudu" }),
      ]),
      el("label", { class: "dealz-admin-field", for: "a-notes" }, ["Notes", note]),
      el("div", { class: "dealz-admin-actions" }, [
        el("button", { class: "button button-primary", type: "submit", text: "Save availability" }),
        btn("Clear", () => form.reset()),
      ]),
    );
    const filterMarket = el("select", { "aria-label": "Filter availability by market" }, [
      el("option", { value: "", text: "All markets" }),
      ...ref.markets.map((market) => el("option", { value: market.id, text: market.name })),
    ]);
    const filterCommodity = el("select", { "aria-label": "Filter availability by commodity" }, [
      el("option", { value: "", text: "All commodities" }),
      ...ref.commodities.map((commodity) => el("option", { value: commodity.id, text: commodity.name })),
    ]);
    const list = el("div", { class: "stack-md" });
    function editAvailability(row) {
      $("#a-marketId", form).value = row.marketId;
      $("#a-commodityId", form).value = row.commodityId;
      $("#a-availability", form).value = row.availability;
      $("#a-units", form).value = (row.units || []).join(", ");
      $("#a-notes", form).value = row.notes || "";
      form.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    function renderAvailability() {
      const rows = ref.marketCommodities.filter((row) =>
        (!filterMarket.value || row.marketId === filterMarket.value) &&
        (!filterCommodity.value || row.commodityId === filterCommodity.value));
      list.replaceChildren(...(rows.length ? rows.map((row) => el("article", { class: "panel dealz-admin-record" }, [
        el("div", { class: "dealz-admin-record-head" }, [
          el("div", {}, [
            el("p", { class: "strong", text: `${name(ref.commodities, row.commodityId)} · ${name(ref.markets, row.marketId)}` }),
            el("p", { class: "small muted", text: `${row.availability.replaceAll("_", " ")}${row.units?.length ? ` · ${row.units.join(", ")}` : ""}${row.notes ? ` · ${row.notes}` : ""}` }),
          ]),
        ]),
        el("div", { class: "dealz-admin-actions" }, [
          btn("Edit", () => editAvailability(row)),
          row.availability !== "not_sold" && btn("Mark not sold", () => run(() => api.admin.removeMarketCommodity(row.id), "Availability updated")),
        ]),
      ])) : [emptyState("No recorded availability matches these filters")]));
    }
    filterMarket.addEventListener("change", renderAvailability);
    filterCommodity.addEventListener("change", renderAvailability);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const fd = Object.fromEntries(new FormData(form));
      run(() => api.admin.saveMarketCommodity({
        marketId: fd.marketId,
        commodityId: fd.commodityId,
        availability: fd.availability,
        units: [...new Set(fd.units.split(",").map((value) => value.trim()).filter(Boolean))],
        notes: fd.notes,
      }), "Availability saved");
    });
    panel.append(form, el("h2", { text: "Recorded market availability" }), el("div", { class: "dealz-admin-fields" }, [filterMarket, filterCommodity]), list);
    renderAvailability();
  }

  if (tab === "businesses") {
    const list = await api.admin.businesses();
    list.forEach((b) =>
      panel.append(el("article", { class: "panel dealz-admin-record" }, [
        el("div", {}, [el("p", { class: "strong", text: b.name }), el("p", { class: "small muted", text: `${b.category} · ${b.area} · ${b.approved ? "Approved" : "Awaiting approval"}${b.verified ? " · Verified" : ""}` })]),
        el("div", { class: "dealz-admin-actions" }, [
          btn(b.approved ? "Unpublish" : "Approve", () => run(() => api.admin.updateBusiness(b.id, { approved: !b.approved }), "Updated")),
          btn(b.verified ? "Remove verified" : "Mark verified", () => run(() => api.admin.updateBusiness(b.id, { verified: !b.verified }), "Updated")),
          user.role === "admin" && btn("Delete", () => confirm(`Delete ${b.name}?`) && run(() => api.admin.deleteBusiness(b.id), "Deleted"), "button-danger"),
        ]),
      ])),
    );
  }

  if (tab === "featured") {
    const [f, businesses] = await Promise.all([api.admin.featured(), api.admin.businesses()]);
    const group = (title, kind, items, chosen) =>
      el("section", { class: "panel dealz-admin-record" }, [el("h2", { text: title }), el("div", { class: "dealz-admin-actions" }, items.map((x) => el("button", { class: "dealz-admin-toggle", type: "button", "aria-pressed": String(chosen.includes(x.id)), text: x.name, onclick: () => run(() => api.admin.toggleFeatured(kind, x.id)) })))]);
    panel.append(group("Featured markets", "market", ref.markets, f.markets), group("Featured businesses", "business", businesses.filter((b) => b.approved), f.businesses));
  }

  if (tab === "announcements") {
    const form = el("form", { class: "panel dealz-admin-form" }, [
      el("h2", { text: "Publish a notice" }),
      el("div", { class: "dealz-admin-fields" }, [input("title", "Title", { required: true }), selectField("kind", "Type", [["announcement", "Announcement"], ["notice", "Notice"], ["alert", "Alert"]])]),
      el("label", { class: "dealz-admin-field" }, ["Message", el("textarea", { id: "a-body", name: "body" })]),
      el("label", { class: "dealz-admin-featured" }, [el("input", { type: "checkbox", id: "a-featured", name: "featured" }), "Feature on overview"]),
      el("div", { class: "form-actions" }, [el("button", { class: "button button-primary", type: "submit", text: "Publish" })]),
    ]);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      run(() => api.admin.saveAnnouncement({ title: fd.get("title"), kind: fd.get("kind"), body: fd.get("body"), featured: fd.has("featured") }), "Published");
    });
    panel.append(form);
    (await api.announcements()).forEach((a) =>
      panel.append(el("article", { class: "panel dealz-admin-record" }, [el("div", {}, [el("p", { class: "strong", text: a.title }), el("p", { class: "small muted", text: `${a.kind} · ${formatDateTime(a.createdAt)}` })]), btn("Delete", () => confirm("Delete this notice?") && run(() => api.admin.deleteAnnouncement(a.id), "Deleted"), "button-danger")])),
    );
  }

  return undefined;
}

async function init() {
  try {
    const session = await api.auth.me();
    user = session.loggedIn ? session : null;
  } catch (error) {
    clear(app);
    setStatus(`Could not verify your Yola AI Info Hub sign-in: ${error.message}`, "error");
    return;
  }
  if (user && !["admin", "content-admin"].includes(user.role)) return renderAccessDenied();
  if (!user) return renderLogin();
  try {
    await renderDashboard();
  } catch (error) {
    setStatus(`Could not load DealzInfo administration: ${error.message}`, "error");
  }
}

init();
