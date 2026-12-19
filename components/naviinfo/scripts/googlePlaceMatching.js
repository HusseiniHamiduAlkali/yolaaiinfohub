(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.NaviGooglePlaceMatching = factory();
  }
}(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  var ignoredSearchWords = new Set([
    'and', 'at', 'center', 'centers', 'centre', 'centres', 'for', 'in', 'of', 'the',
    'near', 'yola', 'adamawa', 'state', 'nigeria', 'places', 'services', 'locations'
  ]);

  function normalize(value) {
    return String(value || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
  }

  function searchTokens(value) {
    return normalize(value).split(/\s+/).filter(function (word) {
      return word && !ignoredSearchWords.has(word);
    }).map(function (word) {
      if (word.length > 4 && /ies$/.test(word)) return word.slice(0, -3) + 'y';
      if (word.length > 5 && /(ches|shes|xes|zes)$/.test(word)) return word.slice(0, -2);
      if (word.length > 3 && /s$/.test(word)) return word.slice(0, -1);
      return word;
    });
  }

  function matchesSearch(record, search) {
    var tokens = searchTokens(search);
    if (!tokens.length) return false;
    var content = searchTokens([
      record.displayName,
      record.category,
      record.subcategory,
      record.description,
      record.area,
      record.address,
      (record.tags || []).join(' '),
      (record.services || []).join(' ')
    ].join(' '));
    return tokens.some(function (token) { return content.indexOf(token) !== -1; });
  }

  function filterLocalRecords(records, scope) {
    scope = scope || { all: true };
    var categories = new Set((scope.categories || []).map(normalize));
    return (records || []).filter(function (record) {
      if (!record || record.status !== 'published') return false;
      if (scope.all) return true;
      if (scope.query) return matchesSearch(record, scope.query);
      if (scope.subcategory) return matchesSearch(record, scope.subcategory);
      if (categories.size) return categories.has(normalize(record.category));
      return scope.categoryLabel ? matchesSearch(record, scope.categoryLabel) : false;
    });
  }

  function combineGooglePlaceResults(googlePlaces, localRecords) {
    var recordsById = new Map();
    (localRecords || []).forEach(function (record) {
      if (!record || !record.googlePlaceId || record.status !== 'published') return;
      recordsById.set(record.googlePlaceId, record);
    });

    return (googlePlaces || []).map(function (googlePlace) {
      var id = googlePlace && String(googlePlace.id || googlePlace.place_id || '');
      return {
        googlePlace: googlePlace,
        localRecord: id ? recordsById.get(id) || null : null
      };
    });
  }

  function localOnlyRecords(records, googlePlaces, openNowOnly) {
    var googleIds = new Set((googlePlaces || []).map(function (place) {
      return place && String(place.id || place.place_id || '');
    }).filter(Boolean));
    var seenSlugs = new Set();
    return (records || []).filter(function (record) {
      if (!record || record.status !== 'published' || openNowOnly) return false;
      if (record.googlePlaceId && googleIds.has(record.googlePlaceId)) return false;
      var slug = String(record.slug || '');
      if (!slug || seenSlugs.has(slug)) return false;
      seenSlugs.add(slug);
      return true;
    });
  }

  function toExplorerPlace(record) {
    var coordinates = record && record.coordinates || {};
    var hasLat = coordinates.lat !== null && coordinates.lat !== undefined && coordinates.lat !== '';
    var hasLng = coordinates.lng !== null && coordinates.lng !== undefined && coordinates.lng !== '';
    var lat = hasLat ? Number(coordinates.lat) : NaN;
    var lng = hasLng ? Number(coordinates.lng) : NaN;
    var location = Number.isFinite(lat) && lat >= -90 && lat <= 90 &&
      Number.isFinite(lng) && lng >= -180 && lng <= 180
      ? { lat: lat, lng: lng }
      : null;
    return {
      id: record.googlePlaceId || '',
      displayName: record.displayName || 'Unnamed place',
      formattedAddress: [record.address, record.area].filter(Boolean).join(', '),
      location: location,
      types: [record.subcategory || record.category || 'Place'],
      rating: Number(record.ratingAverage) > 0 ? Number(record.ratingAverage) : undefined,
      userRatingCount: Number(record.reviewCount) > 0 ? Number(record.reviewCount) : undefined,
      nationalPhoneNumber: record.contact && record.contact.phone || '',
      websiteURI: record.contact && record.contact.website || '',
      _yolaLocalRecord: record,
      _yolaLocalOnly: true
    };
  }

  function composeExplorerPlaces(googlePlaces, localRecords, scope, openNowOnly) {
    var googleResults = googlePlaces || [];
    var publishedRecords = localRecords || [];
    var matches = combineGooglePlaceResults(googleResults, publishedRecords);
    var scopedRecords = filterLocalRecords(publishedRecords, scope);
    var localOnly = localOnlyRecords(scopedRecords, googleResults, openNowOnly);
    return {
      matches: matches,
      localOnlyRecords: localOnly,
      places: googleResults.concat(localOnly.map(toExplorerPlace))
    };
  }

  function placeName(place) {
    var name = place && place.displayName;
    return name && typeof name === 'object' ? name.text || '' : name || '';
  }

  function coordinates(value) {
    if (!value) return null;
    var rawLat = typeof value.lat === 'function' ? value.lat() : value.lat;
    var rawLng = typeof value.lng === 'function' ? value.lng() : value.lng;
    if (rawLat === null || rawLat === undefined || rawLat === '' ||
      rawLng === null || rawLng === undefined || rawLng === '') return null;
    var lat = Number(rawLat);
    var lng = Number(rawLng);
    return Number.isFinite(lat) && lat >= -90 && lat <= 90 &&
      Number.isFinite(lng) && lng >= -180 && lng <= 180
      ? { lat: lat, lng: lng }
      : null;
  }

  function distanceMeters(first, second) {
    var radians = Math.PI / 180;
    var dLat = (second.lat - first.lat) * radians;
    var dLng = (second.lng - first.lng) * radians;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(first.lat * radians) * Math.cos(second.lat * radians) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function nameSimilarity(first, second) {
    var firstTokens = new Set(searchTokens(first));
    var secondTokens = new Set(searchTokens(second));
    if (!firstTokens.size || !secondTokens.size) return 0;
    var shared = 0;
    firstTokens.forEach(function (token) {
      if (secondTokens.has(token)) shared++;
    });
    return (2 * shared) / (firstTokens.size + secondTokens.size);
  }

  function chooseGooglePlaceMatch(record, results, assignedIds) {
    var localCoordinates = coordinates(record && record.coordinates);
    var assigned = assignedIds || new Set();
    var candidates = (results || []).map(function (place) {
      var id = place && String(place.id || place.place_id || '');
      if (!id) return null;
      var similarity = nameSimilarity(record && record.displayName, placeName(place));
      var placeCoordinates = coordinates(place.location);
      var distance = localCoordinates && placeCoordinates
        ? distanceMeters(localCoordinates, placeCoordinates)
        : null;
      var address = normalize(place.formattedAddress || '');
      var localAddress = /\b(yola|jimeta|adamawa)\b/.test(address);
      var local = localAddress || distance !== null && distance <= 5000;
      var confidence = similarity +
        (distance !== null && distance <= 250 ? 0.08 : localAddress ? 0.03 : 0);
      return {
        id: id,
        name: placeName(place),
        address: place.formattedAddress || '',
        similarity: similarity,
        distance: distance,
        local: local,
        confidence: confidence
      };
    }).filter(Boolean).sort(function (a, b) {
      return b.confidence - a.confidence;
    });

    var best = candidates[0];
    if (!best || !best.local ||
      !(best.similarity >= 0.95 || best.similarity >= 0.84 && best.distance !== null && best.distance <= 250)) {
      return null;
    }
    if (candidates[1] && best.confidence - candidates[1].confidence < 0.06) return null;
    if (assigned.has(best.id)) return null;
    return best;
  }

  return {
    chooseGooglePlaceMatch: chooseGooglePlaceMatch,
    combineGooglePlaceResults: combineGooglePlaceResults,
    composeExplorerPlaces: composeExplorerPlaces,
    filterLocalRecords: filterLocalRecords,
    localOnlyRecords: localOnlyRecords,
    toExplorerPlace: toExplorerPlace
  };
}));
