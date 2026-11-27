// --- API CONFIGURATION ---
// Detect if running on live URL or localhost and set API base accordingly
window.getAPIBase = function() {
  // Check if running on production/live URL and use configured backend URL if available
  const configuredProdBase = window.__API_BASE__ || window.API_BASE_PROD_URL || '';
  if (configuredProdBase) {
    return configuredProdBase;
  }
  if (window.location.hostname.includes('netlify.app') || window.location.hostname.includes('yolaaiinfohub')) {
    return '';
  }
  // Development: use the current hostname so we don't mix 'localhost' and '127.0.0.1'
  // which cause separate cookie domains and inconsistent session state.
  const host = window.location.hostname || 'localhost';
  return `http://${host}:4000`;
};

window.API_BASE = window.API_BASE || window.getAPIBase();
window.API_BASE_CANDIDATES = window.API_BASE_CANDIDATES || [
  window.API_BASE,
  'http://localhost:4000',
  'http://127.0.0.1:4000',
  'http://localhost:4001',
  'http://127.0.0.1:4001',
  'http://localhost:4002',
  'http://127.0.0.1:4002',
  'http://localhost:3000',
  'http://127.0.0.1:3000'
].filter((value, index, arr) => value && arr.indexOf(value) === index);

// --- MULTILINGUAL LANGUAGE DETECTION & SUPPORT ---
/**
 * Supported languages and their codes
 * These match the i18n module languages
 */
window.SUPPORTED_LANGUAGES = {
  'en': 'English',
  'ha': 'Hausa',
  'ar': 'Arabic',
  'fr': 'French',
  'ff': 'Fulfulde',
  'yo': 'Yoruba',
  'ig': 'Igbo',
  'pcm': 'Pidgin'
};


// Get the current logged-in user
window.getLoggedInUser = function() {
  try {
    const userStr = localStorage.getItem('currentUser');
    if (userStr) {
      const user = JSON.parse(userStr);
      return user && user.username ? user.username : null;
    }
  } catch (e) { /* ignore */ }
  return null;
};



// Robust navbar loader
function ensureNavbarLoaded(cb) {
  if (typeof window.renderNavbar === 'function') {
    window.renderNavbar();
    if (cb) cb();
  } else {
    if (!document.getElementById('navbar-js')) {
      const script = document.createElement('script');
      script.src = 'components/navbar.js';
      script.id = 'navbar-js';
      script.onload = function() {
        if (typeof window.renderNavbar === 'function') window.renderNavbar();
        if (cb) cb();
      };
      document.body.appendChild(script);
    } else {
      let tries = 0;
      (function waitForNavbar() {
        if (typeof window.renderNavbar === 'function') {
          window.renderNavbar();
          if (cb) cb();
        } else if (tries < 30) {
          tries++;
          setTimeout(waitForNavbar, 100);
        }
      })();
    }
  }
}

