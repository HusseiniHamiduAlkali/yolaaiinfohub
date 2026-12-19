const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const NavigationPlace = require('../server/navigationPlaceModel');
const {
  chooseGooglePlaceMatch,
  combineGooglePlaceResults,
  composeExplorerPlaces,
  filterLocalRecords,
  toExplorerPlace
} = require('../components/naviinfo/scripts/googlePlaceMatching');

test('NavigationPlace stores a unique optional Google Place ID', () => {
  const place = new NavigationPlace({
    slug: 'yola-central-market',
    displayName: 'Yola Central Market',
    category: 'Markets',
    googlePlaceId: 'ChIJ-local-market'
  });

  assert.equal(place.googlePlaceId, 'ChIJ-local-market');
  assert.equal(NavigationPlace.schema.path('googlePlaceId').options.unique, true);
  assert.equal(NavigationPlace.schema.path('googlePlaceId').options.sparse, true);
});

test('Google Explorer results combine only with published exact-ID matches without adding cards', () => {
  const googlePlaces = [
    { id: 'ChIJ-1', displayName: 'Central Market', rating: 4.2 },
    { id: 'ChIJ-2', displayName: 'Central Market', rating: 4.5 },
    { id: 'ChIJ-3', displayName: 'Google-only place' }
  ];
  const localRecords = [
    { googlePlaceId: 'ChIJ-1', slug: 'central-market-yola', displayName: 'Central Market', status: 'published' },
    { googlePlaceId: 'chij-2', slug: 'lowercase-id', status: 'published' },
    { googlePlaceId: 'ChIJ-3', slug: 'unpublished', status: 'draft' },
    { googlePlaceId: 'ChIJ-local-only', slug: 'local-only', status: 'published' }
  ];

  const combined = combineGooglePlaceResults(googlePlaces, localRecords);

  assert.equal(combined.length, googlePlaces.length);
  assert.deepEqual(combined.map(function (item) { return item.googlePlace; }), googlePlaces);
  assert.equal(combined[0].localRecord.slug, 'central-market-yola');
  assert.equal(combined[1].localRecord, null, 'IDs are matched exactly, not by normalized name or case');
  assert.equal(combined[2].localRecord, null, 'unpublished local entries do not merge into Google results');
});

test('Place ID matching selects a strong local name and coordinate match', () => {
  const match = chooseGooglePlaceMatch({
    displayName: 'Clinical Diagnostics Centre, Yola',
    coordinates: { lat: 9.2, lng: 12.4 }
  }, [{
    id: 'ChIJ-clinical-lab',
    displayName: { text: 'Clinical Diagnostics Center' },
    formattedAddress: 'Clinical Diagnostics Center, Yola, Adamawa, Nigeria',
    location: { lat: 9.201, lng: 12.401 }
  }]);

  assert.equal(match.id, 'ChIJ-clinical-lab');
});

test('Place ID matching rejects ambiguous, remote, and already-assigned candidates', () => {
  const record = {
    displayName: 'Central Market, Yola',
    coordinates: { lat: 9.2, lng: 12.4 }
  };
  const candidates = [
    {
      id: 'ChIJ-market-1',
      displayName: 'Central Market',
      formattedAddress: 'Central Market, Yola, Adamawa, Nigeria',
      location: { lat: 9.2, lng: 12.4 }
    },
    {
      id: 'ChIJ-market-2',
      displayName: 'Central Market',
      formattedAddress: 'Central Market, Yola, Adamawa, Nigeria',
      location: { lat: 9.2, lng: 12.4 }
    }
  ];

  assert.equal(chooseGooglePlaceMatch(record, candidates), null, 'equally strong candidates are ambiguous');
  assert.equal(chooseGooglePlaceMatch(record, [candidates[0]], new Set(['ChIJ-market-1'])), null, 'an assigned Place ID is never reused');
  assert.equal(chooseGooglePlaceMatch(record, [{
    id: 'ChIJ-market-remote',
    displayName: 'Central Market',
    formattedAddress: 'Central Market, Lagos, Nigeria',
    location: { lat: 6.5, lng: 3.4 }
  }]), null, 'an exact name outside the listing location is rejected');
});

