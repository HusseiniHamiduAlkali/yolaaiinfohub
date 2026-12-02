const MAX_QUERY_LENGTH = 180;
const MAX_CANDIDATES_PER_SOURCE = 12;
const MAX_RESULTS_PER_SOURCE = 3;
const MAX_RESULT_STRING_LENGTH = 320;
const STOP_WORDS = new Set([
  'about', 'and', 'are', 'can', 'find', 'for', 'from', 'have', 'help', 'in',
  'is', 'me', 'near', 'of', 'please', 'tell', 'the', 'to', 'what', 'where',
  'which', 'who', 'with', 'you',
]);
const SENSITIVE_FIELDS = new Set(['_id', 'createdBy', 'updatedBy', 'verifiedBy', 'authorEmail']);

const SOURCES = [
  {
    name: 'community',
    modelName: 'CommunityContent',
    filter: { status: 'published', published: true },
    searchFields: ['title.en', 'excerpt.en', 'summary.en', 'body.en', 'category', 'tags'],
    projection: [
      'slug', 'contentType', 'category', 'title.en', 'excerpt.en', 'summary.en',
      'body.en', 'location', 'contact', 'publishedAt',
      'details.health.providerType', 'details.health.services', 'details.health.hours',
      'details.health.emergencyPhone', 'details.program.type', 'details.program.host',
      'details.program.schedule', 'details.program.venue', 'details.program.fee',
      'details.event.type', 'details.event.startDate', 'details.event.venue',
      'details.event.price', 'details.agriculturalService.serviceType',
      'details.agriculturalService.provider', 'details.agriculturalService.services',
      'links',
    ].join(' '),
  },
  {
    name: 'directories',
    modelName: 'ContentItem',
    filter: { published: true },
    searchFields: ['category', 'title.en', 'summary.en', 'tagline.en', 'sections.heading.en', 'sections.body.en', 'tags'],
    projection: 'slug category title.en summary.en tagline.en sections tags location contact',
  },
  {
    name: 'professionals',
    modelName: 'Professional',
    filter: { status: 'published' },
    // Keep scalar fields here while legacy records are being migrated, and
    // search the English source fields for newly localized professional data.
    searchFields: ['displayName', 'profession.en', 'profession', 'bio.en', 'bio', 'category', 'serviceTags.en', 'serviceTags', 'areas'],
    projection: 'slug displayName profession bio category serviceTags postcode services areas languages pricing availability hours contact verificationStatus ratingAverage reviewCount',
  },
  {
    name: 'places',
    modelName: 'NavigationPlace',
    filter: { status: 'published' },
    searchFields: ['displayName', 'category', 'subcategory', 'description', 'address', 'area', 'tags', 'services', 'highlights'],
    projection: 'slug displayName category subcategory description address postcode area openingHours tags services highlights contact detailProfileType schoolProfile universityProfile technicalProfile learningProfile healthcareProfile',
  },
];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getSearchTerms(query) {
  const normalized = String(query || '').trim().slice(0, MAX_QUERY_LENGTH);
  const terms = normalized
    .split(/[^\p{L}\p{N}]+/u)
    .map((term) => term.trim())
    .filter((term) => term.length >= 3 && !STOP_WORDS.has(term.toLowerCase()));
  return [...new Set(terms)].slice(0, 5);
}

function sanitizePublicData(value, depth = 0) {
  if (typeof value === 'string') return value.slice(0, MAX_RESULT_STRING_LENGTH);
  if (typeof value === 'number' || typeof value === 'boolean' || value === null) return value;
  if (Array.isArray(value)) return value.slice(0, 6).map((item) => sanitizePublicData(item, depth + 1));
  if (!value || typeof value !== 'object' || depth >= 5) return undefined;

  const result = {};
  for (const [key, nestedValue] of Object.entries(value)) {
    if (SENSITIVE_FIELDS.has(key)) continue;
    const sanitized = sanitizePublicData(nestedValue, depth + 1);
    if (sanitized !== undefined) result[key] = sanitized;
  }
  return result;
}

function getRecordTitle(record, source) {
  const localizedTitle = record.title?.en;
  return String(record.displayName || localizedTitle || record.slug || source).slice(0, 160);
}

function scoreRecord(record, source, terms) {
  const title = getRecordTitle(record, source.name).toLowerCase();
  const text = JSON.stringify(record).toLowerCase();
  return terms.reduce((score, term) => {
    const normalizedTerm = term.toLowerCase();
    return score
      + (title.includes(normalizedTerm) ? 5 : 0)
      + (text.includes(normalizedTerm) ? 1 : 0);
  }, 0);
}

async function searchProjectDatabase(query, models) {
  const terms = getSearchTerms(query);
  if (!terms.length) {
    return { results: [], message: 'A specific project or place name is needed to search the public database.' };
  }

  const sources = SOURCES.map(async (source) => {
    const Model = models[source.modelName];
    if (!Model) throw new Error(`Database search model is unavailable: ${source.modelName}`);

    const textConditions = source.searchFields.flatMap((field) => terms.map((term) => ({
      [field]: { $regex: escapeRegex(term), $options: 'i' },
    })));
    let queryBuilder = Model.find({ ...source.filter, $or: textConditions });
    queryBuilder = queryBuilder.select(source.projection);
    queryBuilder = queryBuilder.limit(MAX_CANDIDATES_PER_SOURCE);
    if (typeof queryBuilder.lean === 'function') queryBuilder = queryBuilder.lean();

    const records = await queryBuilder;
    return records
      .map((record) => ({ record, score: scoreRecord(record, source, terms) }))
      .sort((left, right) => right.score - left.score)
      .slice(0, MAX_RESULTS_PER_SOURCE)
      .map(({ record }) => ({
        source: source.name,
        title: getRecordTitle(record, source.name),
        data: sanitizePublicData(record),
      }));
  });

  const results = (await Promise.all(sources)).flat();
  return {
    results,
    message: results.length
      ? 'These are matching published records from the project database.'
      : 'No matching published record was found in the project database.',
  };
}

module.exports = {
  getSearchTerms,
  searchProjectDatabase,
};