window.setupInlineOfflineCardFallback = function () {
  const templateRoot = (document.getElementById && document.getElementById('main-content')) || document;
  const cardSelector = '.section4, .news-card, .pro-card, .spotlight-card';
  const groups = Array.from(templateRoot.querySelectorAll('.section3[data-category]'));
  const existingButtons = Array.from(templateRoot.querySelectorAll('.offline-inline-cards-button'));
  let button = existingButtons.shift();
  existingButtons.forEach((duplicate) => duplicate.remove());

  const removeSkeletons = (group) => {
    Array.from(group.querySelectorAll('.inline-card-skeleton--card'))
      .forEach((skeleton) => skeleton.remove());
    const seeAll = group.querySelector('.see-all');
    if (seeAll && seeAll.classList.contains('inline-card-skeleton--button')) {
      seeAll.classList.remove('inline-card-skeleton--button');
      seeAll.disabled = false;
      seeAll.removeAttribute('aria-hidden');
    }
    delete group.dataset.inlineFallbackPending;
  };
  const showLoadingSkeletons = (group) => {
    const container = group.querySelector('.section4-container, .news-cards-container');
    const cards = Array.from(group.querySelectorAll(cardSelector));
    if (container) {
      const skeletons = Array.from(container.querySelectorAll('.inline-card-skeleton--card'));
      skeletons.slice(cards.length).forEach((skeleton) => skeleton.remove());
      for (let index = skeletons.length; index < cards.length; index += 1) {
        const skeleton = document.createElement('div');
        skeleton.className = 'inline-card-skeleton inline-card-skeleton--card';
        skeleton.setAttribute('aria-hidden', 'true');
        container.appendChild(skeleton);
      }
    }
    cards.forEach((card) => {
      card.hidden = true;
      card.dataset.inlineFallbackHidden = 'true';
    });
    group.dataset.inlineFallbackPending = 'true';
  };
  groups.forEach((group) => {
    if (group.dataset.databaseLoaded === 'true'
      || group.dataset.apiLoaded === 'true'
      || group.dataset.backendCardsLoaded === 'true') {
      removeSkeletons(group);
    }
  });

  const loadingGroups = groups
    .filter((group) => group.dataset.databaseBacked === 'true'
      && group.dataset.databaseFetchFailed !== 'true'
      && group.dataset.databaseLoaded !== 'true'
      && group.dataset.apiLoaded !== 'true'
      && group.dataset.backendCardsLoaded !== 'true');
  loadingGroups.forEach(showLoadingSkeletons);

  const fallbackGroups = groups
    .filter((group) => group.dataset.databaseBacked === 'true'
      && group.dataset.databaseFetchFailed === 'true'
      && group.dataset.databaseLoaded !== 'true'
      && group.dataset.apiLoaded !== 'true'
      && group.dataset.backendCardsLoaded !== 'true');
  const fallbackCards = fallbackGroups
    .flatMap((group) => Array.from(group.querySelectorAll(cardSelector)));
  const revealCards = () => {
    groups.forEach((group) => {
      const seeAll = group.querySelector('.see-all');
      const hadSkeletonSeeAll = Boolean(seeAll && seeAll.classList.contains('inline-card-skeleton--button'));
      const cards = Array.from(group.querySelectorAll(cardSelector));
      removeSkeletons(group);
      if (hadSkeletonSeeAll && seeAll) {
        seeAll.hidden = cards.length <= 3;
      }
      const expanded = seeAll && (
        seeAll.getAttribute('aria-expanded') === 'true'
        || seeAll.dataset.expanded === 'true'
        || seeAll._naviExpanded === true
      );
      cards.forEach((card, index) => {
        const collapsedBySeeAll = Boolean(seeAll) && !expanded && index >= 3;
        delete card.dataset.inlineFallbackHidden;
        card.hidden = collapsedBySeeAll;
        if (card.classList) {
          card.classList.toggle('hiding', collapsedBySeeAll);
          card.classList.toggle('showing', !collapsedBySeeAll);
          if (!collapsedBySeeAll) card.classList.remove('hiding');
        }
      });
    });
  };
  if (!fallbackCards.length) {
    if (button) button.remove();
    return;
  }

  fallbackGroups.forEach((group) => {
    showLoadingSkeletons(group);
    const seeAll = group.querySelector('.see-all');
    if (seeAll) {
      seeAll.hidden = false;
      seeAll.disabled = true;
      seeAll.setAttribute('aria-hidden', 'true');
      seeAll.classList.add('inline-card-skeleton--button');
    }
  });

  if (!button) {
    button = document.createElement('button');
    button.type = 'button';
    button.className = 'offline-inline-cards-button';
    button.textContent = 'Show inline cards';
    button.setAttribute('aria-label', 'Show inline cards');
    button.style.cssText = 'display: inline-flex; align-items: center; justify-content: center; margin: 1rem 0 0; padding: 0.7rem 1.1rem; border: 1px solid rgba(255,255,255,0.18); background: rgba(15, 48, 38, 0.92); color: #f7f7f2; border-radius: 999px; font-weight: 700; cursor: pointer;';
    const firstGroup = fallbackGroups[0];
    if (firstGroup && firstGroup.parentNode) {
      firstGroup.parentNode.insertBefore(button, firstGroup);
    }
  }

  const alreadyRevealed = button.dataset.inlineFallbackRevealed === 'true';
  if (alreadyRevealed) {
    revealCards();
    button.hidden = true;
    return;
  }

  fallbackCards.forEach((card) => {
    card.hidden = true;
    card.dataset.inlineFallbackHidden = 'true';
  });

  button.hidden = false;
  if (button.dataset.inlineFallbackBound !== 'true') {
    button.dataset.inlineFallbackBound = 'true';
    button.addEventListener('click', function () {
      revealCards();
      button.dataset.inlineFallbackRevealed = 'true';
      button.hidden = true;
    });
  }
};


// Notification preferences helper
window.getNotificationPreferences = function() {
  // Check server settings first if available
  if (window.userSettings) {
    return {
      email: window.userSettings.emailNotifications,
      push: window.userSettings.pushNotifications
    };
  }
  
  // Fallback to localStorage
  const emailEnabled = localStorage.getItem('notification-email') === 'enabled';
  const pushEnabled = localStorage.getItem('notification-push') === 'enabled';
  return { email: emailEnabled, push: pushEnabled };
};

/**
 * Load local details HTML/data from details/<section>/En folder.
 * Tries a set of common filenames and returns concatenated text.
 * @param {string} section - section folder name (e.g., 'Home', 'Edu', 'Agro')
 * @param {string} langFolder - language folder name (default 'En')
 * @returns {Promise<string>} concatenated local content or empty string
 */
window.fetchLocalDetails = async function(section, langFolder = 'En') {
  if (!section) return '';
  const base = `details/${section}/${langFolder}`;
  const candidates = ['template.html', 'index.html', `${section}.html`, 'content.html', 'template_text.html'];
  let combined = '';
  for (const name of candidates) {
    const url = `${base}/${name}`;
    try {
      const res = await fetch(url, { cache: 'no-cache' });
      if (res && res.ok) {
        const text = await res.text();
        combined += '\n' + text;
      }
    } catch (e) {
      // ignore missing files
    }
  }

  // As a last resort, try to fetch the base folder (some static servers list dir)
  try {
    const res = await fetch(`${base}/`, { cache: 'no-cache' });
    if (res && res.ok) {
      const t = await res.text();
      combined += '\n' + t;
    }
  } catch (e) {
    // ignore
  }
  return combined || '';
};

// Mark common AI module as loaded so other components can rely on it
window.commonAILoaded = true;