test('Explorer composition appends relevant local-only places without duplicating exact Google matches', () => {
  const googlePlaces = [
    { id: 'ChIJ-match', displayName: 'Matched Google place' },
    { id: 'ChIJ-google-only', displayName: 'Google-only place' }
  ];
  const localRecords = [
    { googlePlaceId: 'ChIJ-match', slug: 'matched-local', displayName: 'Matched local place', status: 'published' },
    { slug: 'local-only', displayName: 'Local-only place', category: 'Attractions', status: 'published' },
    { slug: 'draft-place', displayName: 'Draft place', category: 'Attractions', status: 'draft' }
  ];

  const composed = composeExplorerPlaces(googlePlaces, localRecords, { all: true }, false);

  assert.equal(composed.matches[0].localRecord.slug, 'matched-local');
  assert.deepEqual(composed.localOnlyRecords.map(function (record) { return record.slug; }), ['local-only']);
  assert.deepEqual(composed.places.map(function (place) { return place.id || place._yolaLocalRecord.slug; }), [
    'ChIJ-match',
    'ChIJ-google-only',
    'local-only'
  ]);
});

test('local Explorer records are scoped to active categories, subcategories, and text searches', () => {
  const records = [
    { slug: 'market', category: 'Markets', subcategory: 'Local Markets', status: 'published', description: 'Fresh produce' },
    { slug: 'museum', category: 'Attractions', subcategory: 'Museums', status: 'published', description: 'Local history' },
    { slug: 'draft-market', category: 'Markets', subcategory: 'Local Markets', status: 'draft' }
  ];

  assert.deepEqual(filterLocalRecords(records, { categories: ['Markets'] }).map(function (record) { return record.slug; }), ['market']);
  assert.deepEqual(filterLocalRecords(records, { subcategory: 'Museum' }).map(function (record) { return record.slug; }), ['museum']);
  assert.deepEqual(filterLocalRecords(records, { query: 'fresh produce' }).map(function (record) { return record.slug; }), ['market']);
});

test('local-only places include saved contact and coordinates, omit null coordinates, and stay out of Open Now', () => {
  const localRecord = {
    slug: 'local-library',
    displayName: 'Local Library',
    status: 'published',
    category: 'Education',
    subcategory: 'Libraries',
    coordinates: { lat: null, lng: null },
    contact: { phone: '+234 800 000 0000', website: 'https://example.test' }
  };
  const normalized = toExplorerPlace(localRecord);
  const mapped = toExplorerPlace({
    ...localRecord,
    coordinates: { lat: 9.2, lng: 12.4 }
  });
  const openNow = composeExplorerPlaces([], [localRecord], { all: true }, true);
  const normalSearch = composeExplorerPlaces([], [localRecord], { all: true }, false);

  assert.equal(normalized.location, null);
  assert.deepEqual(mapped.location, { lat: 9.2, lng: 12.4 });
  assert.equal(normalized.nationalPhoneNumber, '+234 800 000 0000');
  assert.equal(normalized.websiteURI, 'https://example.test');
  assert.equal(normalSearch.places[0]._yolaLocalOnly, true);
  assert.equal(openNow.localOnlyRecords.length, 0);
});

test('matched Google Explorer results link through existing category-specific local detail routing', () => {
  const directoryScript = fs.readFileSync(
    path.join(__dirname, '../components/naviinfo/scripts/naviDirectory.js'),
    'utf8'
  );
  const context = { window: {}, document: {}, URLSearchParams };
  require('node:vm').runInNewContext(directoryScript, context);

  const href = context.window.getNaviDetailHref({
    slug: 'guarantee-trust-bank-yola',
    displayName: 'GT Bank Yola',
    category: 'Banks',
    detailProfileType: 'bank'
  });

  assert.equal(href, '/components/naviinfo/details/banks-details.html?id=guarantee-trust-bank-yola');
});

test('Navi admin editor accepts and restores Google Place IDs', () => {
  const html = fs.readFileSync(path.join(__dirname, '../components/admin/admin-navi.html'), 'utf8');
  const script = fs.readFileSync(path.join(__dirname, '../components/admin/admin-navi.js'), 'utf8');

  assert.match(html, /id="google-place-id"/);
  assert.match(html, /id="match-google-place-ids"/);
  assert.match(script, /\$\('google-place-id'\)\.value = record\.googlePlaceId \|\| ''/);
  assert.match(script, /googlePlaceId: \$\('google-place-id'\)\.value\.trim\(\)/);
});
