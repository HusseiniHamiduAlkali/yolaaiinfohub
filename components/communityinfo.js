(() => {
// Load common AI utilities first
const commonAILoadPromise = window.commonAILoaded
  ? Promise.resolve()
  : new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'scripts/commonAI.js';
    script.onload = () => {
      window.commonAILoaded = true;
      resolve();
    };
    script.onerror = () => {
      console.error('Failed to load common AI utilities.');
      resolve();
    };
    document.head.appendChild(script);
  });


window.renderSection = function() {
  console.log('communityinfo.renderSection running');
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

  function initExpandableCardSections() {
    const groups = document.querySelectorAll('.section3[data-category]');
    groups.forEach((group) => {
      const container = group.querySelector('.section4-container, .news-cards-container');
      if (!container) return;
      if (group.dataset.category === 'News' || container.classList.contains('news-cards-container')) return;
      const button = group.querySelector('.see-all');
      if (!button) return;

      const updateState = () => {
        const cards = Array.from(container.querySelectorAll('.section4, .news-card'));
        const expanded = button.dataset.expanded === 'true';
        if (cards.length <= 3) {
          button.hidden = true;
          cards.forEach((card) => {
            card.hidden = card.dataset.inlineFallbackHidden === 'true';
          });
          return;
        }

        cards.forEach((card, index) => {
          const visible = card.dataset.inlineFallbackHidden !== 'true' && (expanded || index < 3);
          card.hidden = !visible;
          card.classList.toggle('hiding', !visible);
          card.classList.toggle('showing', visible);
        });

        button.hidden = false;
        button.textContent = expanded ? 'Show less' : 'See all (' + cards.length + ')';
        button.setAttribute('aria-expanded', String(expanded));
      };

      if (button.dataset.expandableBound !== 'true') {
        button.dataset.expandableBound = 'true';
        button.addEventListener('click', () => {
          button.dataset.expanded = button.dataset.expanded === 'true' ? 'false' : 'true';
          updateState();
        });
      }

      updateState();
    });
  }

  function escapeHtml(value) {
    return String(value || '').replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[char]));
  }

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

  function safeContentUrl(value, image = false) {
    const url = String(value || '').trim();
    if (!url || url.startsWith('//')) return '';
    if (/^(https?:|mailto:|tel:)/i.test(url)) return url;
    if (/^[a-z][a-z0-9+.-]*:/i.test(url)) return '';
    if (image && url.startsWith('#')) return '';
    return url;
  }

  function recordImage(record, className) {
    const image = record.image || {};
    const url = safeContentUrl(image.url, true);
    if (!url) return '';
    return `<img${className ? ` class="${className}"` : ''} src="${escapeHtml(url)}" alt="${escapeHtml(image.alt || record.title || '')}" loading="lazy" />`;
  }

  function recordLink(record, fallbackLabel, category) {
    const link = Array.isArray(record.links) ? record.links[0] : null;
    const suppliedUrl = safeContentUrl(link && link.url);
    const detailPages = {
      'community-announcements': 'community-announcement-details.html',
      'top-stories': 'news-bulletin-details.html',
      'community-organisations': 'community-organizations.html',
      'activities-programs': 'community-programs.html',
      'radio-tv-stations': 'radio-tv-stations.html',
      events: 'events-in-yola.html',
      'sustainable-initiatives': 'sustainable-initiatives.html'
    };
    const detailPage = detailPages[category];
    const detailUrl = detailPage
      ? '/components/communityinfo/details/' + detailPage + '?id=' + encodeURIComponent(record.slug || '')
      : '/components/communityinfo/community-content-details.html?slug=' + encodeURIComponent(record.slug || '');
    const href = detailPage || !suppliedUrl || suppliedUrl === '#' ? detailUrl : suppliedUrl;
    const label = link && link.label ? link.label : fallbackLabel;
    return { href: escapeHtml(href), label: escapeHtml(label) };
  }

  function recordDetailsSummary(record, category) {
    const groups = {
      'community-announcements': ['announcement', ['priority', 'issuingDepartment', 'affectedAreas']],
      'top-stories': ['news', ['section', 'kicker']],
      'community-organisations': ['organization', ['type', 'acronym', 'foundedYear']],
      'activities-programs': ['program', ['type', 'schedule', 'venue']],
      'health-services': ['health', ['providerType', 'hours']],
      'radio-tv-stations': ['station', ['stationType', 'tagline', 'frequencies']],
      events: ['event', ['type', 'venue']],
      'sustainable-initiatives': ['initiative', ['type', 'lead', 'progress']]
    };
    const [group, fields] = groups[category] || [];
    const details = group && record.details && record.details[group];
    if (!details) return '';

    const values = fields.map((field) => {
      const value = details[field];
      if (value === undefined || value === null || value === '') return '';
      if (field === 'frequencies' && Array.isArray(value)) {
        return value.map(item => [item.band, item.value].filter(Boolean).join(' ')).filter(Boolean).join(', ');
      }
      if (Array.isArray(value)) return value.filter(Boolean).join(', ');
      if (field === 'progress' && Number.isFinite(Number(value))) return Number(value) + '% complete';
      if (field === 'foundedYear') return 'Since ' + value;
      return String(value);
    }).filter(Boolean);

    return values.length ? `<p class="community-record-meta">${escapeHtml(values.join(' · '))}</p>` : '';
  }

  function renderCommunityRecord(record, category) {
    const title = escapeHtml(record.title || 'Community update');
    const excerpt = escapeHtml(record.excerpt || record.summary || '');
    const imageMarkup = recordImage(record);
    const linkLabel = category === 'community-announcements'
      ? 'More info →'
      : category === 'top-stories' ? 'Full report →' : 'Learn more →';
    const link = recordLink(record, linkLabel, category);
    const paragraph = excerpt ? `<p>${excerpt}</p>` : '';
    const detailSummary = recordDetailsSummary(record, category);

    if (category === 'community-announcements') {
      return `<div class="news-card card-interactive anc">${imageMarkup}${detailSummary}<a class="learn-btn" href="${link.href}">${link.label}</a></div>`;
    }

    if (category === 'top-stories') {
      return `
        <div class="news-card card-interactive">
          ${imageMarkup}
          <div class="content">
            <h3>${title}</h3>
            ${paragraph}
            ${detailSummary}
            <a class="learn-btn" href="${link.href}">${link.label}</a>
          </div>
        </div>
      `;
    }

    if (category === 'community-organisations') {
      return `
        <div class="section4 cycle-card">
          ${imageMarkup ? `<div class="img-placeholder cycle-img-placeholder">${recordImage(record, 'cycle-img')}</div>` : ''}
          <div class="card-body">
            <h3>${title}</h3>
            ${paragraph}
            ${detailSummary}
            <a href="${link.href}">${link.label}</a>
          </div>
        </div>
      `;
    }

    if (category === 'radio-tv-stations') {
      return `
        <article class="section4 card-floating">
          ${imageMarkup}
          <div class="content">
            <h3>${title}</h3>
            ${paragraph}
            ${detailSummary}
            <a class="learn-btn" href="${link.href}">${link.label}</a>
          </div>
        </article>
      `;
    }

    const element = category === 'health-services' ? 'article' : 'div';
    return `
      <${element} class="section4">
        ${imageMarkup ? `<div class="img-placeholder">${imageMarkup}</div>` : ''}
        <div class="card-body">
          <h3>${title}</h3>
          ${paragraph}
          ${detailSummary}
          <a href="${link.href}">${link.label}</a>
        </div>
      </${element}>
    `;
  }

  function populateCommunitySections(categoryRecords) {
    communityCategories.forEach((category) => {
      const section = document.querySelector('.section3[data-category="' + category + '"]');
      const container = section && section.querySelector('.section4-container, .news-cards-container');
      const records = categoryRecords[category];
      if (!container || !Array.isArray(records)) return;

      container.innerHTML = records.map(record => renderCommunityRecord(record, category)).join('');
      section.dataset.databaseLoaded = 'true';
      section.dataset.backendCardsLoaded = 'true';
    });
    initExpandableCardSections();
    if (window.setupInlineOfflineCardFallback) {
      window.setupInlineOfflineCardFallback();
    }
  }

  function loadCommunityContent() {
    const configuredApiBase = typeof window.getApiBase === 'function'
      ? window.getApiBase()
      : (window.API_BASE || '');
    const apiBase = configuredApiBase.replace(/\/$/, '');
    const fetchCategory = (category) => (window.cardDataCache
      ? window.cardDataCache.communityCategory(category)
      : fetch(apiBase + '/api/content/community?category=' + encodeURIComponent(category) + '&limit=50', { credentials: 'include' }))
      .then((response) => {
        if (response && typeof response.json === 'function') {
          if (!response.ok) throw new Error('Unable to load community category ' + category);
          return response.json();
        }
        return response;
      })
      .then((payload) => {
        if (!Array.isArray(payload.items)) throw new Error('Community category ' + category + ' response is invalid');
        return payload.items;
      })
      .catch((error) => {
        console.warn('Community category unavailable', category, error.message);
        return null;
      });

    return Promise.all(communityCategories.map(category => fetchCategory(category)))
      .then((records) => {
        populateCommunitySections(Object.fromEntries(communityCategories.map((category, index) => [category, records[index]])));
      });
  }

  return fetch('templates/community.html').then(r => r.text()).then(html => {
    document.getElementById('main-content').innerHTML = html;
    communityCategories.forEach((category) => {
      const section = document.querySelector('.section3[data-category="' + category + '"]');
      if (section) section.dataset.databaseBacked = 'true';
    });
    initExpandableCardSections();
    return commonAILoadPromise
      .then(() => {
        if (window.setupInlineOfflineCardFallback) {
          window.setupInlineOfflineCardFallback();
        }
        return loadCommunityContent();
      });

      // Scroll reveal for service cards in the servi template
      if ('IntersectionObserver' in window) {
        const revealCards = document.querySelectorAll('.section4');
        let lastScrollY = window.scrollY || document.documentElement.scrollTop || 0;
        let scrollDirection = 'down';

        window.addEventListener('scroll', () => {
          const currentY = window.scrollY || document.documentElement.scrollTop || 0;
          if (currentY > lastScrollY) {
            scrollDirection = 'down';
          } else if (currentY < lastScrollY) {
            scrollDirection = 'up';
          }
          lastScrollY = currentY;
        }, { passive: true });

        if (revealCards.length) {
          const cardObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
              if (entry.isIntersecting) {
                entry.target.classList.remove('hiding');
                entry.target.classList.add('showing');
                if (scrollDirection === 'up') {
                  entry.target.classList.add('instant');
                  requestAnimationFrame(() => entry.target.classList.remove('instant'));
                }
              } else if (scrollDirection === 'down') {
                entry.target.classList.add('hiding');
                entry.target.classList.remove('showing');
              }
            });
          }, { threshold: 0.2, rootMargin: '100px 0px' });
          revealCards.forEach(card => cardObserver.observe(card));
        }
      }

  }).catch(err => {
    console.error('Failed to load home template:', err);
    document.getElementById('main-content').innerHTML = '<p>Failed to load content.</p>';
  });  
};
})();
