# Yola AI Info Hub workspace instructions

This repository is a responsive Yola, Adamawa State information hub built with
HTML, CSS, browser JavaScript, and a Node.js/Express backend.

## Architecture

- `index.html` is the single-page frontend shell. Section scripts are loaded
  from `components/` and styled from `styles/`.
- The active sections are Home, EduInfo, DealzInfo, AgroInfo, NaviInfo,
  EcoInfo, ServiInfo, and CommunityInfo. MediInfo source files remain in the
  repository but are not part of the active section loader.
- `Data/` contains shared data and images. Feature-specific data may live
  beside its component, such as `components/ecoinfo/data/`.
- `server.js` serves the frontend and API. MongoDB stores accounts, sessions,
  and managed content. Netlify functions provide selected deployment proxies;
  Render runs the full Express backend.
- Public dynamic directory routes include `/servi/:slug` and `/navi/:slug`.
  Authentication, admin, API, and setup routes are not public content.

## Development rules

- Use the existing HTML/CSS/JavaScript patterns and keep the interface
  responsive, accessible, and consistent across sections.
- Keep secrets in environment variables. Never put API keys, session secrets,
  or database credentials in frontend files or documentation.
- Prefer the shared API/configuration helpers and existing section loader over
  adding duplicate integrations.
- When changing a section, update its related data, styles, navigation, and
  tests or documentation when applicable.
- Use `npm start` for the integrated app and `npm test` for the configured
  Node test suite. Use `node --check` for focused JavaScript syntax checks.
