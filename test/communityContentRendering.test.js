const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const commonAISource = fs.readFileSync(path.join(__dirname, '../scripts/commonAI.js'), 'utf8');
const communitySource = fs.readFileSync(path.join(__dirname, '../components/communityinfo.js'), 'utf8');
const agroSource = fs.readFileSync(path.join(__dirname, '../components/agroinfo.js'), 'utf8');
const eduSource = fs.readFileSync(path.join(__dirname, '../components/eduinfo.js'), 'utf8');
const naviSource = fs.readFileSync(path.join(__dirname, '../components/naviinfo.js'), 'utf8');
const naviDirectorySource = fs.readFileSync(path.join(__dirname, '../components/naviinfo/scripts/naviDirectory.js'), 'utf8');
const serviSource = fs.readFileSync(path.join(__dirname, '../components/serviinfo.js'), 'utf8');
const serviDirectorySource = fs.readFileSync(path.join(__dirname, '../components/serviinfo/scripts/serviDirectory.js'), 'utf8');
const serviFiltersSource = fs.readFileSync(path.join(__dirname, '../components/serviinfo/scripts/serviFiltersHandler.js'), 'utf8');
const indexHtml = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const communityTemplate = fs.readFileSync(path.join(__dirname, '../templates/community.html'), 'utf8');
const globalStyles = fs.readFileSync(path.join(__dirname, '../styles/global.css'), 'utf8');
const serverSource = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');
const communityCategoriesSource = fs.readFileSync(path.join(__dirname, '../server/communityCategories.js'), 'utf8');
const communityDetailsDirectory = path.join(__dirname, '../components/communityinfo/details');
const adminHtml = fs.readFileSync(path.join(__dirname, '../components/admin/admin-community.html'), 'utf8');
const adminSource = fs.readFileSync(path.join(__dirname, '../components/admin/admin-community.js'), 'utf8');
const {
  extractCommunityInlineRecords,
  extractCommunityDetailRecords
} = require('../scripts/communityInlineRecords');
const {
  COMMUNITY_DETAIL_ARRAY_FIELDS,
  COMMUNITY_DETAIL_FIELDS,
  COMMUNITY_DETAIL_GROUPS,
  normalizeCommunityDetails
} = require('../server/communityDetailFields');
const CommunityContent = require('../server/communityContentModel');

const communityCategories = [
  'community-announcements',
  'top-stories',
  'community-organisations',
  'activities-programs',
  'health-services',
  'radio-tv-stations',
  'events',
  'sustainable-initiatives'
];

function makeSection(category, cards) {
  const section = {
    dataset: { category, databaseBacked: 'true' },
    cards: cards.map(card => Object.assign({
      dataset: {},
      classList: {
        classes: new Set(),
        add(name) { this.classes.add(name); },
        remove(name) { this.classes.delete(name); },
        toggle(name, enabled) {
          if (enabled) this.classes.add(name);
          else this.classes.delete(name);
        },
        contains(name) { return this.classes.has(name); }
      }
    }, card)),
    seeAll: null,
    querySelector(selector) { return selector === '.see-all' ? this.seeAll : null; },
    querySelectorAll() { return this.cards; },
    parentNode: null
  };
  return section;
}

function makePageSection(groups) {
  const pageSection = {
    dataset: {},
    groups,
    buttons: [],
    querySelectorAll(selector) {
      if (selector === '.section3[data-category]') return this.groups;
      if (selector === '.offline-inline-cards-button') return this.buttons;
      return [];
    }
  };
  const parentNode = {
    insertBefore(button) {
      pageSection.buttons.push(button);
      button.remove = () => {
        pageSection.buttons = pageSection.buttons.filter(candidate => candidate !== button);
      };
    }
  };
  groups.forEach(group => { group.parentNode = parentNode; });
  return pageSection;
}

function runOfflineFallback(sections, isOnline = true, unrelatedSections = []) {
  const pageSection = makePageSection(sections);
  const document = {
    querySelectorAll(selector) {
      assert.equal(selector, '.section3[data-category]');
      return [...sections, ...unrelatedSections.flatMap(section => section.groups)];
    },
    getElementById(id) {
      return id === 'main-content' ? pageSection : null;
    },
    createElement(tagName) {
      assert.equal(tagName, 'button');
      const listeners = {};
      return {
        dataset: {},
        style: {},
        hidden: false,
        remove() {},
        setAttribute(name, value) { this[name] = value; },
        addEventListener(name, callback) { listeners[name] = callback; },
        click() { listeners.click(); }
      };
    }
  };
  const window = { location: { hostname: 'localhost' } };
  vm.runInNewContext(commonAISource, { window, document, navigator: { onLine: isOnline } });
  window.setupInlineOfflineCardFallback();
  return { pageSection, setup: window.setupInlineOfflineCardFallback };
}

