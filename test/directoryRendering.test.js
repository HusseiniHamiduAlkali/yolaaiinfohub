const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const naviScript = fs.readFileSync(path.join(__dirname, '../components/naviinfo/scripts/naviDirectory.js'), 'utf8');
const serviScript = fs.readFileSync(path.join(__dirname, '../components/serviinfo/scripts/serviDirectory.js'), 'utf8');
const serviAvailability = require('../components/serviinfo/scripts/serviAvailability');
const searchHandlerScript = fs.readFileSync(path.join(__dirname, '../scripts/searchHandler.js'), 'utf8');
const dealzLoaderScript = fs.readFileSync(path.join(__dirname, '../components/dealzinfo.js'), 'utf8');
const dealzTemplate = fs.readFileSync(path.join(__dirname, '../templates/dealz.html'), 'utf8');

test('locally managed filter chips are left to their page component', () => {
  let filterRailQueries = 0;
  const filterRail = { dataset: { filterHandler: 'local' } };
  const document = {
    addEventListener() {},
    getElementById() { return {}; },
    querySelector(selector) {
      if (selector === '.filter-chips[data-filter-handler="local"]') {
        filterRailQueries += 1;
        return filterRail;
      }
      return null;
    }
  };
  const context = {
    document,
    window: {},
    MutationObserver: class {
      observe() {}
    }
  };
  vm.runInNewContext(searchHandlerScript, context);

  context.initializeSearchHandlers();

  let prevented = false;
  let propagationStopped = false;
  const chip = { closest: () => filterRail };
  context.handleFilterChipClick({
    target: { closest: () => chip },
    preventDefault() { prevented = true; },
    stopPropagation() { propagationStopped = true; }
  });

  assert.ok(filterRailQueries > 0);
  assert.equal(prevented, false);
  assert.equal(propagationStopped, false);
});

test('Dealz filter targets activate matching chips without navigating away', async () => {
  const categories = ['All', 'Prices', 'Compare', 'Markets', 'Trends', 'Calendar', 'Currency', 'Submit'];
  const sections = categories.map(category => ({
    dataset: { category },
    hidden: false,
    setAttribute() {},
    scrollIntoView() {}
  }));
  const chips = categories.map(filter => {
    const listeners = {};
    let active = false;
    return {
      dataset: { filter },
      classList: { toggle(_name, selected) { active = selected; } },
      setAttribute() {},
      addEventListener(type, listener) { listeners[type] = listener; },
      click() { listeners.click(); },
      get active() { return active; }
    };
  });
  const mainContent = {
    addEventListener(_type, listener) { this.clickHandler = listener; },
    removeEventListener() {},
    contains() { return true; }
  };
  const document = {
    getElementById(id) { return id === 'main-content' ? mainContent : {}; },
    querySelectorAll(selector) {
      if (selector === '#main-content main.section3[data-category]') return sections;
      if (selector === '#main-content [data-filter]') return chips;
      return [];
    },
    querySelector() { return null; }
  };
  const window = {
    commonAILoaded: true,
    addEventListener() {},
    dispatchEvent() {}
  };
  const location = { href: 'https://example.test/?section=dealzinfo', search: '' };
  let pushedUrl = '';
  const context = {
    document,
    window,
    location,
    history: { pushState(_state, _title, url) { pushedUrl = url; } },
    URL,
    URLSearchParams,
    CustomEvent: class {},
    fetch: async () => ({ ok: true, text: async () => '' }),
    console: { error() {}, warn() {} }
  };
  vm.runInNewContext(dealzLoaderScript, context, {
    importModuleDynamically: async () => ({})
  });
  await window.renderSection();

  for (const targetCategory of ['Prices', 'Markets', 'Trends']) {
    let prevented = false;
    const target = { dataset: { filterTarget: targetCategory } };
    mainContent.clickHandler({
      target: { closest: () => target },
      preventDefault() { prevented = true; }
    });

    assert.equal(prevented, true);
    assert.equal(chips.find(chip => chip.dataset.filter === targetCategory).active, true);
    assert.equal(sections.find(section => section.dataset.category === targetCategory).hidden, false);
    assert.match(pushedUrl, new RegExp(`dealzPage=${targetCategory.toLowerCase()}`));
  }
});

