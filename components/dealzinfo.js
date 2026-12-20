// Load common AI utilities first
if (!window.commonAILoaded) {
  const script = document.createElement('script');
  script.src = 'scripts/commonAI.js';
  script.onload = () => { window.commonAILoaded = true; };
  document.head.appendChild(script);
}


window.renderSection = function() {
  if (typeof window.ensureNavbarLoaded === 'function') {
    window.ensureNavbarLoaded();
  }
  if (!document.getElementById('global-css')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'styles/global.css';
    link.id = 'global-css';
    document.head.appendChild(link);
  }
  return fetch('templates/dealz.html').then(r => {
    if (!r.ok) throw new Error(`Template request failed (${r.status})`);
    return r.text();
  }).then(html => {
    document.getElementById('main-content').innerHTML = html;

    const aliases = {
      index: 'All', overview: 'All', all: 'All',
      prices: 'Prices', compare: 'Compare', trends: 'Trends',
      markets: 'Markets', market: 'Markets', businesses: 'Businesses', business: 'Businesses',
      currency: 'Currency', watchlist: 'Watchlist', history: 'History', alerts: 'Alerts',
      calendar: 'Calendar', map: 'Maps', maps: 'Maps', submit: 'Submit'
    };
    const normalisePage = (value) => aliases[String(value || '').trim().toLowerCase()] || 'All';
    const sections = [...document.querySelectorAll('#main-content main.section3[data-category]')];
    const chips = [...document.querySelectorAll('#main-content [data-filter]')];
    const searchInput = document.querySelector('#main-content #searchInput');
    const clearButton = document.querySelector('#main-content #clearBtn');
    let activeCategory = normalisePage(new URLSearchParams(location.search).get('dealzPage'));

    function showCategory(category, { updateUrl = false, focus = false } = {}) {
      activeCategory = normalisePage(category);
      // The template intentionally keeps legacy guide content alongside the
      // current view. Only the final version of a category is exposed.
      const matches = sections.filter(section => section.dataset.category.toLowerCase() === activeCategory.toLowerCase());
      const visible = matches.at(-1);
      sections.forEach(section => {
        const isVisible = section === visible;
        section.hidden = !isVisible;
        section.setAttribute('aria-hidden', String(!isVisible));
      });
      chips.forEach(chip => {
        const selected = normalisePage(chip.dataset.filter) === activeCategory;
        chip.classList.toggle('active', selected);
        chip.setAttribute('aria-selected', String(selected));
        chip.tabIndex = selected ? 0 : -1;
      });
      if (updateUrl) {
        const url = new URL(location.href);
        url.searchParams.set('section', 'dealzinfo');
        url.searchParams.set('dealzPage', activeCategory === 'All' ? 'index' : activeCategory.toLowerCase());
        history.pushState({ dealzPage: activeCategory }, '', `${url.pathname}?${url.searchParams}`);
      }
      const featurePage = activeCategory === 'All' ? 'index' : activeCategory.toLowerCase();
      window.dispatchEvent(new CustomEvent('dealzinfo:pagechange', { detail: { page: featurePage } }));
      if (focus && visible) visible.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function activateCategory(category) {
      const chip = chips.find(item => String(item.dataset.filter || '').trim().toLowerCase() === String(category || '').trim().toLowerCase());
      if (!chip) return false;
      showCategory(chip.dataset.filter, { updateUrl: true, focus: true });
      return true;
    }

    chips.forEach(chip => chip.addEventListener('click', () => activateCategory(chip.dataset.filter)));
    const mainContent = document.getElementById('main-content');
    window.__dealzInfoTargetClickHandler && mainContent.removeEventListener('click', window.__dealzInfoTargetClickHandler);
    window.__dealzInfoTargetClickHandler = event => {
      const target = event.target.closest('[data-filter-target]');
      if (!target || !mainContent.contains(target)) return;
      if (!activateCategory(target.dataset.filterTarget)) return;
      event.preventDefault();
      if (target.hash) {
        document.getElementById(target.hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };
    mainContent.addEventListener('click', window.__dealzInfoTargetClickHandler);
    window.__dealzInfoPopstateHandler && window.removeEventListener('popstate', window.__dealzInfoPopstateHandler);
    window.__dealzInfoPopstateHandler = () => showCategory(new URLSearchParams(location.search).get('dealzPage'));
    window.addEventListener('popstate', window.__dealzInfoPopstateHandler);
    showCategory(activeCategory);

    function filterCards() {
      const query = searchInput?.value.trim().toLocaleLowerCase() || '';
      clearButton.hidden = !query;
      const active = sections.find(section => !section.hidden);
      if (!active) return;
      active.querySelectorAll('.card').forEach(card => {
        card.hidden = Boolean(query) && !card.textContent.toLocaleLowerCase().includes(query);
      });
    }
    searchInput?.addEventListener('input', filterCards);
    clearButton?.addEventListener('click', () => {
      searchInput.value = '';
      filterCards();
      searchInput.focus();
    });

    import('/components/dealzinfo/public/js/shell.js').catch(err => {
      console.error('Failed to load DealzInfo modules:', err);
    });
  }).catch(err => {
    console.error('Failed to load DealzInfo template:', err);
    document.getElementById('main-content').innerHTML = '<p>Failed to load content.</p>';
  });  
};