async function renderDatabaseCommunityCards() {
  const sectionsByCategory = new Map(communityCategories.map(category => {
    const container = {
      innerHTML: '<p>inline fallback</p>',
      classList: { contains: className => className === 'news-cards-container' && ['community-announcements', 'top-stories'].includes(category) },
      querySelectorAll() { return []; }
    };
    const section = {
      dataset: { category },
      querySelector(selector) {
        return selector.includes('.section4-container, .news-cards-container') ? container : null;
      },
      querySelectorAll() { return []; }
    };
    return [category, { section, container }];
  }));
  const mainContent = { innerHTML: '' };
  const document = {
    head: { appendChild() {} },
    getElementById(id) {
      if (id === 'global-css') return {};
      if (id === 'main-content') return mainContent;
      return null;
    },
    querySelector(selector) {
      const match = selector.match(/data-category="([^"]+)"/);
      return match ? sectionsByCategory.get(match[1])?.section || null : null;
    },
    querySelectorAll(selector) {
      return selector === '.section3[data-category]'
        ? Array.from(sectionsByCategory.values(), entry => entry.section)
        : [];
    }
  };
  const window = {
    commonAILoaded: true,
    getApiBase: () => '',
    setupInlineOfflineCardFallback() {}
  };
  const fetch = async url => {
    if (url === 'templates/community.html') return { text: async () => '<main>Community</main>' };
    const category = new URL(url, 'http://localhost').searchParams.get('category');
    const item = {
      slug: 'test-' + category,
      title: 'Test <Community> Card',
      excerpt: 'A sample community card.',
      image: { url: 'Data/Images/example.jpg', alt: 'Sample image' },
      details: {
        organization: { type: 'Youth Development NGO', acronym: 'AYV', foundedYear: 2014 },
        station: { stationType: 'State Radio & TV', frequencies: [{ band: 'FM', value: '95.5' }] },
        initiative: { type: 'Clean Energy', lead: 'YEDC', progress: 88 }
      },
      links: [{ label: 'Read more →', url: 'javascript:alert(1)' }]
    };
    return { ok: true, json: async () => ({ items: [item] }) };
  };
  vm.runInNewContext(communitySource, { window, document, fetch, console, URL });
  await window.renderSection();
  return sectionsByCategory;
}

test('database fallback cards stay hidden online until the shared inline-card control is clicked', () => {
  const announcements = makeSection('News', [{ hidden: false }, { hidden: false }]);
  const bulletins = makeSection('News', [{ hidden: false }]);
  const organizations = makeSection('Organisations', [{ hidden: false }]);
  const database = makeSection('Database', [{ hidden: true }]);
  database.dataset.databaseLoaded = 'true';

  const { pageSection, setup } = runOfflineFallback([announcements, bulletins, organizations, database]);

  for (const section of [announcements, bulletins, organizations]) {
    assert.ok(section.cards.every(card => card.hidden), 'inline cards should stay collapsed until requested');
  }
  assert.equal(database.cards[0].hidden, true, 'database-loaded cards should retain their existing visibility state');
  setup();
  assert.equal(pageSection.buttons.length, 1, 'a page section should have a single offline-card control');
  assert.equal(pageSection.buttons[0].textContent, 'Show inline cards');

  pageSection.buttons[0].click();
  assert.ok(
    [announcements, bulletins, organizations, database].flatMap(section => section.cards).every(card => !card.hidden),
    'clicking the control should reveal all inline cards in the page section'
  );
  assert.ok(
    [announcements, bulletins, organizations, database].flatMap(section => section.cards)
      .every(card => card.classList.contains('showing')),
    'revealed cards should clear collapsed filter styling'
  );
  assert.equal(pageSection.buttons[0].hidden, true);
});