test('Dealz category controls activate chips without navigation links', () => {
  const controls = dealzTemplate.match(/<button\b[^>]*data-filter-target="[^"]*"[^>]*>[\s\S]*?<\/button>/g) || [];
  const expectedTargets = [
    ['Browse prices', 'Prices'],
    ['Explore covered markets', 'Markets'],
    ['View price trends', 'Trends'],
    ['All prices', 'Prices'],
    ['All alerts', 'Alerts'],
    ['All markets', 'Markets'],
    ['Modibbo Adama Central Market Yola', 'Markets'],
    ['Browse reported prices', 'Prices'],
    ['How to list a business', 'Submit'],
    ['Read the price-reporting guide', 'Submit'],
  ];

  for (const [label, target] of expectedTargets) {
    assert.ok(controls.some(control => control.includes(label) && control.includes(`data-filter-target="${target}"`)), `${label} should activate ${target}`);
  }
  assert.ok(controls.every(control => !/\bhref=/.test(control)));
});

test('Dealz briefing uses verified reports or asks for an explicitly fictional preview', async () => {
  const { buildMarketBriefingRequest, extractGeminiText } = await import('../components/dealzinfo/public/js/features/briefing.mjs');
  const preview = buildMarketBriefingRequest([]);
  assert.equal(preview.fictional, true);
  assert.match(preview.prompt, /fictional/i);
  assert.match(preview.prompt, /not based on published prices/i);

  const reported = buildMarketBriefingRequest([
    {
      commodity: { name: 'Rice' },
      market: { name: 'Yola Central Market' },
      record: { status: 'VERIFIED', price: 2500, unit: 'kg', date: '2026-12-20' },
    },
    {
      commodity: { name: 'Unverified beans' },
      market: { name: 'Unverified market' },
      record: { status: 'PENDING', price: 1, unit: 'kg', date: '2026-12-20' },
    },
  ]);
  assert.equal(reported.fictional, false);
  assert.match(reported.prompt, /Yola Central Market/);
  assert.doesNotMatch(reported.prompt, /Unverified beans/);
  assert.equal(
    extractGeminiText({ candidates: [{ content: { parts: [{ text: 'Rice was reported at the listed market.' }] } }] }),
    'Rice was reported at the listed market.',
  );
  assert.throws(() => extractGeminiText({ candidates: [] }), /empty market briefing/);
});

test('ServiInfo availability follows the weekly schedule in Yola local time', () => {
  const professional = {
    availability: 'available',
    hours: 'Mon-Fri 8am-6pm; Sat 9am-1pm; Sun closed'
  };
  assert.equal(serviAvailability.isAvailable(professional, new Date('2026-11-30T08:00:00Z')), true);
  assert.equal(serviAvailability.isAvailable(professional, new Date('2026-11-30T17:01:00Z')), false);
  assert.equal(serviAvailability.isAvailable(professional, new Date('2026-11-29T09:00:00Z')), false);
  assert.equal(serviAvailability.isAvailable(
    { availability: 'available', hours: 'Sun closed' },
    new Date('2026-11-30T08:00:00Z')
  ), false);
  assert.equal(serviAvailability.isAvailable(
    { availability: 'busy', hours: 'Mon-Fri 8am-6pm' },
    new Date('2026-11-30T08:00:00Z')
  ), false);
});

class FakeContainer {
  constructor(html) {
    this.html = html;
    this.cards = [];
  }

  get innerHTML() { return this.html; }

  set innerHTML(value) {
    this.html = value;
    this.cards = [];
  }

  querySelectorAll(selector) {
    return selector === 'article[data-place-id]' ? this.cards : [];
  }

