// Shared Google Maps JavaScript API loader.
(function (window) {
  'use strict';

  var loadingPromise;
  var apiKeyPromise;

  function apiBase() {
    return window.getApiBase ? window.getApiBase() : '';
  }

  function getApiKey() {
    if (!apiKeyPromise) {
      apiKeyPromise = fetch(apiBase() + '/api/maps-key')
        .then(function (response) {
          if (!response.ok) {
            throw new Error('Google Maps API key endpoint returned HTTP ' + response.status + '. Start the Node backend to use maps.');
          }
          return response.json();
        })
        .then(function (body) {
          if (!body.apiKey) throw new Error(body.error || 'Google Maps API key is not configured.');
          return body.apiKey;
        });
      apiKeyPromise.catch(function () {
        apiKeyPromise = null;
      });
    }
    return apiKeyPromise;
  }

  function safeErrorMessage(error) {
    var message = error && error.stack
      ? error.stack
      : error && error.message
        ? error.message
        : String(error || 'Unknown Google Maps error');
    return String(message).replace(/([?&]key=)[^&\s"'<>]+/gi, '$1[redacted]');
  }

  function geocodeV4(endpoint, query) {
    return getApiKey().then(function (apiKey) {
      var url = 'https://geocode.googleapis.com/v4/geocode/' + endpoint +
        '?key=' + encodeURIComponent(apiKey) + (query ? '&' + query : '');
      var controller = new AbortController();
      var timeout = setTimeout(function () { controller.abort(); }, 15000);
      return fetch(url, { signal: controller.signal })
        .then(function (response) {
          return response.json().then(function (body) {
            if (!response.ok) {
              throw new Error(body.error && body.error.message || 'Google Geocoding API returned HTTP ' + response.status + '.');
            }
            return body;
          });
        })
        .finally(function () {
          clearTimeout(timeout);
        });
    });
  }

  function firstAddressComponent(components, types) {
    var match = components.find(function (component) {
      return Array.isArray(component.types) && component.types.some(function (type) {
        return types.indexOf(type) !== -1;
      });
    });
    return match ? String(match.longText || match.shortText || '').trim().slice(0, 160) : '';
  }

  function reverseGeocode(lat, lng) {
    var latitude = Number(lat);
    var longitude = Number(lng);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
      latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
      return Promise.reject(new Error('Valid coordinates are required for location lookup.'));
    }

    return geocodeV4('location/' + encodeURIComponent(latitude + ',' + longitude))
      .then(function (body) {
        var result = Array.isArray(body.results) ? body.results[0] : null;
        if (!result) throw new Error('Google could not resolve a readable address for this location.');

        var components = Array.isArray(result.addressComponents) ? result.addressComponents : [];
        var formattedAddress = String(result.formattedAddress || '').trim().slice(0, 500);
        var location = {
          formattedAddress: formattedAddress,
          placeName: firstAddressComponent(components, ['point_of_interest', 'premise', 'establishment']) ||
            formattedAddress.split(',')[0].trim().slice(0, 160),
          neighborhood: firstAddressComponent(components, ['neighborhood', 'sublocality', 'sublocality_level_1']),
          locality: firstAddressComponent(components, ['locality', 'postal_town', 'administrative_area_level_3']),
          district: firstAddressComponent(components, ['administrative_area_level_2']),
          region: firstAddressComponent(components, ['administrative_area_level_1']),
          country: firstAddressComponent(components, ['country']),
          postalCode: firstAddressComponent(components, ['postal_code']),
        };
        if (!Object.values(location).some(Boolean)) {
          throw new Error('Google returned no readable address details for this location.');
        }
        return location;
      });
  }

  function loadGoogleMaps() {
    if (window.google && window.google.maps) return Promise.resolve(window.google.maps);
    if (loadingPromise) return loadingPromise;

    loadingPromise = getApiKey()
      .then(function (apiKey) {
        return new Promise(function (resolve, reject) {
          var callbackName = '__yolaGoogleMapsReady';
          var script = document.createElement('script');
          window[callbackName] = function () {
            delete window[callbackName];
            resolve(window.google.maps);
          };
          window.gm_authFailure = function () {
            reject(new Error('Google rejected the Maps API key. Check billing, enabled APIs, and HTTP referrer restrictions.'));
          };
          script.async = true;
          script.defer = true;
          script.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(apiKey) +
            '&libraries=places,geometry&loading=async&callback=' + callbackName;
          script.onerror = function () {
            delete window[callbackName];
            reject(new Error('The Google Maps JavaScript API could not be loaded.'));
          };
          document.head.appendChild(script);
        });
      });

    loadingPromise.catch(function () {
      loadingPromise = null;
    });
    return loadingPromise;
  }

  window.YolaGoogleMaps = window.YolaGoogleMaps || {};
  window.YolaGoogleMaps.load = loadGoogleMaps;
  window.YolaGoogleMaps.getApiKey = getApiKey;
  window.YolaGoogleMaps.safeErrorMessage = safeErrorMessage;
  window.YolaGoogleMaps.geocodeV4 = geocodeV4;
  window.YolaGoogleMaps.reverseGeocode = reverseGeocode;
  window.ensureGoogleMapsSDK = loadGoogleMaps;
})(window);
