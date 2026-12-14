import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, parseStations, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig coerces and clamps the refresh interval', () => {
  assert.equal(normalizeConfig({ poll_frequency: '600' }).poll_frequency, 600);
  assert.equal(normalizeConfig({ poll_frequency: 5 }).poll_frequency, 60);
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 300);
});

test('parseStations upper-cases, deduplicates and drops invalid codes', () => {
  assert.deepEqual(parseStations('ny, np;tr NY !!'), ['NY', 'NP', 'TR']);
  assert.deepEqual(parseStations(undefined), []);
});