  appendChild(card) {
    card.container = this;
    this.cards.push(card);
    this.html += card.html;
    return card;
  }

  insertAdjacentHTML(_position, html) {
    this.html += html;
  }
}

function response(ok, body) {
  return { ok, json: async () => body };
}

function runNavi(fetch, category, staticDetail) {
  const container = new FakeContainer('STATIC NAVI CARD');
  const staticArticle = staticDetail && {
    dataset: { placeId: staticDetail.slug },
    querySelector(selector) {
      if (selector !== '.place-details-actions a') return null;
      return { getAttribute: () => staticDetail.href };
    }
  };
  const group = {
    dataset: { category: category || 'Banks', databaseBacked: 'true' },
    querySelector: () => container,
    querySelectorAll(selector) {
      return selector === 'article[data-place-id]' && staticArticle ? [staticArticle] : [];
    }
  };
  let fallbackRefreshes = 0;
  const window = {
    API_BASE: 'https://api.example.test',
    location: { hostname: 'example.test' },
    initializeSearchHandlers() {},
    initYolaGoogleMap() {},
    setupInlineOfflineCardFallback() { fallbackRefreshes += 1; }
  };
  const document = {
    querySelectorAll(selector) {
      if (selector === '.section3[data-category]') return [group];
      if (selector === '.section3[data-category] article[data-place-id]' && staticArticle) return [staticArticle];
      return [];
    },
    createElement() {
      const holder = { firstElementChild: null };
      Object.defineProperty(holder, 'innerHTML', {
        set(html) {
          const match = html.match(/data-place-id="([^"]*)"/);
          holder.firstElementChild = {
            html,
            dataset: { placeId: match ? match[1] : '' }
          };
        }
      });
      return holder;
    }
  };
  vm.runInNewContext(naviScript, {
    window,
    document,
    fetch,
    console: { error() {} },
    URLSearchParams
  });
  return { load: window.loadNaviDirectory, container, group, getFallbackRefreshes: () => fallbackRefreshes };
}

function runServi(fetch, cardDataCache, inlineHours) {
  const containers = [
    new FakeContainer('STATIC PLUMBING CARD'),
    new FakeContainer('STATIC ELECTRICAL CARD')
  ];
  const inlineCards = (inlineHours || ['', '']).map(hours => {
    const meta = { html: '', insertAdjacentHTML(_position, html) { this.html += html; } };
    return {
      dataset: {},
      getAttribute(name) { return name === 'data-hours' ? hours : null; },
      querySelector(selector) { return selector === '.pro-meta' ? meta : null; },
      meta
    };
  });
  const groups = ['Plumbing', 'Electrical'].map((category, index) => ({
    dataset: { category, databaseBacked: 'true' },
    querySelector: () => containers[index]
  }));
  const directory = {
    dataset: {},
    querySelectorAll(selector) {
      if (selector === '.section4-container') return containers;
      if (selector === '.section3[data-category]') return groups;
      if (selector === '.pro-card') return inlineCards;
      return [];
    }
  };
  const errorState = { hidden: true, textContent: '' };
  let fallbackRefreshes = 0;
  const document = {
    getElementById(id) {
      return id === 'directory' ? directory : id === 'directoryError' ? errorState : null;
    }
  };
  const window = {
    API_BASE: 'https://api.example.test',
    API_BASE_CANDIDATES: ['https://api.example.test', 'https://backup.example.test'],
    location: { hostname: 'example.test' },
    cardDataCache,
    serviAvailability,
    setupInlineOfflineCardFallback() { fallbackRefreshes += 1; },
    initServiFilters() {}
  };
  vm.runInNewContext(serviScript, {
    window,
    document,
    fetch,
    console: { error() {} }
  });
  return {
    load: window.loadServiDirectory,
    containers,
    directory,
    errorState,
    groups,
    inlineCards,
    getFallbackRefreshes: () => fallbackRefreshes
  };
}

