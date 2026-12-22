import test from 'node:test';
import assert from 'node:assert/strict';
import { fixtureTime, normalizeMatchStatus } from './match-status.ts';

test('scheduled dates fill missing upcoming times without inventing actual starts', () => {
  const scheduled = '2027-01-15T16:00:00Z';
  const start = '2027-01-15T16:10:00Z';
  assert.equal(fixtureTime('not_started', null, scheduled), scheduled);
  assert.equal(fixtureTime('not_started', 'invalid', scheduled), scheduled);
  assert.equal(fixtureTime('not_started', start, scheduled), start);
  for (const status of ['running','finished','postponed','canceled']) {
    assert.equal(fixtureTime(status, null, scheduled), '');
  }
});

test('only an explicit running source status can produce a live match', () => {
  for (const requested of ['running', 'upcoming', 'finished'] as const) {
    assert.equal(normalizeMatchStatus('running', requested), 'running');
    assert.equal(normalizeMatchStatus('finished', requested), 'finished');
    assert.equal(normalizeMatchStatus('not_started', requested), 'upcoming');
    for (const status of ['canceled', 'postponed', 'unknown', '', null, undefined]) {
      assert.notEqual(normalizeMatchStatus(status, requested), 'running');
    }
  }
});