test('fallback reveal keeps See all groups collapsed to three until their own control expands them', () => {
  const section = makeSection('Community', Array.from({ length: 5 }, () => ({ hidden: false })));
  let expanded = 'false';
  section.seeAll = {
    dataset: {},
    getAttribute(name) { return name === 'aria-expanded' ? expanded : null; },
    setAttribute(name, value) { if (name === 'aria-expanded') expanded = value; }
  };
  const { pageSection, setup } = runOfflineFallback([section]);

  assert.ok(section.cards.every(card => card.hidden));
  pageSection.buttons[0].click();
  assert.deepEqual(section.cards.map(card => card.hidden), [false, false, false, true, true]);

  section.seeAll.setAttribute('aria-expanded', 'true');
  setup();
  assert.ok(section.cards.every(card => !card.hidden), 'expanded groups should show all fallback cards');
});

test('Community and Agro See all controls cap inline cards at three and expand the rest on click', () => {
  const cases = [
    {
      source: communitySource,
      functionStart: '  function initExpandableCardSections() {',
      functionEnd: '\n\n  function escapeHtml',
      category: 'community-organisations',
      containerSelector: '.section4-container, .news-cards-container',
      cardSelector: '.section4, .news-card'
    },
    {
      source: agroSource,
      functionStart: '  function initExpandableCardSections() {',
      functionEnd: '\n\n  // Load HTML template from file',
      category: 'Organisations',
      containerSelector: '.section4-container',
      cardSelector: '.section4'
    }
  ];

  for (const { source, functionStart, functionEnd, category, containerSelector, cardSelector } of cases) {
    const normalizedSource = source.replace(/\r\n/g, '\n');
    const start = normalizedSource.indexOf(functionStart);
    const end = normalizedSource.indexOf(functionEnd, start);
    assert.ok(start >= 0 && end > start, category + ' expandable-card initializer should be found');
    const cards = Array.from({ length: 5 }, (_, index) => ({
      hidden: false,
      dataset: { inlineFallbackHidden: index === 0 ? 'true' : undefined },
      classList: { toggle() {} }
    }));
    const listeners = {};
    const button = {
      dataset: {},
      hidden: true,
      addEventListener(name, callback) { listeners[name] = callback; },
      setAttribute(name, value) { this[name] = value; },
      click() { listeners.click(); }
    };
    const container = {
      classList: { contains: () => false },
      querySelectorAll(selector) { return selector === cardSelector ? cards : []; }
    };
    const group = {
      dataset: { category },
      querySelector(selector) {
        return selector === containerSelector ? container : selector === '.see-all' ? button : null;
      }
    };
    const document = { querySelectorAll: () => [group] };

    vm.runInNewContext(normalizedSource.slice(start, end) + '\ninitExpandableCardSections();', { document });
    assert.deepEqual(cards.map(card => card.hidden), [true, false, false, true, true]);
    assert.equal(button.hidden, false);

    button.click();
    assert.deepEqual(cards.map(card => card.hidden), [true, false, false, false, false]);
    assert.equal(button.getAttribute ? button.getAttribute('aria-expanded') : button['aria-expanded'], 'true');
  }
});

test('Servi filters do not unhide inline cards marked as fallback-hidden', () => {
  const card = {
    dataset: { category: 'Plumbing', inlineFallbackHidden: 'true' },
    hidden: true,
    textContent: 'Static plumbing card',
    classList: { add() {}, remove() {} },
    getAttribute(name) {
      return this.dataset[name.replace(/^data-/, '').replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())] || null;
    },
    setAttribute(name, value) {
      this.dataset[name.replace(/^data-/, '').replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())] = value;
    }
  };
  const group = {
    dataset: { category: 'Plumbing' },
    hidden: false,
    getAttribute(name) {
      return this.dataset[name.replace(/^data-/, '').replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())] || null;
    },
    setAttribute(name, value) {
      this.dataset[name.replace(/^data-/, '').replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())] = value;
    },
    querySelector() { return null; },
    querySelectorAll(selector) { return selector === '.pro-card, .section4' ? [card] : []; }
  };
  const directory = {
    getAttribute(name) { return name === 'data-servi-filters-init' ? null : null; },
    setAttribute() {},
    querySelectorAll(selector) {
      if (selector === '.chip-rail .chip') return [];
      if (selector === '.section3[data-category]') return [group];
      return [];
    }
  };
  const document = {
    readyState: 'loading',
    addEventListener() {},
    querySelector(selector) { return selector === '#directory' ? directory : null; },
    querySelectorAll() { return []; },
    getElementById() { return null; }
  };
  const window = { matchMedia: () => ({ matches: true }) };
  vm.runInNewContext(serviFiltersSource, { window, document, requestAnimationFrame: callback => callback() });

  assert.equal(window.initServiFilters(), true);
  assert.equal(card.hidden, true, 'the Servi filter initializer must not expose fallback cards');
  assert.equal(group.hidden, false, 'the directory group must remain available for the inline-card control');
});