test('NaviInfo keeps static cards and marks database fetch failures', async () => {
  const { load, container, group, getFallbackRefreshes } = runNavi(async () => { throw new Error('offline'); });

  assert.equal(await load(), false);
  assert.equal(container.innerHTML, 'STATIC NAVI CARD');
  assert.equal(group.dataset.databaseFetchFailed, 'true');
  assert.equal(getFallbackRefreshes(), 1);

  const invalid = runNavi(async () => response(true, {}));
  assert.equal(await invalid.load(), false);
  assert.equal(invalid.container.innerHTML, 'STATIC NAVI CARD');
  assert.equal(invalid.group.dataset.databaseFetchFailed, 'true');
});

test('NaviInfo replaces static cards with database results, including an empty result', async () => {
  const item = {
    slug: 'yola-bank',
    displayName: 'Yola Bank',
    category: 'Banks',
    area: 'Yola',
    coordinates: {}
  };
  const loaded = runNavi(async () => response(true, { items: [item] }));

  assert.equal(await loaded.load(), true);
  assert.doesNotMatch(loaded.container.innerHTML, /STATIC NAVI CARD/);
  assert.match(loaded.container.innerHTML, /Yola Bank/);
  assert.equal(loaded.group.dataset.apiLoaded, 'true');
  assert.equal(loaded.getFallbackRefreshes(), 1, 'successful directory loads should refresh the fallback control');

  const empty = runNavi(async () => response(true, { items: [] }));
  assert.equal(await empty.load(), true);
  assert.equal(empty.container.innerHTML, '');
});

test('NaviInfo database cards link to their matching rich detail pages by slug', async () => {
  const cases = [
    {
      item: { slug: 'guarantee-trust-gt-bank-yola', displayName: 'GT Bank', category: 'Banks', detailProfileType: 'bank' },
      href: '/components/naviinfo/details/banks-details.html?id=guarantee-trust-gt-bank-yola'
    },
    {
      item: {
        slug: 'yola-central-pharmacy',
        displayName: 'Yola Central Pharmacy',
        category: 'Healthcare',
        subcategory: 'Pharmacies',
        detailProfileType: 'healthcare',
        healthcareProfile: { type: 'pharmacy' }
      },
      href: '/components/naviinfo/details/pharmacy-details.html?id=yola-central-pharmacy'
    },
    {
      item: {
        slug: 'specialist-hospital-yola',
        displayName: 'Specialist Hospital',
        category: 'Healthcare',
        detailProfileType: 'healthcare',
        healthcareProfile: { type: 'secondaryHospital' }
      },
      href: '/components/naviinfo/details/secondary-healthcare-details.html?id=specialist-hospital-yola'
    },
    {
      item: {
        slug: 'clinical-diagnostics-yola',
        displayName: 'Clinical Diagnostics Centre',
        category: 'Laboratories',
        subcategory: 'Laboratories & Clinical Test Centres',
        detailProfileType: 'laboratory'
      },
      href: '/components/naviinfo/details/laboratory-details.html?id=clinical-diagnostics-yola'
    },
    {
      item: {
        slug: 'adamawa-state-secretariat-yola',
        displayName: 'Adamawa State Secretariat',
        category: 'Government',
        subcategory: 'Government Offices & Public Services',
        detailProfileType: 'governmentOffice'
      },
      href: '/components/naviinfo/details/government-offices-details.html?id=adamawa-state-secretariat-yola'
    },
    {
      item: {
        slug: 'yola-intercity-bus-terminal',
        displayName: 'Yola Intercity Bus Terminal',
        category: 'Agents',
        subcategory: 'Flights',
        description: 'Intercity bus transport terminal',
        detailProfileType: 'flightAgent'
      },
      href: '/components/naviinfo/details/transport-agents-details.html?id=yola-intercity-bus-terminal'
    },
    {
      item: {
        slug: 'new-airline-agent',
        displayName: 'New Airline',
        category: 'Agents',
        subcategory: 'Flights',
        description: 'Domestic flight bookings with airport transfer availability',
        detailProfileType: 'flightAgent'
      },
      href: '/components/naviinfo/details/flight-agents-details.html?id=new-airline-agent'
    },
    {
      item: { slug: 'misc-agent', displayName: 'Miscellaneous Agent', category: 'Agents', detailProfileType: 'generic' },
      href: '/components/naviinfo/details/generic-details.html?id=misc-agent'
    },
    {
      item: { slug: 'health-facility', displayName: 'Health Facility', category: 'Medical Facilities', detailProfileType: 'healthcare' },
      href: '/components/naviinfo/details/primary-healthcare-details.html?id=health-facility'
    }
  ];

  for (const { item, href } of cases) {
    const loaded = runNavi(async () => response(true, { items: [item] }), item.category);

    assert.equal(await loaded.load(), true);
    const escapedHref = href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/&/g, '&amp;');
    assert.match(loaded.container.innerHTML, new RegExp('href="' + escapedHref + '"'));
    assert.doesNotMatch(loaded.container.innerHTML, /href="\/navi\//);
  }

  const transportSlug = 'adamawa-sunshine-motor-park';
  const transport = runNavi(
    async () => response(true, {
      items: [{
        slug: transportSlug,
        displayName: 'Adamawa Sunshine Motor Park',
        category: 'Agents',
        detailProfileType: 'generic'
      }]
    }),
    'Agents'
  );

  assert.equal(await transport.load(), true);
  assert.match(
    transport.container.innerHTML,
    /href="\/components\/naviinfo\/details\/transport-agents-details\.html\?id=adamawa-sunshine-motor-park"/
  );
  assert.doesNotMatch(transport.container.innerHTML, /flight-agents-details\.html|generic-details\.html/);
});

