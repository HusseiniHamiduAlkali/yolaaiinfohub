# Yola AI Info Hub

Yola AI Info Hub is a responsive information platform for Yola, Adamawa State,
Nigeria. It combines local directories, community and environmental
information, AI-assisted tools, maps, authentication, and administrator-managed
content.

## Architecture

The project has one integrated runtime:

- **Frontend:** `index.html`, browser JavaScript in `components/` and `scripts/`,
  section styles in `styles/`, and feature data in `Data/` or beside a feature.
- **Backend:** `server.js` (Node.js and Express) serves the frontend and API.
  MongoDB is used for accounts, sessions, and managed content.
- **Deployment:** Netlify publishes the repository root and its functions.
  Render runs the full Express backend. See `netlify.toml` and `render.yaml`.

Important directories:

```text
components/       Active section scripts, feature pages, and admin interfaces
Data/             Shared section data, images, and navigation coordinates
pages/            Standalone public, account, help, and policy pages
scripts/          Shared frontend, authentication, API, and import helpers
server/           Backend models, validation, routes, and content utilities
styles/           Global and section-specific styles
api/              API support modules
netlify/functions/Selected Netlify deployment functions
test/             Node test files
```

## Active application sections

The SPA section loader currently registers:

- `home` — AI chat plus camera, microphone, and file tools
- `eduinfo` — education information and profiles
- `dealzinfo` — local markets, prices, listings, and submissions
- `agroinfo` — agriculture information
- `naviinfo` — local places, maps, and directions
- `ecoinfo` — environmental information, reports, recycling, and schedules
- `serviinfo` — professional directory and listing submissions
- `communityinfo` — local community content

MediInfo files are present for development but are not currently registered by
the main section loader. `about` and settings are handled by the shared
settings page. Public dynamic profiles use `/servi/<slug>` and `/navi/<slug>`.

## Local development

Use Node.js 20 locally to match the Netlify build environment.

```bash
npm install
npm start
```

Open `http://127.0.0.1:4000`. Set `PORT` to use another port; the server does
not silently switch ports when the requested port is unavailable. `npm run dev`
starts the same server with Nodemon.

Create `.env` from the example files and provide only the secrets required for
the features being tested. Common settings include:

- `MONGO_URI` — MongoDB connection string
- `SESSION_SECRET` and `JWT_SECRET` — session and token secrets
- `FRONTEND_URL` and `CORS_ORIGINS` — deployed frontend/origin settings
- `GEMINI_API_KEY` — Gemini chat, transcription, translation, and classification
- `GEMINI_LIVE_API_KEY` and `GEMINI_LIVE_MODEL` — Gemini Live calls
- `OPENAI_API_KEY` — OpenAI chat models
- `OPEN_ROUTER_API_KEY` — OpenRouter free models in the chat
- `MAPS_API_KEY` — Google Maps features
- Enable the Google Geocoding API for `MAPS_API_KEY` to provide a readable
  address when a user explicitly asks where they are. Browser location remains
  permission-gated, and raw coordinates are not included in assistant replies.
- `MAPS_SERVER_API_KEY` — optional server-only Google Routes API key for AI
  route calculations; if omitted, `MAPS_API_KEY` is used. Enable the Routes
  API for this key and use a server-restricted key where possible. Do not
  expose this key to the browser.