test('Servi See all groups start with three cards and expand across category filters', () => {
  const listeners = {};
  const makeCard = index => ({
    dataset: {
      category: 'Plumbing',
      name: 'Plumber ' + index,
      area: 'Yola',
      rating: '5',
      reviews: '0',
      exp: '0',
      verified: 'false',
      open: 'true'
    },
    hidden: false,
    textContent: 'Plumber ' + index,
    classList: {
      add() {},
      remove() {}
    },
    getAttribute(name) {
      return this.dataset[name.replace(/^data-/, '').replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())] || null;
    },
    setAttribute(name, value) {
      this.dataset[name.replace(/^data-/, '').replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())] = value;
    }
  });
  const cards = Array.from({ length: 5 }, (_, index) => makeCard(index));
  const allCards = Array.from({ length: 5 }, (_, index) => makeCard(index + 5));
  const makeGroup = (groupCards, withSeeAll) => {
    let ariaExpanded = 'false';
    const buttonListeners = {};
    const button = withSeeAll ? {
      hidden: true,
      textContent: '',
      addEventListener(name, callback) { buttonListeners[name] = callback; },
      setAttribute(name, value) { if (name === 'aria-expanded') ariaExpanded = value; },
      getAttribute(name) { return name === 'aria-expanded' ? ariaExpanded : null; },
      click() { buttonListeners.click(); }
    } : null;
    const container = { appendChild() {} };
    const title = { textContent: 'Plumbing' };
    const group = {
      dataset: { category: 'Plumbing' },
      hidden: false,
      getAttribute(name) {
        return this.dataset[name.replace(/^data-/, '').replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())] || null;
      },
      setAttribute(name, value) {
        this.dataset[name.replace(/^data-/, '').replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())] = value;
      },
      querySelector(selector) {
        if (selector === '.section3-title') return title;
        if (selector === '.section4-container') return container;
        if (selector === '.see-all') return button;
        return null;
      },
      querySelectorAll(selector) {
        return selector === '.pro-card, .section4' ? groupCards : [];
      }
    };
    return { group, button };
  };
  const withSeeAll = makeGroup(cards, true);
  const withoutSeeAll = makeGroup(allCards, false);
  const chip = {
    classList: { toggle() {} },
    getAttribute(name) { return name === 'data-filter' ? 'Plumbing' : null; },
    setAttribute() {},
    addEventListener(name, callback) { listeners[name] = callback; },
    click() { listeners.click(); }
  };
  const directory = {
    getAttribute() { return null; },
    setAttribute() {},
    querySelectorAll(selector) {
      if (selector === '.chip-rail .chip') return [chip];
      if (selector === '.section3[data-category]') return [withSeeAll.group, withoutSeeAll.group];
      return [];
    }
  };
  const document = {
    readyState: 'loading',
    addEventListener() {},
    querySelector(selector) { return selector === '#directory' ? directory : null; },
    querySelectorAll() { return []; },
    getElementById() { return null; }
  };
  const window = { matchMedia: () => ({ matches: true }) };
  vm.runInNewContext(serviFiltersSource, { window, document, requestAnimationFrame: callback => callback() });

  assert.equal(window.initServiFilters(), true);
  assert.deepEqual(cards.map(card => card.hidden), [false, false, false, true, true]);
  assert.ok(allCards.every(card => !card.hidden), 'groups without See all should not be truncated');

  chip.click();
  assert.deepEqual(cards.map(card => card.hidden), [false, false, false, true, true]);
  assert.equal(withSeeAll.button.hidden, false, 'the See all control should remain available for filtered results');
  withSeeAll.button.click();
  assert.ok(cards.every(card => !card.hidden), 'clicking See all should reveal all matching cards');
});

