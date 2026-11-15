(function () {
  'use strict';

  var retryDelayMs = 30000;
  var requests = Object.create(null);
  var preloadPromise = null;

  function apiBase() {
    return typeof window.getApiBase === 'function'
      ? window.getApiBase()
      : (window.API_BASE || '');
  }

  function apiBases() {
    if (Array.isArray(window.API_BASE_CANDIDATES) && window.API_BASE_CANDIDATES.length) {
      return window.API_BASE_CANDIDATES.slice();
    }
    var current = apiBase();
    var candidates = [current];
    var host = window.location.hostname || 'localhost';
    if (/^(localhost|127\.0\.0\.1|0\.0\.0\.0|::1)$/.test(host)) {
      [4002, 4001, 4000, 3000].forEach(function (port) {
        candidates.push('http://' + host + ':' + port);
      });
    }
    return candidates.filter(function (base, index) {
      return base && candidates.indexOf(base) === index;
    });
  }

  function requestJson(key, fetcher) {
    var entry = requests[key];
    if (entry && (entry.failedAt === null || Date.now() - entry.failedAt < retryDelayMs)) {
      return entry.promise;
    }

    entry = { failedAt: null, promise: null };
    entry.promise = Promise.resolve().then(fetcher).then(function (payload) {
      if (!payload || !Array.isArray(payload.items)) {
        throw new Error('Card list response is invalid for ' + key);
      }
      return payload;
    }).catch(function (error) {
      entry.failedAt = Date.now();
      throw error;
    });
    requests[key] = entry;
    return entry.promise;
  }

  function fetchJson(url) {
    return fetch(url, { credentials: 'include' }).then(function (response) {
      if (!response.ok) throw new Error('Card list request failed (' + response.status + ')');
      return response.json();
    });
  }

  function navigationPlaces() {
    return requestJson('navigation-places', function () {
      var candidates = apiBases();
      var index = 0;
      function tryNext(lastError) {
        if (index >= candidates.length) {
          return Promise.reject(lastError || new Error('Navigation API unavailable'));
        }
        var base = candidates[index++];
        return fetchJson(base + '/api/content/navigation-places?limit=200&view=cards').then(function (data) {
          if (base) window.API_BASE = base;
          return data;
        }).catch(tryNext);
      }
      return tryNext();
    });
  }

  function professionals() {
    return requestJson('professionals', function () {
      return fetchJson(apiBase() + '/api/content/professionals?limit=200');
    });
  }

  function schools(language) {
    var selectedLanguage = language || 'en';
    return requestJson('schools:' + selectedLanguage, function () {
      return fetchJson(apiBase() + '/api/content/schools?language=' + encodeURIComponent(selectedLanguage));
    });
  }

  function community(type) {
    return requestJson('community:' + type, function () {
      return fetchJson(apiBase() + '/api/content/community?type=' + encodeURIComponent(type) + '&limit=10');
    });
  }

  function communityCategory(category) {
    return requestJson('community-category:' + category, function () {
      return fetchJson(apiBase() + '/api/content/community?category=' + encodeURIComponent(category) + '&limit=50');
    });
  }

  function preload() {
    if (preloadPromise) return preloadPromise;
    var language = typeof window.getAppLanguage === 'function' ? window.getAppLanguage() : 'en';
    var requestsToPreload = [
      ['NaviInfo', navigationPlaces],
      ['ServiInfo', professionals],
      ['EduInfo', function () { return schools(language); }],
      ['CommunityInfo announcements', function () { return communityCategory('community-announcements'); }],
      ['CommunityInfo top stories and bulletins', function () { return communityCategory('top-stories'); }],
      ['CommunityInfo organisations', function () { return communityCategory('community-organisations'); }],
      ['CommunityInfo activities and programs', function () { return communityCategory('activities-programs'); }],
      ['CommunityInfo health services', function () { return communityCategory('health-services'); }],
      ['CommunityInfo radio and TV stations', function () { return communityCategory('radio-tv-stations'); }],
      ['CommunityInfo events', function () { return communityCategory('events'); }],
      ['CommunityInfo sustainable initiatives', function () { return communityCategory('sustainable-initiatives'); }]
    ];

    preloadPromise = Promise.all(requestsToPreload.map(function (entry) {
      return entry[1]().catch(function (error) {
        console.warn(entry[0] + ' card preload failed; it can be retried when opened:', error);
      });
    })).finally(function () {
      preloadPromise = null;
    });
    return preloadPromise;
  }

  window.cardDataCache = {
    navigationPlaces: navigationPlaces,
    professionals: professionals,
    schools: schools,
    community: community,
    communityCategory: communityCategory,
    preload: preload
  };

  document.addEventListener('DOMContentLoaded', preload, { once: true });
  document.addEventListener('languageChanged', function (event) {
    var language = event.detail && event.detail.language;
    if (language) {
      schools(language).catch(function (error) {
        console.warn('EduInfo card preload failed for the selected language:', error);
      });
    }
  });
}());
