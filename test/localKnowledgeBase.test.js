const test = require('node:test');
const assert = require('node:assert/strict');
const { searchLocalKnowledge } = require('../server/localKnowledgeBase');

test('local knowledge search finds the NIN guidance and official NIMC links', () => {
  const result = searchLocalKnowledge('How do I apply for a NIN in Yola?');

  assert.match(result, /National Identification Number/);
  assert.match(result, /nimc\.gov\.ng\/enrolment-centres/);
  assert.match(result, /penrol\.nimc\.gov\.ng/);
  assert.doesNotMatch(result, /DevFest Yola 2026/);
});

test('local knowledge search returns the dated DevFest listing and source', () => {
  const result = searchLocalKnowledge('DevFest Yola 2026 date and venue');

  assert.match(result, /5 December 2026/);
  assert.match(result, /School of Law Auditorium/);
  assert.match(result, /gdg\.community\.dev\/events\/details/);
});

test('local knowledge search gives sourced history for Yola', () => {
  const result = searchLocalKnowledge('When was Yola founded?');

  assert.match(result, /1841/);
  assert.match(result, /Modibbo Adama/);
  assert.match(result, /britannica\.com\/place\/Yola/);
});

test('local knowledge search returns no excerpt for an unrelated query', () => {
  assert.equal(searchLocalKnowledge('unrelated quantum widget xyzzy'), '');
});