test('static-only groups stay visible and successful backend loads remove the fallback control', () => {
  const staticSection = makeSection('Static', [{ hidden: false }]);
  staticSection.dataset.databaseBacked = 'false';
  const pendingSection = makeSection('Pending', [{ hidden: false }]);
  const { pageSection, setup } = runOfflineFallback([staticSection, pendingSection]);

  assert.equal(staticSection.cards[0].hidden, false);
  assert.equal(pendingSection.cards[0].hidden, true);
  assert.equal(pageSection.buttons.length, 1);

  pendingSection.dataset.apiLoaded = 'true';
  setup();
  assert.equal(pageSection.buttons.length, 0, 'successful backend loads should remove a stale fallback control');
});

test('one template control only reveals cards inside its own template', () => {
  const firstGroup = makeSection('First', [{ hidden: false }]);
  const secondGroup = makeSection('Second', [{ hidden: false }]);
  const otherTemplateGroup = makeSection('Other template', [{ hidden: false }]);
  const otherTemplate = makePageSection([otherTemplateGroup]);
  const { pageSection } = runOfflineFallback([firstGroup, secondGroup], true, [otherTemplate]);

  assert.equal(pageSection.buttons.length, 1, 'a template should have one inline-card control');
  assert.equal(otherTemplate.buttons.length, 0, 'other templates should not receive this template control');
  assert.equal(firstGroup.cards[0].hidden, true);
  assert.equal(secondGroup.cards[0].hidden, true);
  assert.equal(otherTemplateGroup.cards[0].hidden, false);

  pageSection.buttons[0].click();
  assert.equal(firstGroup.cards[0].hidden, false);
  assert.equal(secondGroup.cards[0].hidden, false);
  assert.equal(otherTemplateGroup.cards[0].hidden, false, 'revealing cards must not change another template');
});

