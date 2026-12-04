'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  assistantOfferedCurrentLocation,
  isCurrentLocationRequest,
  isLocationDescriptionRequest,
  locationErrorCode,
  shouldRetryLocation,
} = require('../components/AI/mapLocationIntent');

test('geolocation errors distinguish blocked permission from unavailable coordinates', () => {
  assert.equal(locationErrorCode({ code: 1 }), 'permission-denied');
  assert.equal(locationErrorCode({ code: 2 }), 'position-unavailable');
  assert.equal(locationErrorCode({ code: 3 }), 'timeout');
  assert.equal(locationErrorCode({ code: 0 }), 'unknown');
});

test('only position-unavailable receives one retry', () => {
  assert.equal(shouldRetryLocation('position-unavailable', 0), true);
  assert.equal(shouldRetryLocation('position-unavailable', 1), false);
  assert.equal(shouldRetryLocation('permission-denied', 0), false);
  assert.equal(shouldRetryLocation('timeout', 0), false);
});

test('location intent recognizes common current-position wording', () => {
  for (const text of [
    'Give me directions from my current position to Yola Airport',
    'How do I get to the airport from where I am?',
    'Find directions from here to Yola Airport',
    'What is near me?',
    "I don't see the prompt to accept and allow the location acces",
    'Please use your browser’s location',
  ]) {
    assert.equal(isCurrentLocationRequest(text), true, text);
  }
});

test('location intent does not prompt for unrelated destination-only questions', () => {
  assert.equal(isCurrentLocationRequest('How do I get to Yola Airport?'), false);
});

test('location-description intent distinguishes "where am I" from route-origin requests', () => {
  for (const text of [
    'Where am I?',
    'Tell me where I am.',
    'What city am I in?',
    'What is my current address?',
  ]) {
    assert.equal(isLocationDescriptionRequest(text), true, text);
  }
  assert.equal(isLocationDescriptionRequest('How do I get to the airport from where I am?'), false);
});

test('location confirmations require an assistant location offer', () => {
  assert.equal(assistantOfferedCurrentLocation('May I use your current position?'), true);
  assert.equal(assistantOfferedCurrentLocation('I can request browser location permission.'), true);
  assert.equal(assistantOfferedCurrentLocation('I can use your browser’s location.'), true);
  assert.equal(assistantOfferedCurrentLocation('The airport is northwest of town.'), false);
});
