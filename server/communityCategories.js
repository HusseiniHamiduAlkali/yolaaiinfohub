const COMMUNITY_CATEGORIES = [
  { id: 'community-announcements', label: 'Community announcements', contentType: 'announcement' },
  { id: 'top-stories', label: 'Top stories & bulletins', contentType: 'news' },
  { id: 'community-organisations', label: 'Community organisations', contentType: 'bulletin' },
  { id: 'activities-programs', label: 'Activities and programs', contentType: 'bulletin' },
  { id: 'health-services', label: 'Health services', contentType: 'bulletin' },
  { id: 'agric-services', label: 'Agricultural services', contentType: 'bulletin' },
  { id: 'radio-tv-stations', label: 'Radio and TV stations', contentType: 'bulletin' },
  { id: 'events', label: 'Events', contentType: 'bulletin' },
  { id: 'sustainable-initiatives', label: 'Sustainable initiatives', contentType: 'bulletin' }
];

const COMMUNITY_CATEGORY_IDS = COMMUNITY_CATEGORIES.map(category => category.id);
const LEGACY_COMMUNITY_CATEGORIES = {
  'education-youth': 'activities-programs',
  'environment-sanitation': 'sustainable-initiatives',
  'agriculture-livelihoods': 'sustainable-initiatives',
  'community-services': 'community-organisations'
};
const CATEGORY_BY_ID = new Map(COMMUNITY_CATEGORIES.map(category => [category.id, category]));

function resolveLegacyCommunityCategory(category, record = {}) {
  const legacyCategory = String(category || '').trim().toLowerCase();
  if (COMMUNITY_CATEGORY_IDS.includes(legacyCategory)) return legacyCategory;

  const contentType = String(record.contentType || record.type || '').trim().toLowerCase();
  if (legacyCategory === 'community') {
    return contentType === 'announcement' ? 'community-announcements' : 'top-stories';
  }

  if (legacyCategory === 'community-services') {
    const text = [
      record.title?.en || record.title,
      record.excerpt?.en || record.excerpt,
      record.body?.en || record.body,
      ...(Array.isArray(record.tags) ? record.tags : [])
    ].join(' ').toLowerCase();
    if (/\b(health|hospital|clinic|pharmacy|immuni[sz]ation|malaria)\b/.test(text)) return 'health-services';
    if (/\b(radio|television|tv station|broadcast)\b/.test(text)) return 'radio-tv-stations';
    if (/\b(event|celebration|festival)\b/.test(text)) return 'events';
    if (/\b(program|programme|training|activity|campaign)\b/.test(text)) return 'activities-programs';
  }

  return LEGACY_COMMUNITY_CATEGORIES[legacyCategory] || null;
}

function getCommunityCategory(category) {
  return CATEGORY_BY_ID.get(category) || null;
}

module.exports = {
  COMMUNITY_CATEGORIES,
  COMMUNITY_CATEGORY_IDS,
  LEGACY_COMMUNITY_CATEGORIES,
  getCommunityCategory,
  resolveLegacyCommunityCategory
};
