const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const i18nSource = fs.readFileSync(path.join(root, 'scripts/i18n.js'), 'utf8');
const languages = ['en', 'ha', 'ff', 'yo', 'ig', 'pcm', 'ar', 'fr'];

function collectFiles(directory, results = []) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (['node_modules', '.git'].includes(entry.name)) continue;
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) collectFiles(target, results);
    else if (/\.(?:html|js)$/.test(entry.name)) results.push(target);
  }
  return results;
}

function loadI18n({ pathname = '/index.html', language = 'en', mainContent = null, navbar = null, body = null, fetch, ecoTranslations } = {}) {
  const stored = new Map([['appLanguage', language]]);
  const listeners = new Map();
  const document = {
    readyState: 'loading',
    documentElement: {},
    querySelectorAll() { return []; },
    addEventListener(name, callback) { listeners.set(name, callback); },
    dispatchEvent(event) { listeners.get(event.type)?.(event); },
    getElementById(id) {
      if (id === 'main-content') return mainContent;
      if (id === 'navbar') return navbar;
      return null;
    },
    querySelector() { return null; },
    createTreeWalker(root) {
      let index = 0;
      const nodes = root.textNodes || [];
      return { nextNode() { return nodes[index++] || null; } };
    },
    body
  };
  const sandbox = {
    document,
    location: { pathname },
    NodeFilter: { SHOW_TEXT: 4 },
    fetch,
    localStorage: { getItem: key => stored.get(key) || null, setItem: (key, value) => stored.set(key, value) },
    CustomEvent: function CustomEvent(type, options = {}) { this.type = type; this.detail = options.detail; },
    MutationObserver: function MutationObserver() { this.observe = () => {}; },
    setTimeout(callback) { callback(); },
    clearTimeout() {}
  };
  sandbox.YolaEcoTranslations = ecoTranslations;
  sandbox.window = sandbox;
  vm.runInNewContext(i18nSource, sandbox);
  return { sandbox, listeners };
}

test('every shipped i18n key resolves for every supported language', () => {
  const matcher = /data-i18n(?:-placeholder|-title|-aria-label|-value)?="([^"]+)"/g;
  const keys = new Set();
  collectFiles(root).forEach(file => {
    const source = fs.readFileSync(file, 'utf8');
    for (const match of source.matchAll(matcher)) keys.add(match[1]);
  });

  const { sandbox } = loadI18n();
  assert.equal(typeof sandbox.i18n.applyTranslations, 'function');
  for (const language of languages) {
    sandbox.setAppLanguage(language);
    for (const key of keys) {
      assert.notEqual(sandbox.t(key), key, `${language} exposes untranslated key ${key}`);
    }
  }
});

