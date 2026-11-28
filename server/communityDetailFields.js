const COMMUNITY_DETAIL_GROUPS = Object.freeze({
  'community-announcements': 'announcement',
  'top-stories': 'news',
  'community-organisations': 'organization',
  'activities-programs': 'program',
  'health-services': 'health',
  'agric-services': 'agriculturalService',
  'radio-tv-stations': 'station',
  events: 'event',
  'sustainable-initiatives': 'initiative'
});

const COMMUNITY_DETAIL_FIELDS = Object.freeze({
  announcement: ['priority', 'issuingDepartment', 'reference', 'validFrom', 'validTo', 'affectedAreas', 'verified', 'keyPoints', 'actions', 'attachments', 'contactPoints'],
  news: ['section', 'kicker', 'updatedAt', 'takeaways', 'bodyBlocks', 'readMinutes', 'views', 'likes', 'verified', 'authorDesk', 'authorAvatar', 'authorBio', 'authorBeat', 'authorEmail', 'authorSocial'],
  organization: ['acronym', 'type', 'foundedYear', 'registration', 'mission', 'about', 'focus', 'leaders', 'impact', 'hours'],
  program: ['type', 'host', 'lead', 'startDate', 'duration', 'schedule', 'venue', 'fee', 'ageRange', 'seats', 'filled', 'curriculum', 'eligibility', 'mentors'],
  health: ['providerType', 'services', 'hours', 'emergencyPhone', 'eligibility', 'facilities'],
  agriculturalService: ['serviceType', 'provider', 'services', 'coverage', 'hours', 'eligibility'],
  station: ['stationType', 'establishedYear', 'tagline', 'frequencies', 'schedule', 'presenters', 'coverage', 'contactLines'],
  event: ['type', 'startDate', 'endDate', 'durationDays', 'venue', 'price', 'host', 'agenda', 'speakers', 'faq'],
  initiative: ['type', 'lead', 'sdgs', 'progress', 'kpis', 'targets', 'phases', 'partners', 'beforeImage', 'afterImage']
});

const COMMUNITY_DETAIL_ARRAY_FIELDS = Object.freeze({
  announcement: {
    affectedAreas: 'string',
    keyPoints: 'string',
    actions: 'string',
    attachments: ['name', 'type', 'size', 'url'],
    contactPoints: ['name', 'role', 'phone', 'whatsapp']
  },
  news: {
    takeaways: 'string',
    bodyBlocks: ['type', 'text', 'detail']
  },
  organization: {
    about: 'string',
    focus: ['icon', 'label'],
    leaders: ['name', 'role', 'image'],
    impact: ['value', 'label']
  },
  program: {
    curriculum: ['period', 'title', 'description'],
    eligibility: 'string',
    mentors: ['name', 'role', 'image']
  },
  health: { services: 'string', facilities: 'string' },
  agriculturalService: { services: 'string', coverage: 'string' },
  station: {
    frequencies: ['band', 'value'],
    schedule: ['time', 'title', 'language'],
    presenters: ['name', 'role', 'image'],
    coverage: 'string',
    contactLines: ['icon', 'label', 'value']
  },
  event: {
    agenda: ['day', 'time', 'title', 'type'],
    speakers: ['name', 'role', 'image'],
    faq: ['question', 'answer']
  },
  initiative: {
    sdgs: 'number',
    kpis: ['icon', 'value', 'label'],
    targets: ['label', 'current', 'target'],
    phases: ['title', 'date', 'status'],
    partners: 'string'
  }
});

const LANGUAGE_KEYS = new Set(['en', 'ha', 'ff', 'yo', 'ig', 'pcm', 'ar', 'fr']);

function isLocalizedText(value) {
  return value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).some(key => LANGUAGE_KEYS.has(key));
}

function normalizeCommunityDetails(category, value) {
  const group = COMMUNITY_DETAIL_GROUPS[category];
  if (!group) throw new Error('Unsupported community details category');

  if (value === undefined || value === null || value === '') return {};
  if (typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Category-specific details must be a JSON object');
  }
  if (Object.keys(value).some(key => key !== group)) {
    throw new Error('Category-specific details must use the "' + group + '" field group for this category');
  }

  const details = value[group];
  if (details === undefined || details === null) return {};
  if (typeof details !== 'object' || Array.isArray(details)) {
    throw new Error('Details for ' + category + ' must be a JSON object');
  }
  const allowedFields = new Set(COMMUNITY_DETAIL_FIELDS[group]);
  const unknownFields = Object.keys(details).filter(field => !allowedFields.has(field));
  if (unknownFields.length) {
    throw new Error('Unknown ' + group + ' detail field: ' + unknownFields.join(', '));
  }
  Object.entries(COMMUNITY_DETAIL_ARRAY_FIELDS[group]).forEach(([field, itemFields]) => {
    if (details[field] === undefined || details[field] === null) return;
    if (!Array.isArray(details[field])) {
      throw new Error(group + '.' + field + ' must be an array');
    }
    if (itemFields === 'string' || itemFields === 'number') {
      details[field].forEach((item, index) => {
        const valid = itemFields === 'string'
          ? (typeof item === 'string' || isLocalizedText(item))
          : Number.isFinite(Number(item));
        if (!valid) throw new Error(group + '.' + field + '[' + index + '] must be a ' + itemFields);
      });
      return;
    }
    details[field].forEach((item, index) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        throw new Error(group + '.' + field + '[' + index + '] must be an object');
      }
      const unknownItemFields = Object.keys(item).filter(key => !itemFields.includes(key));
      if (unknownItemFields.length) {
        throw new Error('Unknown ' + group + '.' + field + ' field: ' + unknownItemFields.join(', '));
      }
      if (group === 'news' && field === 'bodyBlocks') {
        if (!['p', 'h3', 'quote', 'stat'].includes(item.type)) {
          throw new Error('news.bodyBlocks[' + index + '].type must be p, h3, quote, or stat');
        }
        const text = item.text;
        const hasText = typeof text === 'string'
          ? Boolean(text.trim())
          : Boolean(isLocalizedText(text) && typeof text.en === 'string' && text.en.trim());
        if (!hasText) {
          throw new Error('news.bodyBlocks[' + index + '].text is required in English');
        }
      }
    });
  });

  return { [group]: details };
}

module.exports = {
  COMMUNITY_DETAIL_GROUPS,
  COMMUNITY_DETAIL_FIELDS,
  COMMUNITY_DETAIL_ARRAY_FIELDS,
  normalizeCommunityDetails
};
