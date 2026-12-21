/* Recycling centre directory with map, material filter and distance sorting. */

import { $, $$, autoInit, escapeHtml, haversineKm, toast } from "./ui.js";
import { api, withFallback } from "./api.js";

autoInit();

const YOLA = { lat: 9.2035, lon: 12.4954 };
let centres = [];
let user = null;
let map = null;
let markers = [];
let material = new URLSearchParams(location.search).get("material") || "";

async function initMap() {
  try {
    await window.YolaGoogleMaps.load();
    map = new google.maps.Map(document.getElementById("map"), {
      center: { lat: YOLA.lat, lng: YOLA.lon },
      zoom: 12,
      mapTypeControl: true,
      fullscreenControl: true,
      streetViewControl: true,
    });
    render();
  } catch (error) {
    toast(error.message || "Google Maps is unavailable.", "err");
  }
}

function matches(c) {
  if (!material) return true;
  const m = material.toLowerCase();
  return c.materials.some((x) => x.includes(m) || m.includes(x)) || c.type.toLowerCase().includes(m);
}

function list() {
  const origin = user || YOLA;
  return centres
    .filter(matches)
    .map((c) => ({
      ...c,
      distance: Number.isFinite(c.lat) && Number.isFinite(c.lon)
        ? haversineKm(origin, { lat: c.lat, lon: c.lon })
        : null,
    }))
    .sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
}

function render() {
  const rows = list();
  $("#count").textContent = `${rows.length} centre${rows.length === 1 ? "" : "s"}${material ? ` accepting “${material}”` : ""}`;
  $("#centres").innerHTML = rows.length
    ? rows
        .map(
          (c) => {
            const hasLocation = c.distance !== null && Number.isFinite(c.lat) && Number.isFinite(c.lon);
            const directionsUrl = hasLocation
              ? `https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lon}`
              : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(c.address)}`;
            const subject = encodeURIComponent(`Enquiry about ${c.name}`);

            return `<article class="card card-hover centre-card">
        <div class="centre-card__header">
          <h3>${escapeHtml(c.name)}</h3>
          <span class="pill ${c.pays ? "pill-gold" : ""}">${c.pays === null ? "No payment info" : c.pays ? "PAID" : "FREE"}</span>
        </div>
        <p class="small muted centre-card__distance">${escapeHtml(c.type)} · ${c.distance === null ? "Distance unavailable" : `${c.distance.toFixed(1)} km away`}</p>
        <div class="centre-card__materials">
          ${c.materials.map((m) => `<span class="pill">${escapeHtml(m)}</span>`).join("")}
        </div>
        <p class="centre-card__address small muted"><i class="fas fa-location-dot"></i> ${escapeHtml(c.address)}</p>
        <p class="small muted centre-card__hours"><i class="fas fa-clock"></i> ${escapeHtml(c.hours)}</p>
        <p class="small centre-card__notes">${escapeHtml(c.notes)}</p>
        <div class="hero-actions centre-card__actions">
          <a class="btn btn-emerald btn-sm" href="${directionsUrl}" target="_blank" rel="noopener" aria-label="Get directions to ${escapeHtml(c.name)}"><i class="fas fa-route"></i> Directions</a>
          ${c.phone
            ? `<a class="btn btn-ghost btn-sm" href="tel:${escapeHtml(c.phone.replace(/\s/g, ""))}" aria-label="Call ${escapeHtml(c.name)}"><i class="fas fa-phone"></i> Call</a>`
            : `<a class="btn btn-ghost btn-sm" href="mailto:info.yolaaiinfohub@gmail.com?subject=${subject}" aria-label="Contact Yola AI Info Hub about ${escapeHtml(c.name)}"><i class="fas fa-envelope"></i> Contact</a>`}
        </div>
      </article>`;
          },
        )
        .join("")
    : '<p class="muted">No centre matches that material yet. Try “all materials”, or report the gap on the community page.</p>';

  if (map) {
    markers.forEach((marker) => marker.setMap(null));
    markers = [];
    rows.filter((c) => c.distance !== null).forEach((c) =>
      markers.push(new google.maps.Marker({
        map,
        position: { lat: c.lat, lng: c.lon },
        title: c.name,
      })),
    );
    if (user) markers.push(new google.maps.Marker({
      map,
      position: { lat: user.lat, lng: user.lon },
      title: "You are here",
      icon: { path: google.maps.SymbolPath.CIRCLE, scale: 8, fillColor: "#c9a84c", fillOpacity: 1, strokeColor: "#ffffff", strokeWeight: 2 },
    }));
    if (rows.length) {
      const bounds = new google.maps.LatLngBounds();
      rows.filter((c) => c.distance !== null).forEach((c) => bounds.extend({ lat: c.lat, lng: c.lon }));
      if (user) bounds.extend({ lat: user.lat, lng: user.lon });
      if (rows.some((c) => c.distance !== null) || user) map.fitBounds(bounds, 40);
    }
  }
}

function renderFilters() {
  const materials = [...new Set(centres.flatMap((c) => c.materials))].sort();
  $("#filters").innerHTML =
    `<button class="pill ${material ? "" : "pill-gold"}" data-m="">All materials</button>` +
    materials.map((m) => `<button class="pill ${material === m ? "pill-gold" : ""}" data-m="${escapeHtml(m)}">${escapeHtml(m)}</button>`).join("");
  $$("#filters button").forEach((b) =>
    b.addEventListener("click", () => {
      material = b.dataset.m;
      renderFilters();
      render();
    }),
  );
}

$("#locate")?.addEventListener("click", () => {
  if (!navigator.geolocation) return toast("Geolocation not supported.", "err");
  navigator.geolocation.getCurrentPosition(
    (p) => {
      user = { lat: p.coords.latitude, lon: p.coords.longitude };
      toast("Sorted by distance from you.");
      render();
    },
    () => toast("Could not read your location.", "err"),
    { enableHighAccuracy: true, timeout: 10000 },
  );
});

initMap();
withFallback(
  () => api.centres(),
  new URL("../data/recycling-centres.json", import.meta.url),
)
  .then(({ data }) => {
    centres = data;
    renderFilters();
    render();
  })
  .catch((error) => {
    console.error("Could not load the centre directory:", error);
    toast("Could not load the centre directory.", "err");
  });