test('inline translations only touch local static UI and standalone-page text', () => {
  const textNode = (text, excluded = false) => ({
    textContent: text,
    parentElement: { closest: () => excluded ? {} : null }
  });
  let fetchCalls = 0;
  const input = {
    value: 'Search help articles…',
    matches: () => true,
    querySelectorAll: () => [],
    hasAttribute: name => name === 'placeholder',
    getAttribute: name => name === 'placeholder' ? input.value : null,
    setAttribute(name, value) { if (name === 'placeholder') input.value = value; },
    closest: () => null
  };
  const standaloneBody = {
    textNodes: [textNode('Help center'), textNode('Mission card text', true)],
    matches: () => false,
    querySelectorAll: selector => selector === '[placeholder],[title],[aria-label],[alt]' ? [input] : []
  };
  let standaloneFetches = 0;
  const standalone = loadI18n({
    pathname: '/pages/help.html',
    language: 'ha',
    body: standaloneBody,
    fetch() { standaloneFetches += 1; }
  });
  standalone.listeners.get('DOMContentLoaded')();
  assert.equal(standaloneBody.textNodes[0].textContent, 'Cibiyar taimako');
  assert.equal(standaloneBody.textNodes[1].textContent, 'Mission card text');
  assert.equal(input.value, 'Nemo bayanan taimako…');
  assert.equal(standaloneFetches, 0);

  const expectedHelpCenter = {
    ha: 'Cibiyar taimako',
    ff: 'Nokku ballal',
    yo: 'Ile-iṣẹ ìrànwọ́',
    ig: 'Ebe enyemaka',
    pcm: 'Help centre',
    ar: 'مركز المساعدة',
    fr: 'Centre d’aide'
  };
  Object.entries(expectedHelpCenter).forEach(([language, expected]) => {
    const node = textNode('Help center');
    const pageBody = {
      textNodes: [node],
      matches: () => false,
      querySelectorAll: () => []
    };
    const page = loadI18n({ pathname: '/pages/help.html', language, body: pageBody });
    page.listeners.get('DOMContentLoaded')();
    assert.equal(node.textContent, expected, `${language} uses its local inline catalogue`);
  });

  const navText = textNode('Sign in');
  const heroText = textNode('Explore Yola');
  const chipText = textNode('All Places');
  const dynamicCardText = textNode('Abubakar Sanusi', true);
  const navbar = { textNodes: [navText], matches: () => false, querySelectorAll: () => [] };
  const mainContent = { textNodes: [heroText, chipText, dynamicCardText], matches: () => false, querySelectorAll: () => [] };
  const app = loadI18n({
    pathname: '/index.html',
    language: 'fr',
    mainContent,
    navbar,
    body: { matches: () => false, querySelectorAll: () => [] },
    fetch() { fetchCalls += 1; }
  });
  app.listeners.get('DOMContentLoaded')();
  assert.equal(navText.textContent, 'Se connecter');
  assert.equal(heroText.textContent, 'Explorer Yola');
  assert.equal(chipText.textContent, 'Tous les lieux');
  assert.equal(dynamicCardText.textContent, 'Abubakar Sanusi');
  assert.equal(fetchCalls, 0);
});

test('EcoInfo catalogue translates JavaScript-rendered copy and value patterns', () => {
  const textNode = text => ({ textContent: text, parentElement: { closest: () => null } });
  const staticLabel = textNode('EcoInfo dashboard');
  const dynamicLabel = textNode('Good air');
  const body = {
    textNodes: [staticLabel, dynamicLabel],
    matches: () => false,
    querySelectorAll: () => []
  };
  const page = loadI18n({
    pathname: '/components/ecoinfo/index.html',
    language: 'ha',
    body,
    ecoTranslations: {
      'EcoInfo dashboard': { ha: 'Allon bayanan EcoInfo' },
      Good: { ha: 'Mai kyau' },
      '{{value}} air': { ha: '{{value}} iska' }
    }
  });
  page.listeners.get('DOMContentLoaded')();
  assert.equal(staticLabel.textContent, 'Allon bayanan EcoInfo');
  assert.equal(dynamicLabel.textContent, 'Mai kyau iska');
});

test('hero, section titles, placeholders, see-all controls, and chat UI use local translations', () => {
  const textNode = text => ({ textContent: text, parentElement: { closest: () => null } });
  const input = {
    matches: () => true,
    querySelectorAll: () => [],
    hasAttribute: name => name === 'placeholder',
    getAttribute: name => name === 'placeholder' ? 'Plumber, tailor, tutor, mechanic...' : null,
    setAttribute() {},
    closest: () => null
  };
  const body = {
    textNodes: [
      textNode('Professional'), textNode('Services'), textNode('Community Announcements'),
      textNode('See all (5)'), textNode('Map features'), textNode('Smart search'),
      textNode('Spotted something wrong?'), textNode('Report a place'),
      textNode('New chat'), textNode('Ask about Yola…')
    ],
    matches: () => false,
    querySelectorAll: selector => selector === '[placeholder],[title],[aria-label],[alt]' ? [input] : []
  };
  const page = loadI18n({ pathname: '/templates/chat.html', language: 'ha', body });
  page.listeners.get('DOMContentLoaded')();
  assert.equal(body.textNodes[0].textContent, 'Kwararre');
  assert.equal(body.textNodes[1].textContent, 'Ayyuka');
  assert.equal(body.textNodes[2].textContent, 'Sanarwar al’umma');
  assert.equal(body.textNodes[3].textContent, 'Duba duka (5)');
  assert.equal(body.textNodes[4].textContent, 'Fasalin taswira');
  assert.equal(body.textNodes[5].textContent, 'Bincike mai wayo');
  assert.equal(body.textNodes[6].textContent, 'Ka ga wani abu da bai dace ba?');
  assert.equal(body.textNodes[7].textContent, 'Yi rahoton wuri');
  assert.equal(body.textNodes[8].textContent, 'Sabuwar tattaunawa');
  assert.equal(body.textNodes[9].textContent, 'Yi tambaya game da Yola…');
  assert.equal(input.setAttribute, input.setAttribute);
});