test('NaviInfo creates missing See all buttons for database categories and limits collapsed cards to three', () => {
  const componentSource = fs.readFileSync(path.join(__dirname, '../components/naviinfo.js'), 'utf8');
  const functionMatch = componentSource.match(/function initExpandableCardSections\(\) \{[\s\S]*?\r?\n  \}\r?\n\r?\n    return fetch/);
  assert.ok(functionMatch, 'Navi expandable-card initializer should exist');

  function makeCard() {
    const classes = new Set();
    return {
      hidden: false,
      dataset: {},
      classList: {
        toggle(name, enabled) {
          if (enabled) classes.add(name);
          else classes.delete(name);
        },
        contains(name) { return classes.has(name); }
      }
    };
  }

  function makeGroup(cardCount) {
    const cards = Array.from({ length: cardCount }, makeCard);
    const container = {
      querySelectorAll: () => cards,
      insertAdjacentElement(_position, button) { this.button = button; }
    };
    const header = { appendChild(button) { this.button = button; } };
    const group = {
      querySelector(selector) {
        if (selector === '.section4-container') return container;
        if (selector === '.section3-head') return header;
        return null;
      }
    };
    return { group, cards, header, container };
  }

  const many = makeGroup(5);
  many.cards[0].dataset.inlineFallbackHidden = 'true';
  const few = makeGroup(2);
  const document = {
    querySelectorAll: () => [many.group, few.group],
    createElement() {
      const listeners = {};
      return {
        dataset: {},
        hidden: false,
        className: '',
        setAttribute(name, value) { this[name] = value; },
        addEventListener(name, callback) { listeners[name] = callback; },
        click() { listeners.click(); }
      };
    }
  };
  vm.runInNewContext(functionMatch[0].replace(/\r?\n\r?\n    return fetch$/, '') + '\ninitExpandableCardSections();', { document });

  const button = many.header.button;
  assert.ok(button, 'category without a static button should get one');
  assert.equal(button.hidden, false);
  assert.equal(button.textContent, 'See all (5)');
  assert.deepEqual(many.cards.map(card => card.hidden), [true, false, false, true, true]);

  button.click();
  assert.equal(button.textContent, 'Show less');
  assert.equal(button.getAttribute ? button.getAttribute('aria-expanded') : button['aria-expanded'], 'true');
  assert.deepEqual(many.cards.map(card => card.hidden), [true, false, false, false, false]);

  button.click();
  assert.equal(button.textContent, 'See all (5)');
  assert.deepEqual(many.cards.map(card => card.hidden), [true, false, false, true, true]);
  assert.equal(few.header.button.hidden, true);
  assert.deepEqual(few.cards.map(card => card.hidden), [false, false]);
});

