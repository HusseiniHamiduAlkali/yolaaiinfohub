(function () {
  'use strict';

  var retryDelayMs = 30000;
  // Directory cards remain valid for this browser tab. Returning from a detail
  // or other page should reuse the data already fetched, rather than start a
  // new batch of database requests.
  var sessionCacheTtlMs = Infinity;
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

  function readSessionCache(key) {
    try {
      var serialized = window.sessionStorage.getItem('yola-card-cache:' + key);
      if (!serialized) return null;
      var cached = JSON.parse(serialized);
      if (!cached || !Number.isFinite(cached.savedAt)) {
        window.sessionStorage.removeItem('yola-card-cache:' + key);
        return null;
      }
      var age = Date.now() - cached.savedAt;
      if (!cached.payload || !Array.isArray(cached.payload.items) || age < 0 || age > sessionCacheTtlMs) {
        window.sessionStorage.removeItem('yola-card-cache:' + key);
        return null;
      }
      return cached.payload;
    } catch (error) {
      console.warn('Could not read the session card cache for ' + key + ':', error);
      return null;
    }
  }

  function writeSessionCache(key, payload) {
    try {
      window.sessionStorage.setItem('yola-card-cache:' + key, JSON.stringify({
        savedAt: Date.now(),
        payload: payload
      }));
    } catch (error) {
      console.warn('Could not save the session card cache for ' + key + ':', error);
    }
  }

  function requestJson(key, fetcher, persistSession) {
    var entry = requests[key];
    if (entry && (entry.failedAt === null || Date.now() - entry.failedAt < retryDelayMs)) {
      return entry.promise;
    }

    if (persistSession) {
      var cachedPayload = readSessionCache(key);
      if (cachedPayload) {
        entry = { failedAt: null, promise: Promise.resolve(cachedPayload) };
        requests[key] = entry;
        return entry.promise;
      }
    }

    entry = { failedAt: null, promise: null };
    entry.promise = Promise.resolve().then(fetcher).then(function (payload) {
      if (!payload || !Array.isArray(payload.items)) {
        throw new Error('Card list response is invalid for ' + key);
      }
      if (persistSession) writeSessionCache(key, payload);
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
    }, true);
  }

  function professionals(language) {
    var selectedLanguage = language || (typeof window.getAppLanguage === 'function' ? window.getAppLanguage() : 'en');
    return requestJson('professionals:' + selectedLanguage, function () {
      var endpoint = apiBase() + '/api/content/professionals?limit=200';
      // Keep the English URL stable for installations and cache tests that
      // predate localization, but isolate every non-English response.
      if (selectedLanguage !== 'en') endpoint += '&language=' + encodeURIComponent(selectedLanguage);
      return fetchJson(endpoint);
    }, true);
  }

  function schools(language) {
    var selectedLanguage = language || 'en';
    return requestJson('schools:' + selectedLanguage, function () {
      return fetchJson(apiBase() + '/api/content/schools?language=' + encodeURIComponent(selectedLanguage));
    }, true);
  }

  function community(type, language) {
    var selectedLanguage = language || (typeof window.getAppLanguage === 'function' ? window.getAppLanguage() : 'en');
    return requestJson('community:' + type + ':' + selectedLanguage, function () {
      return fetchJson(apiBase() + '/api/content/community?type=' + encodeURIComponent(type) + '&limit=10&language=' + encodeURIComponent(selectedLanguage));
    }, true);
  }

  function communityCategory(category, language) {
    var selectedLanguage = language || (typeof window.getAppLanguage === 'function' ? window.getAppLanguage() : 'en');
    return requestJson('community-category:' + category + ':' + selectedLanguage, function () {
      return fetchJson(apiBase() + '/api/content/community?category=' + encodeURIComponent(category) + '&limit=50&language=' + encodeURIComponent(selectedLanguage));
    }, true);
  }

  function preload() {
    if (preloadPromise) return preloadPromise;
    var language = typeof window.getAppLanguage === 'function' ? window.getAppLanguage() : 'en';
    var requestsToPreload = [
      ['NaviInfo', navigationPlaces],
      ['ServiInfo', function () { return professionals(language); }],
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

}());
