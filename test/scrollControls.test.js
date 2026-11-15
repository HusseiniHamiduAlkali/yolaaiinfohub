const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const controlsSource = fs.readFileSync(path.join(__dirname, '../scripts/scrollControls.js'), 'utf8');
const indexHtml = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');

function createHarness({ mainScrollable = false } = {}) {
  const windowListeners = {};
  const mainListeners = {};
  const windowScrollCalls = [];
  const mainScrollCalls = [];
  const window = {
    innerHeight: 700,
    scrollY: 0,
    pageYOffset: 0,
    addEventListener(name, callback) { windowListeners[name] = callback; },
    getComputedStyle() { return { overflowY: mainScrollable ? 'auto' : 'visible' }; },
    scrollTo(options) { windowScrollCalls.push(options); }
  };
  const root = { scrollHeight: 2200, scrollTop: 0 };
  const mainContent = {
    scrollHeight: mainScrollable ? 1800 : 0,
    clientHeight: mainScrollable ? 600 : 0,
    scrollTop: 0,
    addEventListener(name, callback) { mainListeners[name] = callback; },
    getBoundingClientRect() { return { top: 120 - window.scrollY }; },
    scrollTo(options) { mainScrollCalls.push(options); }
  };
  const buttons = {
    'scroll-to-top': { hidden: true, addEventListener(name, callback) { this[name] = callback; } },
    'scroll-to-bottom': { hidden: true, addEventListener(name, callback) { this[name] = callback; } }
  };
  const document = {
    scrollingElement: root,
    documentElement: root,
    body: { scrollHeight: 2100 },
    getElementById(id) {
      if (id === 'main-content') return mainContent;
      return buttons[id] || null;
    }
  };

  vm.runInNewContext(controlsSource, { window, document });

  return {
    buttons,
    mainContent,
    mainListeners,
    mainScrollCalls,
    root,
    window,
    windowListeners,
    windowScrollCalls
  };
}

test('scroll controls show the appropriate button based on direction and scroll to template/page boundaries', () => {
  const harness = createHarness();
  const { buttons, root, window, windowListeners, windowScrollCalls } = harness;
  const topButton = buttons['scroll-to-top'];
  const bottomButton = buttons['scroll-to-bottom'];

  assert.equal(topButton.hidden, true);
  assert.equal(bottomButton.hidden, true);

  window.scrollY = 300;
  root.scrollTop = 300;
  windowListeners.scroll();
  assert.equal(bottomButton.hidden, false);
  assert.equal(topButton.hidden, true);

  bottomButton.click();
  assert.equal(windowScrollCalls.at(-1).top, 1500);
  assert.equal(windowScrollCalls.at(-1).behavior, 'smooth');

  window.scrollY = 200;
  root.scrollTop = 200;
  windowListeners.scroll();
  assert.equal(topButton.hidden, false);
  assert.equal(bottomButton.hidden, true);

  topButton.click();
  assert.equal(windowScrollCalls.at(-1).top, 120);
  assert.equal(windowScrollCalls.at(-1).behavior, 'smooth');

  window.scrollY = 120;
  root.scrollTop = 120;
  windowListeners.scroll();
  assert.equal(topButton.hidden, true, 'top control hides when the template top is reached');
});

test('scroll controls support a scrollable main template container', () => {
  const harness = createHarness({ mainScrollable: true });
  const { buttons, mainContent, mainListeners, mainScrollCalls } = harness;

  mainContent.scrollTop = 300;
  mainListeners.scroll();
  assert.equal(buttons['scroll-to-bottom'].hidden, false);

  buttons['scroll-to-top'].click();
  assert.equal(mainScrollCalls.at(-1).top, 0);
  assert.equal(mainScrollCalls.at(-1).behavior, 'smooth');

  buttons['scroll-to-bottom'].click();
  assert.equal(mainScrollCalls.at(-1).top, 1200);
  assert.equal(mainScrollCalls.at(-1).behavior, 'smooth');
});

test('scroll controls are part of the shared shell used by every routed template', () => {
  assert.match(indexHtml, /id="scroll-to-top"/);
  assert.match(indexHtml, /id="scroll-to-bottom"/);
  assert.match(indexHtml, /scripts\/scrollControls\.js/);
  assert.match(indexHtml, /id="main-content"/);
});
