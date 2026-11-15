const path = require('node:path');
const { COMMUNITY_CATEGORY_IDS } = require('../server/communityCategories');

const VOID_ELEMENTS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link',
  'meta', 'param', 'source', 'track', 'wbr'
]);
const LEGACY_SECTION_CATEGORIES = {
  'Organisations': 'community-organisations',
  'Activities': 'activities-programs',
  'Health_programs': 'health-services',
  'Events': 'events',
  'Initiatives': 'sustainable-initiatives',
  'Radio and TV stations': 'radio-tv-stations'
};

function decodeHtmlEntities(value) {
  return String(value || '').replace(/&(#(?:x[\da-f]+|\d+)|[a-z][a-z0-9]+);/gi, (match, entity) => {
    if (entity[0] === '#') {
      const isHex = entity[1].toLowerCase() === 'x';
      const codePoint = Number.parseInt(entity.slice(isHex ? 2 : 1), isHex ? 16 : 10);
      return Number.isFinite(codePoint) ? String.fromCodePoint(codePoint) : match;
    }

    const namedEntities = {
      amp: '&',
      apos: "'",
      gt: '>',
      lt: '<',
      nbsp: ' ',
      quot: '"'
    };
    return namedEntities[entity.toLowerCase()] || match;
  });
}

function parseAttributes(source) {
  const attributes = {};
  const matcher = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  let match;
  while ((match = matcher.exec(source))) {
    attributes[match[1].toLowerCase()] = decodeHtmlEntities(match[2] ?? match[3] ?? match[4] ?? '');
  }
  return attributes;
}

function parseHtml(source) {
  const root = { tag: '#root', attributes: {}, children: [] };
  const stack = [root];
  const tokens = String(source || '').match(/<!--[\s\S]*?-->|<![^>]*>|<\/?[a-zA-Z][^>]*>|[^<]+/g) || [];

  for (const token of tokens) {
    if (token.startsWith('<!--') || token.startsWith('<!')) continue;
    if (token.startsWith('</')) {
      const tagName = token.slice(2).match(/^\s*([^\s>]+)/)?.[1]?.toLowerCase();
      if (!tagName) continue;
      for (let index = stack.length - 1; index > 0; index -= 1) {
        if (stack[index].tag === tagName) {
          stack.length = index;
          break;
        }
      }
      continue;
    }

    if (token.startsWith('<')) {
      const tagName = token.slice(1).match(/^\s*([^\s/>]+)/)?.[1]?.toLowerCase();
      if (!tagName) continue;
      const attributesSource = token.slice(1 + token.indexOf(tagName) + tagName.length).replace(/\/?>$/, '');
      const node = { tag: tagName, attributes: parseAttributes(attributesSource), children: [] };
      stack[stack.length - 1].children.push(node);
      if (!VOID_ELEMENTS.has(tagName) && !/\/\s*>$/.test(token)) stack.push(node);
      continue;
    }

    stack[stack.length - 1].children.push(decodeHtmlEntities(token));
  }

  return root;
}

function walk(node) {
  const nodes = [];
  for (const child of node.children || []) {
    if (typeof child === 'string') continue;
    nodes.push(child, ...walk(child));
  }
  return nodes;
}

function classes(node) {
  return new Set(String(node.attributes.class || '').split(/\s+/).filter(Boolean));
}

function hasClass(node, className) {
  return classes(node).has(className);
}

function textContent(node) {
  return (node.children || []).map(child => (
    typeof child === 'string' ? child : textContent(child)
  )).join(' ').replace(/\s+/g, ' ').trim();
}

function firstNode(node, predicate) {
  return walk(node).find(predicate) || null;
}

function slugify(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function categoryForSection(section, index) {
  const category = section.attributes['data-category'] || '';
  if (COMMUNITY_CATEGORY_IDS.includes(category)) return category;
  if (category === 'News') return index === 0 ? 'community-announcements' : 'top-stories';
  return LEGACY_SECTION_CATEGORIES[category] || null;
}

function extractCommunityInlineRecords(source) {
  const root = parseHtml(source);
  const sections = walk(root).filter(node => hasClass(node, 'section3'));
  const records = [];

  sections.forEach((section, sectionIndex) => {
    const category = categoryForSection(section, sectionIndex);
    if (!category) return;

    const container = firstNode(section, node => (
      hasClass(node, 'news-cards-container') || hasClass(node, 'section4-container')
    ));
    if (!container) return;

    const cards = container.children.filter(node => (
      typeof node !== 'string' && (hasClass(node, 'news-card') || hasClass(node, 'section4'))
    ));
    cards.forEach((card, cardIndex) => {
      const imageNode = firstNode(card, node => node.tag === 'img');
      const titleNode = firstNode(card, node => node.tag === 'h3');
      const excerptNode = firstNode(card, node => node.tag === 'p');
      const linkNode = firstNode(card, node => node.tag === 'a');
      const imageUrl = imageNode?.attributes.src || '';
      const imageBasename = path.basename(imageUrl, path.extname(imageUrl));
      const title = titleNode ? textContent(titleNode) : `Community Announcement ${imageBasename || cardIndex + 1}`;
      const contentType = category === 'community-announcements'
        ? 'announcement'
        : category === 'top-stories' ? 'news' : 'bulletin';
      const slugBase = slugify(title);

      records.push({
        contentType,
        category,
        slug: slugBase || `${category}-${cardIndex + 1}`,
        title: { en: title },
        excerpt: { en: excerptNode ? textContent(excerptNode) : '' },
        summary: { en: excerptNode ? textContent(excerptNode) : '' },
        body: { en: '' },
        image: {
          url: imageUrl,
          alt: imageNode?.attributes.alt || ''
        },
        links: linkNode ? [{
          label: textContent(linkNode),
          url: linkNode.attributes.href || ''
        }] : [],
        status: 'published',
        published: true,
        sortOrder: records.filter(record => record.category === category).length + 1,
        tags: [category]
      });
    });
  });

  const slugs = new Set();
  for (const record of records) {
    if (slugs.has(record.slug)) throw new Error(`Duplicate community card slug: ${record.slug}`);
    slugs.add(record.slug);
  }

  return records;
}

module.exports = { extractCommunityInlineRecords };