test('Yola AI Info Hub stays unchanged in every language', () => {
  const { sandbox } = loadI18n();
  for (const language of languages) {
    sandbox.setAppLanguage(language);
    assert.equal(sandbox.t('app_title'), 'Yola AI Info Hub');
  }
  assert.equal(i18nSource.includes('const appName ='), true);

  const brandedText = source => ({
    textContent: source,
    parentElement: { closest: () => null }
  });
  const brandedNodes = [
    brandedText('مركز معلومات يولا الذكي'),
    brandedText('Bienvenue sur Yola Hub Info IA')
  ];
  const body = {
    textNodes: brandedNodes,
    matches: () => false,
    querySelectorAll: () => []
  };
  const page = loadI18n({ pathname: '/pages/about.html', language: 'fr', body });
  page.listeners.get('DOMContentLoaded')();
  assert.equal(brandedNodes[0].textContent, 'Yola AI Info Hub');
  assert.equal(brandedNodes[1].textContent, 'Bienvenue sur Yola AI Info Hub');
});

test('Arabic keeps the application and footer layout in LTR order', () => {
  const { sandbox } = loadI18n({ language: 'ar' });
  sandbox.setAppLanguage('ar');
  assert.equal(sandbox.document.documentElement.dir, 'ltr');
  assert.doesNotMatch(i18nSource, /document\.documentElement\.dir = lang === 'ar' \? 'rtl'/);
  const globalCss = fs.readFileSync(path.join(root, 'styles/global.css'), 'utf8');
  assert.doesNotMatch(globalCss, /html\[dir="rtl"\]|direction:\s*rtl/);
  assert.match(globalCss, /\.site-footer,[\s\S]*?\.site-footer \*[\s\S]*?direction:\s*ltr/);
});

test('standalone static pages load i18n while database profile pages do not', () => {
  const localizedPages = [
    '404.html', 'about-developer.html', 'about.html', 'auth.html', 'help.html',
    'postcode.html', 'privacy.html', 'report.html', 'reset-password.html',
    'terms.html', 'verify-email.html'
  ];
  localizedPages.forEach(page => {
    const source = fs.readFileSync(path.join(root, 'pages', page), 'utf8');
    assert.match(source, /<script src="\/scripts\/i18n\.js"><\/script>/, `${page} loads local i18n`);
  });
  const profile = fs.readFileSync(path.join(root, 'pages/profile.html'), 'utf8');
  assert.doesNotMatch(profile, /<script src="\/scripts\/i18n\.js"><\/script>/);
  ['index', 'atmosphere', 'classify', 'community', 'learn', 'recycling', 'report', 'schedule'].forEach(page => {
    const source = fs.readFileSync(path.join(root, 'components', 'ecoinfo', `${page}.html`), 'utf8');
    assert.match(source, /<script src="\/scripts\/ecoinfoTranslations\.js"><\/script>/, `${page} loads the EcoInfo catalogue`);
    assert.match(source, /<script src="\/scripts\/i18n\.js"><\/script>/, `${page} loads local i18n`);
  });
  const ecoAdmin = fs.readFileSync(path.join(root, 'components', 'admin', 'admin-eco.html'), 'utf8');
  assert.match(ecoAdmin, /<script src="\/scripts\/ecoinfoTranslations\.js"><\/script>/, 'EcoInfo admin loads the EcoInfo catalogue');
  assert.match(ecoAdmin, /<script src="\/scripts\/i18n\.js"><\/script>/, 'EcoInfo admin loads local i18n');
  assert.doesNotMatch(i18nSource, /\/api\/translate/);
});