test('community section cards honor hidden when the inline-card control collapses them', () => {
  assert.match(
    globalStyles,
    /\.section4\[hidden\],\s*\.news-card\[hidden\],\s*\.pro-card\[hidden\],\s*\.spotlight-card\[hidden\]\s*\{\s*display:\s*none\s*!important;/
  );
});

test('successfully loaded community cards remain visible online and link to detail pages', () => {
  const section = makeSection('News', [{ hidden: false }]);
  section.dataset.databaseLoaded = 'true';
  const { pageSection } = runOfflineFallback([section], true);
  assert.equal(pageSection.buttons.length, 0);
  assert.equal(section.cards[0].hidden, false);

  assert.match(communitySource, /\/api\/content\/community\?category=/);
  assert.match(communitySource, /community-content-details\.html\?slug=/);
  assert.match(communitySource, /Promise\.all\(communityCategories\.map/);
  assert.match(communitySource, /dataset\.databaseLoaded = 'true'/);
  assert.match(communitySource, /dataset\.backendCardsLoaded = 'true'/);
  assert.match(communitySource, /section\.dataset\.databaseBacked = 'true'/);
});

test('database-backed template loaders refresh fallback state when records load', () => {
  const sharedScriptIndex = indexHtml.indexOf('scripts/commonAI.js');
  const firstTemplateComponentIndex = indexHtml.indexOf('components/eduinfo.js');
  assert.notEqual(sharedScriptIndex, -1);
  assert.notEqual(firstTemplateComponentIndex, -1);
  assert.ok(
    sharedScriptIndex < firstTemplateComponentIndex,
    'the shared card fallback should load before routed template components'
  );
  const fallbackFunction = commonAISource.match(/window\.setupInlineOfflineCardFallback = function \(\) \{[\s\S]*?\r?\n\};/);
  assert.ok(fallbackFunction);
  assert.doesNotMatch(fallbackFunction[0], /navigator\.onLine/);

  assert.match(eduSource, /schoolSection\.dataset\.databaseBacked = 'true'/);
  assert.match(eduSource, /schoolSection\.dataset\.databaseLoaded = 'true';\s*if \(window\.setupInlineOfflineCardFallback\)/);
  assert.match(naviSource, /group\.dataset\.databaseBacked = 'true'/);
  assert.match(naviDirectorySource, /group\.dataset\.apiLoaded = 'true'/);
  assert.match(naviDirectorySource, /window\.setupInlineOfflineCardFallback\(\)/);
  assert.match(serviSource, /group\.dataset\.databaseBacked = 'true'/);
  assert.match(serviDirectorySource, /group\.dataset\.apiLoaded = 'true'/);
  assert.match(serviDirectorySource, /window\.setupInlineOfflineCardFallback\(\)/);
});

test('empty database lists clear template cards after a successful request so deleted records stay deleted', async () => {
  const announcementHtml = '<div class="news-card"><img src="../Data/Images/news/a.jpg" /></div>';
  const storyHtml = '<div class="news-card"><h3>The Ever-devastating Flood Experienced in Yola.</h3></div>';
  const firstContainer = { innerHTML: announcementHtml, classList: { contains: () => true } };
  const secondContainer = { innerHTML: storyHtml, classList: { contains: () => true } };
  const firstSection = {
    dataset: { category: 'community-announcements' },
    querySelector(selector) {
      return selector.includes('.section4-container, .news-cards-container') ? firstContainer : null;
    },
    querySelectorAll() {
      return [];
    }
  };
  const secondSection = {
    dataset: { category: 'top-stories' },
    querySelector(selector) {
      return selector.includes('.section4-container, .news-cards-container') ? secondContainer : null;
    },
    querySelectorAll() {
      return [];
    }
  };
  const sections = [firstSection, secondSection];
  const sectionsByCategory = new Map(sections.map(section => [section.dataset.category, section]));
  const mainContent = { innerHTML: '' };
  const document = {
    head: { appendChild() {} },
    getElementById(id) {
      if (id === 'global-css') return {};
      if (id === 'main-content') return mainContent;
      return null;
    },
    querySelector(selector) {
      const match = selector.match(/data-category="([^"]+)"/);
      return match ? sectionsByCategory.get(match[1]) || null : null;
    },
    querySelectorAll(selector) {
      return selector === '.section3[data-category]'
        ? sections
        : [];
    }
  };
  const window = {
    commonAILoaded: true,
    getApiBase: () => '',
    setupInlineOfflineCardFallback() {}
  };
  const fetch = async (url) => url === 'templates/community.html'
    ? { text: async () => '<main>Community</main>' }
    : { ok: true, json: async () => ({ items: [] }) };
  const context = { window, document, fetch, console };
  vm.runInNewContext(communitySource, context);

  await window.renderSection();

  assert.equal(firstContainer.innerHTML, '');
  assert.equal(secondContainer.innerHTML, '');
  assert.equal(firstSection.dataset.databaseLoaded, 'true');
  assert.equal(secondSection.dataset.databaseLoaded, 'true');
  assert.match(communityTemplate, /src="\.\.\/Data\/Images\/news\/a\.jpg"/);
  assert.match(communityTemplate, /The Ever-devastating Flood Experienced in Yola\./);
  assert.doesNotMatch(communitySource, /FICTIONAL DEMO|fallbackCommunityRecords/);
});

test('community section script can be loaded more than once without global redeclaration errors', () => {
  const window = { commonAILoaded: true };
  const context = { window };

  vm.runInNewContext(communitySource, context);
  vm.runInNewContext(communitySource, context);

  assert.equal(typeof window.renderSection, 'function');
});

test('community admin saves and selects new records with an explicit publish status control', () => {
  const ids = Array.from(adminHtml.matchAll(/\bid="([^"]+)"/g), match => match[1]);
  assert.equal(new Set(ids).size, ids.length, 'admin page element IDs must be unique');
  assert.match(adminHtml, /<select id="record-status">/);
  assert.match(adminSource, /document\.getElementById\('record-status'\)\.value === 'published'/);
  assert.match(adminSource, /loadRecords\(saved && saved\.id\)/);
  assert.match(adminHtml, /<select id="category-filter"/);
  assert.match(adminSource, /request\(id \? '\/api\/admin\/content\/community\//);
  assert.match(adminSource, /method: id \? 'PUT' : 'POST'/);
  assert.match(adminSource, /method: 'DELETE'/);
});

test('all eight community categories have a matching filter, section, admin option, and API category', () => {
  for (const category of communityCategories) {
    assert.match(communityTemplate, new RegExp(`<button[^>]+data-filter="${category}"`));
    assert.match(communityTemplate, new RegExp(`<div class="section3" data-category="${category}">`));
    assert.match(communitySource, new RegExp(`'${category}'`));
    assert.match(adminHtml, new RegExp(`<option value="${category}">`));
    assert.match(communityCategoriesSource, new RegExp(`id: '${category}'`));
  }

  assert.doesNotMatch(communityTemplate, /data-filter="(?:education-youth|environment-sanitation|agriculture-livelihoods|community-services)"/);
  assert.match(communitySource, /\/api\/content\/community\?category=/);
  assert.match(serverSource, /filter\.category = category/);
  assert.match(serverSource, /const filter = \{ status: 'published', published: true \}/);
});

test('all existing inline community cards import once with their original data and order', () => {
  const records = extractCommunityInlineRecords(communityTemplate);
  const counts = records.reduce((result, record) => {
    result[record.category] = (result[record.category] || 0) + 1;
    return result;
  }, {});

  assert.equal(records.length, 67);
  assert.deepEqual(counts, {
    'community-announcements': 10,
    'top-stories': 9,
    'community-organisations': 15,
    'activities-programs': 9,
    'health-services': 3,
    events: 6,
    'sustainable-initiatives': 6,
    'radio-tv-stations': 9
  });
  assert.equal(records[0].image.url, '../Data/Images/news/a.jpg');
  assert.equal(records[0].title.en, 'Community Announcement a');
  assert.equal(records[10].title.en, 'Nigerian govt commissions LCNG fuelling station in Yola, 1st in Northeast');
  assert.equal(records[10].excerpt.en.startsWith('The Nigerian government has commissioned'), true);
  assert.equal(records[10].links[0].label, 'Full report →');
  assert.deepEqual(records.filter(record => record.category === 'top-stories').map(record => record.sortOrder), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.equal(new Set(records.map(record => record.slug)).size, records.length);
});

test('database records use the original card layout for each of the eight categories', async () => {
  const rendered = await renderDatabaseCommunityCards();
  const htmlFor = category => rendered.get(category).container.innerHTML;

  assert.match(htmlFor('community-announcements'), /class="news-card card-interactive anc"/);
  assert.match(htmlFor('community-announcements'), /class="learn-btn"/);
  assert.match(htmlFor('top-stories'), /class="news-card card-interactive"/);
  assert.match(htmlFor('top-stories'), /<div class="content">/);
  assert.match(htmlFor('top-stories'), /Test &lt;Community&gt; Card/);
  assert.match(htmlFor('community-organisations'), /class="section4 cycle-card"/);
  assert.match(htmlFor('community-organisations'), /cycle-img-placeholder/);
  assert.match(htmlFor('activities-programs'), /<div class="section4">/);
  assert.match(htmlFor('health-services'), /<article class="section4">/);
  assert.match(htmlFor('radio-tv-stations'), /class="section4 card-floating"/);
  assert.match(htmlFor('events'), /<div class="section4">/);
  assert.match(htmlFor('sustainable-initiatives'), /<div class="section4">/);
  assert.match(htmlFor('community-announcements'), /href="\/components\/communityinfo\/details\/community-announcement-details\.html\?id=test-community-announcements"/);
  assert.match(htmlFor('top-stories'), /href="\/components\/communityinfo\/details\/news-bulletin-details\.html\?id=test-top-stories"/);
  assert.match(htmlFor('community-organisations'), /href="\/components\/communityinfo\/details\/community-organizations\.html\?id=test-community-organisations"/);
  assert.match(htmlFor('activities-programs'), /href="\/components\/communityinfo\/details\/community-programs\.html\?id=test-activities-programs"/);
  assert.match(htmlFor('radio-tv-stations'), /href="\/components\/communityinfo\/details\/radio-tv-stations\.html\?id=test-radio-tv-stations"/);
  assert.match(htmlFor('events'), /href="\/components\/communityinfo\/details\/events-in-yola\.html\?id=test-events"/);
  assert.match(htmlFor('sustainable-initiatives'), /href="\/components\/communityinfo\/details\/sustainable-initiatives\.html\?id=test-sustainable-initiatives"/);
  assert.match(htmlFor('health-services'), /href="\/components\/communityinfo\/community-content-details\.html\?slug=test-health-services"/);
  assert.match(htmlFor('community-organisations'), /Youth Development NGO · AYV · Since 2014/);
  assert.match(htmlFor('radio-tv-stations'), /State Radio &amp; TV · FM 95\.5/);
  assert.match(htmlFor('sustainable-initiatives'), /Clean Energy · YEDC · 88% complete/);
  assert.doesNotMatch(htmlFor('top-stories'), /href="javascript:/);
  assert.ok(Array.from(rendered.values()).every(({ section }) => section.dataset.databaseLoaded === 'true'));
});

test('community detail pages resolve from CommunityInfo and load category records from the database', () => {
  const detailPages = {
    'community-announcement-details.html': 'community-announcements',
    'news-bulletin-details.html': 'top-stories',
    'community-organizations.html': 'community-organisations',
    'community-programs.html': 'activities-programs',
    'radio-tv-stations.html': 'radio-tv-stations',
    'events-in-yola.html': 'events',
    'sustainable-initiatives.html': 'sustainable-initiatives'
  };

  for (const [file, category] of Object.entries(detailPages)) {
    const html = fs.readFileSync(path.join(communityDetailsDirectory, file), 'utf8');
    assert.match(html, new RegExp("loadCommunityRecordsFromDatabase\\('" + category + "'"));
    assert.match(html, /\/api\/content\/community\?category=/);
    assert.match(html, /item\.details/);
    assert.match(html, /const RECORDS=\{\};/);
    assert.doesNotMatch(html, /components\/naviinfo\/details\/community-detail/);
  }

  const detailRecords = extractCommunityDetailRecords();
  assert.equal(detailRecords.length, 21);
  assert.ok(detailRecords.every(record => record.status === 'draft' && !record.published));
  detailRecords.forEach(record => {
    const group = COMMUNITY_DETAIL_GROUPS[record.category];
    assert.ok(record.details[group]);
    assert.doesNotThrow(() => normalizeCommunityDetails(record.category, record.details));
    assert.equal(new CommunityContent(record).validateSync(), undefined, record.slug + ' should cast to the database schema');
  });
  assert.equal(detailRecords.find(record => record.slug === 'jimeta-flyover').details.news.takeaways.length, 3);
  assert.equal(detailRecords.find(record => record.slug === 'gotel-radio-tv').details.station.contactLines.length, 3);
  assert.match(adminHtml, /id="category-details"/);
  assert.match(adminSource, /details,/);
  assert.match(adminSource, /item\.details/);
});

test('category-specific community fields are modeled, validated, and serialized by their matching detail group', () => {
  for (const [category, group] of Object.entries(COMMUNITY_DETAIL_GROUPS)) {
    const schema = CommunityContent.schema.path('details').schema.path(group).schema;
    const schemaFields = Object.keys(schema.paths).filter(field => field !== '_id');
    assert.deepEqual(schemaFields.sort(), [...COMMUNITY_DETAIL_FIELDS[group]].sort());
    assert.ok(adminSource.includes(group + ': {'), 'admin editor should expose the ' + group + ' field group');
    for (const field of COMMUNITY_DETAIL_FIELDS[group]) {
      assert.ok(adminSource.includes(field + ':'), 'admin editor should expose the ' + field + ' database field');
    }
    assert.deepEqual(
      normalizeCommunityDetails(category, { [group]: { [COMMUNITY_DETAIL_FIELDS[group][0]]: 'value' } }),
      { [group]: { [COMMUNITY_DETAIL_FIELDS[group][0]]: 'value' } }
    );
    assert.throws(
      () => normalizeCommunityDetails(category, { [group]: { unknownField: 'value' } }),
      /Unknown .* detail field/
    );
    const objectArrayField = Object.entries(COMMUNITY_DETAIL_ARRAY_FIELDS[group])
      .find(([, fields]) => Array.isArray(fields));
    if (objectArrayField) {
      const [field, fields] = objectArrayField;
      assert.throws(
        () => normalizeCommunityDetails(category, { [group]: { [field]: [{ unknownNestedField: 'value' }] } }),
        /Unknown .* field/
      );
      assert.equal(
        normalizeCommunityDetails(category, { [group]: { [field]: [Object.fromEntries(fields.map(key => [key, 'value']))] } })[group][field].length,
        1
      );
    }
    const wrongGroup = group === 'organization' ? 'program' : 'organization';
    assert.throws(
      () => normalizeCommunityDetails(category, { [wrongGroup]: {} }),
      /must use the/
    );
  }
});

test('new community records default to published without changing the existing-record status control', () => {
  assert.match(adminHtml, /<option value="published" selected>Published<\/option>/);
  assert.match(adminSource, /document\.getElementById\('record-status'\)\.value = 'published'/);
  assert.match(serverSource, /status: requestBody\.status \|\| 'published'/);
  assert.match(serverSource, /published: requestBody\.status \? requestBody\.published : true/);
  assert.match(serverSource, /app\.put\('\/api\/admin\/content\/community\/:id'/);
});