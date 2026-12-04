'use strict';

(function exposeMapLocationIntent(root) {
  const intent = Object.freeze({
    locationErrorCode(error) {
      if (error?.code === 1) return 'permission-denied';
      if (error?.code === 2) return 'position-unavailable';
      if (error?.code === 3) return 'timeout';
      return 'unknown';
    },
    shouldRetryLocation(errorCode, attempt) {
      return errorCode === 'position-unavailable' && attempt === 0;
    },
    isCurrentLocationRequest(text) {
      return /\b(?:my|our)\s+(?:(?:current|present|physical)\s+)?(?:location|position|gps)\b|\b(?:current|present|physical)\s+(?:location|position)\b|\b(?:browser|device)(?:['’]s)?\s+(?:current\s+)?(?:location|position|gps)\b|\b(?:allow|request|enable|use|get|share)\s+(?:(?:the|my|your)\s+)?(?:browser(?:['’]s)?\s+)?(?:current\s+)?(?:location|position|gps)(?:\s+access?)?\b|\b(?:location|position)\s+access?\b|\b(?:from|near|around)\s+(?:here|where\s+i\s+(?:am|['’]m)|where\s+i\s+currently\s+am)\b|\bnear\s+me\b|\bwhere\s+i\s+(?:am|['’]m)(?:\s+currently)?\b/i.test(text);
    },
    isLocationDescriptionRequest(text) {
      return /\bwhere\s+am\s+i(?:\s+(?:right\s+now|currently|located))?\b|\b(?:tell|show|describe|identify)\s+me\s+where\s+i\s+am\b|\b(?:what(?:'s|\s+is)|tell\s+me(?:\s+what)?)\s+(?:my\s+)?(?:current\s+)?(?:location|position|address)\b|\bwhat\s+(?:area|city|town|neighbou?rhood)\s+am\s+i\s+in\b|\bdescribe\s+my\s+(?:current\s+)?(?:location|position)\b/i.test(text);
    },
    assistantOfferedCurrentLocation(text) {
      return /\b(?:current|present)\s+(?:location|position|gps)\b|\b(?:device|browser)(?:['’]s)?\s+(?:current\s+)?(?:location|position|gps)\b|\b(?:your|my)\s+(?:current\s+)?(?:location|position)\b|\buse\s+(?:your|my)\s+(?:current\s+)?(?:location|position)\b|\b(?:location|position)\s+access?\b/i.test(text);
    },
  });

  if (typeof module === 'object' && module.exports) {
    module.exports = intent;
  } else {
    root.YolaMapLocationIntent = intent;
  }
})(typeof window === 'undefined' ? globalThis : window);