- `NIPOST_API_KEY` — server-side postcode proxy
- `BREVO_API_KEY` and sender settings — optional email delivery
- `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `VAPID_SUBJECT` — Web Push
  delivery. Generate a key pair with `npx web-push generate-vapid-keys`; keep
  the private key server-side.
- `NEWSLETTER_UNSUBSCRIBE_SECRET` — a private signing secret for newsletter
  unsubscribe links.

Never commit `.env` files or expose backend-only secrets in browser code.

## Database-backed translations

Community, School, and ServiInfo professional records store each translatable field as language-keyed
text (`en`, `ha`, `ff`, `yo`, `ig`, `pcm`, `ar`, and `fr`). When a content
administrator creates or changes a record, the server keeps manually reviewed
translations when English is unchanged. If English changes, it removes the
now-stale language variants and generates new ones in the background. Deleting
a record removes all of its language variants with it.

Set `GEMINI_API_KEY` in the deployed server environment. The
optional `AUTO_TRANSLATION_LANGUAGES` setting accepts a comma-separated subset;
when omitted, all seven non-English languages are generated. The Community and
ServiInfo admin editors also have a **Generate translations** button to retry
missing variants after a transient failure.

For existing English-only records, first migrate their values, then generate
the missing translations. Run these from an environment that can reach the
production MongoDB cluster and has the Gemini key:

```bash
npm run migrate-localized-content:write
npm run translate-content:write
```

Both commands are safe to re-run: the migration only wraps unmigrated English
text, while translation generation fills missing languages without overwriting
an existing human-reviewed translation.

## EcoInfo interface translations

EcoInfo’s template, standalone pages, JavaScript-rendered cards, alerts,
schedule messages, and bundled tips/directories use the checked-in
`scripts/ecoinfoTranslations.js` catalogue. Dynamic display patterns preserve
live values (for example, temperatures and counts) while translating their
surrounding copy. Generate or resume its non-English entries with:

```bash
npm run translate-ecoinfo
npm run translate-ecoinfo:write
```

The dry run reports the missing entries. The write command sends only public
EcoInfo interface copy—not user reports, photos, account data, or database
submissions—to Gemini. It is safe to re-run after a network interruption and
only fills missing language variants.

## Notifications and weekly newsletter

Active administrators can publish announcements from
`/components/admin/admin-notifications.html`. Announcements appear in signed-in
users' notification inboxes and are sent as Web Push when a user has enabled
push in Settings and granted browser permission. Push delivery requires the
three VAPID environment variables above; the public key is served by the API,
while the private key must never be exposed to the frontend.

The weekly email digest runs every Monday at 9:00 AM Africa/Lagos time and
summarizes announcements from the previous seven days. It is sent only to
active, email-verified accounts whose Settings newsletter option is explicitly
enabled. Newsletter messages include an unsubscribe link. Email delivery uses
the existing `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, and optional
`BREVO_SENDER_NAME` settings. The scheduler requires the Render backend to be
running and MongoDB to be connected.

## Content administration

Administrator pages are served by the same app:

```text
/components/admin/admin-dashboard.html
/components/admin/admin-community.html
/components/admin/admin-navi.html
/components/admin/admin-eco.html
/components/admin/admin-dealz.html
/components/admin/admin-servi.html
```

The first content administrator can be created through
`/pages/admin-setup.html` (or the deployed `/admin/setup` route) using the
backend-only `CONTENT_ADMIN_BOOTSTRAP_SECRET`.

Preview/import commands are dry-run by default. Commands ending in `:write`
write to the configured database. Review imported or generated records before
publishing them:

```bash
npm run import-navigation-places
npm run import-professionals
npm run import-community-content
npm run initialize-navigation-detail-profiles
```

DealzInfo sample data is loaded with `npm run seed:dealz`. It uses the main
server, MongoDB connection, session, and administrator roles; it has no
separate runtime.

## Public feature pages

EcoInfo pages are available under `components/ecoinfo/`, including the
dashboard, atmosphere, classification, reporting, recycling, schedules,
learning, and community pages. Its optional standalone development server is
documented in [components/ecoinfo/README.md](components/ecoinfo/README.md).

ServiInfo submissions use
`components/serviinfo/servi-join.html`; published profiles resolve through
`/servi/<slug>`. NaviInfo place profiles resolve through `/navi/<slug>`.

## Deployment

Netlify uses:

```text
Build command: npm install && npm run build
Publish directory: .
Node version: 20
```

Render runs `npm install` followed by `npm start` with `server.js`. The backend
requires MongoDB and production environment variables. Credentialed requests
must allow the deployed Netlify origin through `CORS_ORIGINS`.

## Tests and checks

```bash
npm test
node --check server.js
node --check components/admin/admin-servi.js
```

Use the focused guides in [TESTING_GUIDE.md](TESTING_GUIDE.md) and
[OFFLINE_TESTING_GUIDE.md](OFFLINE_TESTING_GUIDE.md) when testing browser
flows. Do not treat sample, demo, or imported records as verified public
content without administrator review.

For mobile performance comparisons, run Chrome DevTools Lighthouse with the
Mobile profile under a consistent throttled network and CPU setting. Record
LCP, INP/TBT, CLS, transfer size, and request count on a fresh visit and again
after the service worker has installed. Check Home, NaviInfo, and
CommunityInfo, and confirm `/api/` requests remain network-only.

## SEO

The sitemap contains crawlable public documents only. Hash-based SPA sections,
authentication, API, admin, setup, server, and implementation paths are
excluded. `robots.txt` points crawlers to the deployed sitemap.