test('Community news stays outside See all and supports click-to-reveal inline cards', () => {
  const communitySource = fs.readFileSync(path.join(__dirname, '../components/communityinfo.js'), 'utf8');
  const commonSource = fs.readFileSync(path.join(__dirname, '../scripts/commonAI.js'), 'utf8');
  const template = fs.readFileSync(path.join(__dirname, '../templates/community.html'), 'utf8');
  const newsSections = template.match(/<div class="section3" data-category="(?:community-announcements|top-stories)">[\s\S]*?(?=<div class="section3"|$)/g) || [];
  assert.equal(newsSections.length, 2);
  newsSections.forEach(section => assert.doesNotMatch(section, /class="see-all"/));
  assert.match(communitySource, /group\.dataset\.category === 'News' \|\| container\.classList\.contains\('news-cards-container'\)/);

  const offlineFunction = commonSource.match(/window\.setupInlineOfflineCardFallback = function \(\) \{[\s\S]*?\r?\n\};/);
  assert.ok(offlineFunction, 'offline card fallback initializer should exist');

  function makeSection(category, isNews) {
    const card = { hidden: false, dataset: {}, remove() {} };
    const container = {
      parentNode: {
        insertBefore(button) { section.button = button; }
      }
    };
    const section = {
      dataset: { category, databaseBacked: 'true', databaseFetchFailed: 'true' },
      lastElementChild: container,
      querySelector(selector) {
        return isNews && selector === '.news-cards-container' ? container : null;
      },
      querySelectorAll(selector) {
        return selector === '.inline-card-skeleton--card' ? [] : [card];
      }
    };
    return { section, card };
  }

  const news = makeSection('News', true);
  const organizations = makeSection('Organisations', false);
  const pageSection = {
    dataset: {},
    groups: [news.section, organizations.section],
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
  pageSection.groups.forEach(group => { group.parentNode = parentNode; });
  const document = {
    querySelectorAll(selector) {
      if (selector === '.section3[data-category]') return pageSection.groups;
      if (selector === '.offline-inline-cards-button') return pageSection.buttons;
      return [];
    },
    getElementById(id) {
      return id === 'main-content' ? pageSection : null;
    },
    createElement() {
      const listeners = {};
      return {
        dataset: {},
        style: {},
        hidden: false,
        setAttribute() {},
        addEventListener(name, callback) { listeners[name] = callback; }
      };
    }
  };
  const window = {};
  vm.runInNewContext(offlineFunction[0] + '\nwindow.setupInlineOfflineCardFallback();', {
    window,
    document,
    navigator: { onLine: false },
    Array
  });

  assert.equal(news.card.hidden, true);
  assert.equal(organizations.card.hidden, true);
  assert.equal(pageSection.buttons.length, 1, 'a page section should have one offline-card control');
  assert.equal(pageSection.buttons[0].textContent, 'Show inline cards');
});

test('transport detail page is standalone, database-backed, and used by every static transport card', () => {
  const htmlPath = path.join(__dirname, '../components/naviinfo/details/transport-agents-details.html');
  const html = fs.readFileSync(htmlPath, 'utf8');
  const inlineScript = html.match(/<script>([\s\S]*?)<\/script>/i);
  const template = fs.readFileSync(path.join(__dirname, '../templates/navi.html'), 'utf8');
  const transportSlugs = [
    'fresh-air-mass-transit-bus-stops',
    'keke-napep-tricycle-loading-points',
    'adamawa-sunshine-motor-park',
    'sauki-motor-park-jimeta-yola',
    'jamubutu-motor-park-yola',
    'young-shall-grow-motors',
    'lamido-aliyu-musdafa-int-l-airport-yola'
  ];

  assert.ok(inlineScript, 'transport details template should load its own record renderer');
  assert.doesNotThrow(() => new vm.Script(inlineScript[1]));
  for (const section of ['services-card', 'routes-card', 'hours-card', 'contact-card', 'gallery-card', 'facts']) {
    assert.match(html, new RegExp('id="' + section + '"'));
  }
  for (const slug of transportSlugs) {
    assert.match(
      template,
      new RegExp('transport-agents-details\\.html\\?id=' + slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    );
    assert.doesNotMatch(
      template,
      new RegExp('flight-agents-details\\.html\\?id=' + slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    );
  }
});

test('ServiInfo keeps static cards and marks database fetch failures', async () => {
  const { load, containers, errorState, groups } = runServi(async () => { throw new Error('offline'); });

  assert.equal(await load(), false);
  assert.equal(containers[0].innerHTML, 'STATIC PLUMBING CARD');
  assert.equal(containers[1].innerHTML, 'STATIC ELECTRICAL CARD');
  assert.equal(errorState.hidden, false);
  assert.ok(groups.every(group => group.dataset.databaseFetchFailed === 'true'));

  const invalid = runServi(async () => response(true, {}));
  assert.equal(await invalid.load(), false);
  assert.equal(invalid.containers[0].innerHTML, 'STATIC PLUMBING CARD');
  assert.equal(invalid.containers[1].innerHTML, 'STATIC ELECTRICAL CARD');

  const unavailable = runServi(async () => response(false, { error: 'offline' }));
  assert.equal(await unavailable.load(), false);
  assert.equal(unavailable.containers[0].innerHTML, 'STATIC PLUMBING CARD');
  assert.equal(unavailable.containers[1].innerHTML, 'STATIC ELECTRICAL CARD');
});

test('ServiInfo profile keeps its skeleton visible until the selected profile loads', async () => {
  const profileHtml = fs.readFileSync(path.join(__dirname, '../components/serviinfo/servi-profile.html'), 'utf8');
  const inlineScript = Array.from(profileHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)).pop()[1];
  assert.match(profileHtml, /class="profile-skeleton" role="status"/);
  const requests = [];
  const attributes = { 'data-profile-loading': 'true', 'aria-busy': 'true' };
  const main = {
    innerHTML: 'PROFILE SKELETON',
    addEventListener() {},
    removeAttribute(name) { delete attributes[name]; },
    setAttribute(name, value) { attributes[name] = value; }
  };
  const description = { setAttribute() {} };
  const context = {
    URLSearchParams,
    document: {
      title: '',
      querySelector(selector) {
        if (selector === '.page-content') return main;
        if (selector === 'meta[name="description"]') return description;
        return null;
      }
    },
    fetch(url) {
      return new Promise(resolve => requests.push({ url, resolve }));
    },
    localStorage: { getItem() { return 'en'; } },
    location: { pathname: '/components/serviinfo/servi-profile.html', search: '?slug=selected-professional' },
    window: {
      getApiBase() { return 'https://api.example.test'; },
      getAppLanguage() { return 'en'; },
      serviAvailability: { isAvailable() { return true; } }
    }
  };

  vm.runInNewContext(inlineScript, context);
  assert.match(requests[0].url, /\/selected-professional\?/);
  assert.equal(main.innerHTML, 'PROFILE SKELETON');
  assert.deepEqual(attributes, { 'data-profile-loading': 'true', 'aria-busy': 'true' });

  requests[0].resolve({
    ok: true,
    json: async () => ({
      item: {
        displayName: 'Selected Professional',
        profession: 'Plumber',
        category: 'Home Services',
        slug: 'selected-professional',
        areas: []
      }
    })
  });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(requests.length, 2);
  assert.equal(main.innerHTML, 'PROFILE SKELETON');

  requests[1].resolve({ ok: true, json: async () => ({ items: [] }) });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(attributes['data-profile-loading'], undefined);
  assert.equal(attributes['aria-busy'], 'false');
  assert.match(main.innerHTML, /Selected Professional/);
});

test('ServiInfo makes only one API request and keeps static cards when it fails', async () => {
  const calls = [];
  const loaded = runServi(async url => {
    calls.push(url);
    throw new Error('offline');
  }, null, ['Mon-Fri 8am-6pm', '']);

  assert.equal(await loaded.load(), false);
  assert.deepEqual(calls, ['https://api.example.test/api/content/professionals?limit=200']);
  assert.equal(loaded.containers[0].innerHTML, 'STATIC PLUMBING CARD');
  assert.equal(loaded.containers[1].innerHTML, 'STATIC ELECTRICAL CARD');
  assert.match(loaded.inlineCards[0].meta.html, /Hours: Mon-Fri 8am-6pm/);
  assert.match(loaded.inlineCards[1].meta.html, /Hours: Contact to confirm/);
});

test('ServiInfo replaces static cards with database results, including an empty result', async () => {
  const item = {
    displayName: 'Yola Plumbing',
    profession: 'Plumber',
    category: 'Plumbing',
    slug: 'yola-plumbing',
    areas: ['Yola']
  };
  const loaded = runServi(async () => response(true, { items: [item] }));

  assert.equal(await loaded.load(), true);
  assert.doesNotMatch(loaded.containers[0].innerHTML, /STATIC PLUMBING CARD/);
  assert.match(loaded.containers[0].innerHTML, /Yola Plumbing/);
  assert.equal(loaded.containers[1].innerHTML, '');
  assert.equal(loaded.directory.dataset.apiLoaded, 'true');
  assert.ok(loaded.groups.every(group => group.dataset.apiLoaded === 'true'));
  assert.ok(loaded.groups.every(group => group.dataset.databaseFetchFailed === undefined));
  assert.equal(loaded.getFallbackRefreshes(), 1, 'successful directory loads should refresh the fallback control');

  const empty = runServi(async () => response(true, { items: [] }));
  assert.equal(await empty.load(), true);
  assert.equal(empty.containers[0].innerHTML, '');
  assert.equal(empty.containers[1].innerHTML, '');
});

test('ServiInfo cards show working hours and schedule-based availability', async () => {
  const item = {
    displayName: 'Scheduled Yola Plumber',
    profession: 'Plumber',
    category: 'Plumbing',
    slug: 'scheduled-yola-plumber',
    areas: ['Yola South'],
    yearsExperience: 0,
    availability: 'available',
    hours: 'Mon-Fri 8am-6pm; Sat 9am-1pm; Sun closed'
  };
  const loaded = runServi(async () => response(true, { items: [item] }));

  assert.equal(await loaded.load(), true);
  assert.match(loaded.containers[0].innerHTML, /fa-clock/);
  assert.match(loaded.containers[0].innerHTML, /Hours: Mon-Fri 8am-6pm; Sat 9am-1pm; Sun closed/);
  assert.match(loaded.containers[0].innerHTML, /Unavailable|Available/);
  assert.doesNotMatch(loaded.containers[0].innerHTML, />Busy</);
});

test('ServiInfo renders the shared card cache result without fetching again', async () => {
  const item = {
    displayName: 'Cached Yola Plumbing',
    profession: 'Plumber',
    category: 'Plumbing',
    slug: 'cached-yola-plumbing',
    areas: ['Yola']
  };
  const loaded = runServi(
    async () => { throw new Error('section navigation should not fetch'); },
    { professionals: async () => ({ items: [item] }) }
  );

  assert.equal(await loaded.load(), true);
  assert.match(loaded.containers[0].innerHTML, /Cached Yola Plumbing/);
  assert.equal(loaded.directory.dataset.apiLoaded, 'true');
});
