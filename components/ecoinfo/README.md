# Yola EcoInfo

A standalone set of HTML/CSS/JS pages in the golden **Emerald Prestige** style, built for
Yola, Adamawa State. Everything works offline-first in the browser; an optional local
Node backend adds persistence, officer accounts and real AI classification.

## Pages

| File | What it does |
|---|---|
| `index.html` | Dashboard: live weather snapshot, alerts, recent activity, quick links |
| `atmosphere.html` | Current temperature, 24-hour hourly forecast chart, wind, humidity, UV, air quality, driving-clarity index |
| `classify.html` | AI waste classifier — upload photos and/or describe the object; get recyclable / disposable verdict plus safe disposal steps |
| `report.html` | Illegal dumping report with photo evidence, map pin + GPS, severity, plus a tracking-code lookup |
| `recycling.html` | Directory and map of buy-back hubs, e-waste points, scrap yards, compost sites |
| `schedule.html` | Ward collection schedule, calendar (.ics) export, personal waste log |
| `learn.html` | Eco tip library, carbon footprint calculator with Nigerian emission factors, quiz |
| `community.html` | Alerts, clean-up events, ward leaderboard, eco points and pledges |
| `../admin/admin-eco.html` | Admin console: triage reports, assign crews, record actions, export CSV, publish alerts |

## Running

The pages use ES modules and `fetch` for the JSON data files, so open them through a
server rather than `file://`:

```bash
# From the repository root:
python3 -m http.server 8000     # then visit /components/admin/admin-eco.html
```

In this mode weather is live (Open-Meteo, no key needed), reports are queued in
`localStorage`, and the classifier uses its built-in rules engine. The EcoInfo
directory, waste categories, schedule, and tips remain available from the bundled
JSON files.

## Main app integration

```bash
npm start                       # from the repository root
```

When the main Express app serves the EcoInfo page, report submission, public tracking,
community alerts, and admin triage use the same origin. Reports and alerts persist in
`Data/ecoinfo-reports.json`; admin actions require an active Yola `admin` or
`content-admin` session. Open the console from the main administrator dashboard or at
`/components/admin/admin-eco.html`.

The main app serves EcoInfo reference data on its default API port (`4000`), using the
JSON files in `components/ecoinfo/data/` for public reads and
`Data/ecoinfo-reports.json` for report persistence.
AI classification is also handled by the main API at `POST /api/classify`; configure
`GEMINI_API_KEY` (or `AI_API_KEY`) on that server to enable photo and text classification.
It uses the same Gemini 3.6 Flash model as normal chat by default, retries temporary
provider overloads, and falls back to Gemini 3.5 Flash if needed. Set
`GEMINI_CLASSIFY_MODEL` or `GEMINI_CLASSIFY_FALLBACK_MODEL` to override either model.

When signed in, EcoInfo reports, classification results, waste logs, carbon estimates,
quiz scores, selected collection area, community pledges/events, app preferences and
the main AI chat threads are synchronized to that user's account in MongoDB. Existing
local history is migrated only when the signed-in username matches the locally cached
account. Unsynchronized/offline data stays on the device until the backend is reachable;
account records are limited to 6 MB per data category.

The collection schedule includes the requested Yola North and Yola South areas, plus
an “other locations” entry for each LGA. Areas without a verified collection timetable
are marked as pending confirmation; their pickup days, collection windows, and crews
must be confirmed with ADSEPA or the local ward office before they are published as
scheduled services.

Queued reports are retried when the user revisits the report page, reconnects, or
selects **Check offline queue** on the EcoInfo dashboard. The tracking code remains
stable across retries.

## Standalone EcoInfo backend

The optional standalone service is still available for independent development:

```bash
cd components/ecoinfo/server
npm install
npm run seed                    # creates a local officer and sample reports
npm start                       # runs the EcoInfo API on :4002
```

In this mode, reports and EcoInfo reference data persist to SQLite (`ecoinfo.db`).
When running the HTML pages from a separate host, configure `window.ECOINFO_API_BASE`
or `window.API_BASE_URL` to point to the EcoInfo backend. Configure
`window.MAIN_API_BASE` with the Yola app backend when the EcoInfo admin console is
hosted separately; its alert notifications are published through that service. The
standalone service can also use the existing Yola administrator session for protected
report and content updates. Change any seeded credentials before using this anywhere
real.

### API

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/reports` | public | Submit a dumping report; returns a tracking code |
| GET | `/api/reports/:code` | public | Public status of one report |
| GET | `/api/reports` | public | Non-identifying rows for the map |
| GET | `/api/centres` | public | Recycling centres and drop-off points |
| GET | `/api/waste-categories` | public | Waste classification reference data |
| GET | `/api/schedule` | public | Collection schedule zones |
| GET | `/api/tips` | public | Eco tips and carbon factors |
| POST | `/api/classify` | public | AI waste classification (needs an AI key) |
| GET | `/api/alerts` | public | Community alerts |
| POST | `/api/auth/login` / `logout` / GET `me` | — | Officer session (httpOnly cookie) |
| GET | `/api/admin/reports`, PATCH `/api/admin/reports/:id`, GET `/api/admin/stats`, POST `/api/admin/alerts` | officer | Console |
| GET | `/api/admin/content` and `/api/admin/content/:collection` | officer | List and read persisted EcoInfo datasets |
| PUT | `/api/admin/content/:collection` | officer | Validate and replace a dataset in SQLite |

EcoInfo community alerts are also added to the main Yola notification inbox
for signed-in users visiting the community section. Active Yola administrators
who publish an alert from the EcoInfo console send it to the main in-app
notification and Web Push service as an **EcoInfo notification**. Push delivery
requires the main backend's VAPID environment variables and a user's push
subscription.

## Data sources

- **Weather & air quality** — Open-Meteo forecast and air-quality APIs (free, keyless).
- **Maps** — Google Maps Platform using the shared `MAPS_API_KEY` loader.
- **EcoInfo reference content** — seeded from the JSON files in
  `components/ecoinfo/data/` into SQLite
  once; admin edits are preserved on later server starts and seed runs. JSON remains
  the offline/static fallback.

## Notes

- Never advise or perform waste burning — the classifier prompt and tips enforce this.
- Reports store photos as compressed data URLs; for production move them to object storage.
- Run `npm test` from `components/ecoinfo/server` to check imports, validation,
  admin authorization, and persisted public reads.
