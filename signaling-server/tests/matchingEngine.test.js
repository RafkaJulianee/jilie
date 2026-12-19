import test from 'node:test';
import assert from 'node:assert/strict';
import { RegionalMatchingEngine } from '../src/services/matchingEngine.js';

const BDG = { country_id: 1, province_id: 10, city_id: 101 };
const BKS = { country_id: 1, province_id: 10, city_id: 102 };
const SBY = { country_id: 1, province_id: 11, city_id: 201 };
const SGP = { country_id: 2, province_id: 20, city_id: 301 };

test('city scope only pairs users with identical country, province, and city', () => {
  const engine = new RegionalMatchingEngine();
  engine.enqueue({ userId: 1, socketId: 's1', scope: 'city', region: BDG });
  engine.enqueue({ userId: 2, socketId: 's2', scope: 'city', region: BKS });
  assert.equal(engine.findMatchFor(1), null);

  engine.enqueue({ userId: 3, socketId: 's3', scope: 'city', region: BDG });
  const match = engine.findMatchFor(1);
  assert.ok(match);
  assert.equal(match.userOne.userId, 1);
  assert.equal(match.userTwo.userId, 3);
  assert.equal(match.matchedScope, 'city');
});

test('bidirectional scope check prevents global user matching city-only user from another city', () => {
  const engine = new RegionalMatchingEngine();
  engine.enqueue({ userId: 1, socketId: 's1', scope: 'city', region: BDG });
  engine.enqueue({ userId: 2, socketId: 's2', scope: 'global', region: SGP });
  assert.equal(engine.findMatchFor(1), null);
  assert.equal(engine.findMatchFor(2), null);

  // Global user in the same city satisfies both scopes.
  engine.enqueue({ userId: 3, socketId: 's3', scope: 'global', region: BDG });
  const match = engine.findMatchFor(1);
  assert.ok(match);
  assert.equal(match.userTwo.userId, 3);
  assert.equal(match.matchedScope, 'city');
});

test('province, country, and global scopes match accurately', () => {
  const engine = new RegionalMatchingEngine();
  engine.enqueue({ userId: 1, socketId: 's1', scope: 'province', region: BDG });
  engine.enqueue({ userId: 2, socketId: 's2', scope: 'province', region: BKS });
  const provMatch = engine.findMatchFor(1);
  assert.ok(provMatch);
  assert.equal(provMatch.matchedScope, 'province');

  engine.enqueue({ userId: 3, socketId: 's3', scope: 'country', region: BDG });
  engine.enqueue({ userId: 4, socketId: 's4', scope: 'country', region: SBY });
  const countryMatch = engine.findMatchFor(3);
  assert.ok(countryMatch);
  assert.equal(countryMatch.matchedScope, 'country');

  engine.enqueue({ userId: 5, socketId: 's5', scope: 'global', region: BDG });
  engine.enqueue({ userId: 6, socketId: 's6', scope: 'global', region: SGP });
  const globalMatch = engine.findMatchFor(5);
  assert.ok(globalMatch);
  assert.equal(globalMatch.matchedScope, 'global');
});

test('never matches self, busy users, or unilaterally/mutually blocked users', () => {
  const engine = new RegionalMatchingEngine();
  engine.enqueue({ userId: 1, socketId: 's1', scope: 'global', region: BDG });
  assert.equal(engine.findMatchFor(1), null);

  // Blocked in one direction prevents match both ways.
  engine.enqueue({ userId: 2, socketId: 's2', scope: 'global', region: BDG, blockedIds: [1] });
  assert.equal(engine.findMatchFor(1), null);
  assert.equal(engine.findMatchFor(2), null);

  // Busy user cannot be enqueued.
  engine.markInSession(10, 11);
  const busyRes = engine.enqueue({ userId: 10, socketId: 's10', scope: 'global', region: BDG });
  assert.equal(busyRes.queued, false);
});

test('anti-repeat avoids recent partner when another candidate exists and enforces skip cooldown', () => {
  const t0 = 1_000_000;
  const engine = new RegionalMatchingEngine({ skipCooldownMs: 15000, repeatFallbackWaitMs: 5000 });
  engine.recordEncounter(1, 2, { skipped: true }, t0);

  // Immediately after Next, user 1 and 2 are in cooldown, so user 3 is chosen.
  engine.enqueue({ userId: 1, socketId: 's1', scope: 'city', region: BDG }, t0 + 1000);
  engine.enqueue({ userId: 2, socketId: 's2', scope: 'city', region: BDG }, t0 + 1000);
  engine.enqueue({ userId: 3, socketId: 's3', scope: 'city', region: BDG }, t0 + 1000);

  const match = engine.findMatchFor(1, t0 + 1000);
  assert.ok(match);
  assert.equal(match.userTwo.userId, 3);

  // If only user 2 remains, match is blocked during skip cooldown, then allowed as fallback after cooldown + wait.
  engine.releaseFromSession(1);
  engine.releaseFromSession(3);
  engine.enqueue({ userId: 1, socketId: 's1', scope: 'city', region: BDG }, t0 + 2000);
  assert.equal(engine.findMatchFor(1, t0 + 10000), null);

  const fallback = engine.findMatchFor(1, t0 + 20000);
  assert.ok(fallback);
  assert.equal(fallback.userTwo.userId, 2);
});

test('collectTimedOutEntries fires once after matchTimeoutMs', () => {
  const engine = new RegionalMatchingEngine({ matchTimeoutMs: 10000 });
  engine.enqueue({ userId: 1, socketId: 's1', scope: 'city', region: BDG }, 1000);
  assert.equal(engine.collectTimedOutEntries(5000).length, 0);
  assert.equal(engine.collectTimedOutEntries(11500).length, 1);
  assert.equal(engine.collectTimedOutEntries(15000).length, 0);
});
