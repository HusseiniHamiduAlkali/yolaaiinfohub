const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const {
  CONTENT_FILES,
  getEcoInfoContent,
  isEcoInfoContentCollection,
  listEcoInfoContent,
  saveEcoInfoContent
} = require('../server/ecoInfoContentStore');

const DATA_DIR = path.join(__dirname, '..', 'components', 'ecoinfo', 'data');

test('all bundled EcoInfo datasets are valid and populated', () => {
  const collections = listEcoInfoContent(DATA_DIR);
  assert.deepEqual(
    collections.map(({ collection }) => collection).sort(),
    Object.keys(CONTENT_FILES).sort()
  );
  assert.ok(getEcoInfoContent('centres', DATA_DIR).data.length > 0);
  assert.ok(getEcoInfoContent('schedule', DATA_DIR).data.zones.length > 0);
  const zones = getEcoInfoContent('schedule', DATA_DIR).data.zones;
  for (const id of [
    'karewa', 'rumde', 'bachure', 'jambutu', 'malamre', 'shinko',
    'other-yola-north', 'bako-ward', 'mbamoi-ward', 'ngurore-ward',
    'bole-yolde-pate-ward', 'adarawo-ward', 'makama-a-ward', 'other-yola-south'
  ]) {
    assert.ok(zones.some((zone) => zone.id === id), `schedule should cover ${id}`);
  }
  const zonesById = new Map(zones.map((zone) => [zone.id, zone]));
  assert.deepEqual(zonesById.get('bako-ward').localities, ['Bako', 'Dodore']);
  assert.deepEqual(zonesById.get('bole-yolde-pate-ward').localities, ['Shagari', 'Lakare']);
  assert.deepEqual(zonesById.get('adarawo-ward').localities, ['Wuro-Hausa']);
  assert.deepEqual(zonesById.get('makama-a-ward').localities, ['Sanda']);
  assert.ok(zones.filter((zone) => zone.status === 'pending-confirmation')
    .every((zone) => zone.lga === 'Yola North' || zone.lga === 'Yola South'));
  assert.ok(zones.filter((zone) => zone.status === 'pending-confirmation')
    .every((zone) => ['general', 'recyclables', 'organic'].every((stream) => zone[stream].length === 0)));
  assert.ok(getEcoInfoContent('tips', DATA_DIR).data.tips.length > 0);
  assert.ok(getEcoInfoContent('waste-categories', DATA_DIR).data.categories.length > 0);
});

test('admin dataset updates validate and persist to the JSON source', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ecoinfo-content-'));
  try {
    fs.copyFileSync(
      path.join(DATA_DIR, CONTENT_FILES.centres),
      path.join(tempDir, CONTENT_FILES.centres)
    );
    const content = getEcoInfoContent('centres', tempDir);
    content.data[0].name = 'Updated centre';
    assert.equal(saveEcoInfoContent('centres', content.data, tempDir), null);
    assert.equal(getEcoInfoContent('centres', tempDir).data[0].name, 'Updated centre');
    assert.match(saveEcoInfoContent('centres', [], tempDir), /non-empty array/);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('unknown EcoInfo collections are not readable or writable', () => {
  assert.equal(isEcoInfoContentCollection('centres'), true);
  assert.equal(isEcoInfoContentCollection('reports'), false);
  assert.equal(getEcoInfoContent('reports', DATA_DIR), null);
  assert.match(saveEcoInfoContent('reports', {}, DATA_DIR), /Unknown EcoInfo/);
});
