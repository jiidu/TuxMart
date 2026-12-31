import assert from 'node:assert/strict';
import test from 'node:test';
import { STORE_BY_ID, STORES } from '../src/data/stores.js';
import { STEP_SECONDS } from '../src/sim/constants.js';
import { Floor } from '../src/sim/floor.js';
import { advance, createMatch, skipCountdown } from './helpers.js';

const store = STORE_BY_ID.mall;

function boardedMatch(rideIndex, racers = 1) {
  const match = createMatch({ store, racers });
  skipCountdown(match);
  const [racer] = match.racers;
  const route = match.floor.rides[rideIndex];
  Object.assign(racer, { x: route.start.x, z: route.start.z });
  advance(match, 1);
  return { match, racer, route };
}

for (const { id } of STORES.filter(({ rides }) => rides)) {
  test(`${id}: rides start and end on open, level floor`, () => {
    const floor = new Floor(STORE_BY_ID[id]);
    for (const { start, end } of floor.rides) {
      for (const { column, row } of [start, end]) {
        assert.equal(floor.tileAt(column, row), '.', `${column},${row}`);
        assert.ok(!floor.store.robots.flat().some(([c, r]) => c === column && r === row));
      }
      assert.equal(floor.rideFrom(end.column, end.row), undefined);
    }
    const starts = floor.rides.map(({ start }) => `${start.column},${start.row}`);
    const fronts = floor.displays.map(({ front }) => `${front.column},${front.row}`);
    assert.ok(!fronts.some((front) => starts.includes(front)));
  });
}

store.rides.forEach(({ kind }, index) => {
  test(`mall ride ${index}: the ${kind} carries a racer and their cart to the other end`, () => {
    const { match, racer, route } = boardedMatch(index);
    assert.equal(racer.ride.route, route);
    advance(match, Math.floor(route.seconds / STEP_SECONDS / 2), [{ throttle: 1, steer: 1 }]);
    assert.ok(racer.ride.height > Math.max(route.start.height, route.end.height));
    while (racer.ride) advance(match, 1);
    assert.deepEqual(match.floor.toTile(racer.x, racer.z), {
      column: route.end.column,
      row: route.end.row,
    });
    assert.equal(racer.parkedCart, null);
    const types = match.takeEvents().map(({ type }) => type);
    assert.ok(types.includes('rideStart') && types.includes('rideEnd'));
  });
});

test('racers in the air pass over everything on the floor', () => {
  const { match, racer } = boardedMatch(2, 2);
  const [, other] = match.racers;
  advance(match, 30);
  Object.assign(other, { x: racer.x, z: racer.z, vx: 0, vz: 0 });
  match.takeEvents();
  advance(match, 1);
  assert.equal(other.vx, 0);
  assert.ok(!match.takeEvents().some(({ type }) => type === 'bump'));
});

test('routes use a ride when it is quicker, but never walk across its start', () => {
  const floor = new Floor(store);
  const { start, end, costInTiles } = floor.rides[0];
  const besideStart = floor.centre(start.column, start.row + 1);
  const distance = floor.walkingDistance(besideStart.x, besideStart.z, [end]);
  // Distances are stored as 32-bit numbers.
  assert.ok(Math.abs(distance - (costInTiles + 1)) < 0.001, `${distance}`);
  const above = { column: start.column, row: start.row - 1 };
  assert.ok(floor.walkingDistance(besideStart.x, besideStart.z, [above]) > 2);
});

test('a fountain is found as one square', () => {
  const sizes = new Floor(store).findFountains().map(({ tiles }) => tiles);
  assert.deepEqual(sizes, [2, 4]);
});
