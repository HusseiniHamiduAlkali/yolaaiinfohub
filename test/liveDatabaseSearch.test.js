const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { getSearchTerms, searchProjectDatabase } = require('../server/liveDatabaseSearch');

function createMockModel(records) {
  let filter;
  let projection;
  let limit;
  const model = {
    find(query) {
      filter = query;
      return {
        select(value) {
          projection = value;
          return this;
        },
        limit(value) {
          limit = value;
          return this;
        },
        lean() {
          return Promise.resolve(records.slice(0, limit));
        },
      };
    },
    get query() {
      return { filter, projection, limit };
    },
  };
  return model;
}

test('database search drops generic filler words and limits query terms', () => {
  assert.deepEqual(getSearchTerms('Can you please find schools near Yola and Jimeta?'), ['schools', 'Yola', 'Jimeta']);
  assert.deepEqual(getSearchTerms('hi'), []);
});

test('database search is restricted to published records and returns only bounded public results', async () => {
  const community = createMockModel([{
    _id: 'private-id',
    createdBy: 'private-user',
    title: { en: 'Yola community clinic' },
    body: { en: 'Public clinic information' },
    contact: { phone: '08000000000' },
  }]);
  const directories = createMockModel([]);
  const professionals = createMockModel([]);
  const places = createMockModel([]);

  const response = await searchProjectDatabase('clinic in Yola', {
    CommunityContent: community,
    ContentItem: directories,
    Professional: professionals,
    NavigationPlace: places,
  });

  assert.equal(community.query.filter.status, 'published');
  assert.equal(community.query.filter.published, true);
  assert.equal(community.query.limit, 12);
  assert.match(community.query.projection, /title\.en/);
  assert.equal(response.results.length, 1);
  assert.equal(response.results[0].title, 'Yola community clinic');
  assert.equal(response.results[0].data.createdBy, undefined);
  assert.equal(response.results[0].data._id, undefined);
  assert.match(response.message, /published records/);

  assert.equal(directories.query.filter.published, true);
  assert.ok(Array.isArray(directories.query.filter.$or));
  assert.equal(professionals.query.filter.status, 'published');
  assert.ok(professionals.query.filter.$or.some(condition => Object.prototype.hasOwnProperty.call(condition, 'profession.en')));
  assert.equal(places.query.filter.status, 'published');
});

test('database search handles greetings without querying collections', async () => {
  const models = {
    CommunityContent: { find() { assert.fail('Generic greetings should not search the database'); } },
    ContentItem: { find() { assert.fail('Generic greetings should not search the database'); } },
    Professional: { find() { assert.fail('Generic greetings should not search the database'); } },
    NavigationPlace: { find() { assert.fail('Generic greetings should not search the database'); } },
  };

  const response = await searchProjectDatabase('hi, can you help me?', models);
  assert.deepEqual(response.results, []);
  assert.match(response.message, /specific project or place name/);
});

test('Gemini Live combines Google Search grounding with the project database tool', () => {
  const serverSource = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');
  const chatSource = fs.readFileSync(path.join(__dirname, '../components/AI/chatHandler.js'), 'utf8');

  assert.match(serverSource, /const GEMINI_GOOGLE_SEARCH_TOOL = \{ googleSearch: \{\} \};/);
  assert.match(serverSource, /message\.setup\.tools = \[\s*GEMINI_GOOGLE_SEARCH_TOOL,\s*LIVE_DATABASE_SEARCH_TOOL,/);
  assert.match(chatSource, /the project database is not a complete encyclopedia of Adamawa or Yola/);
  assert.match(chatSource, /use Google Search grounding to verify local facts/);
  assert.match(chatSource, /A missing database result is not a reason to say the information is unavailable/);
});
