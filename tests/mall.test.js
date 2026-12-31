import assert from 'node:assert/strict';
import test from 'node:test';
import { DIFFICULTIES } from '../src/data/difficulties.js';
import { MALL } from '../src/data/mall.js';
import { PRODUCTS } from '../src/data/products.js';
import { BARGAIN } from '../src/sim/constants.js';
import { Floor } from '../src/sim/floor.js';
import { autoplay, createMatch } from './helpers.js';

const floor = new Floor(MALL);

test('the floor plan is a closed rectangle', () => {
  const width = MALL.plan[0].length;
  for (const [index, row] of MALL.plan.entries()) {
    assert.equal(row.length, width, `row ${index}`);
    assert.ok(row.startsWith('#') && row.endsWith('#'), `row ${index}`);
  }
  assert.match(MALL.plan[0], /^#+$/);
  assert.match(MALL.plan.at(-1), /^#+$/);
});

test('every product, power-up and checkout can be reached', () => {
  assert.equal(floor.displays.length, PRODUCTS.length);
  const targets = [
    ...floor.displays.map((display) => display.front),
    ...floor.finishTiles,
    ...floor.powerupTiles,
  ];
  for (const start of floor.starts) {
    for (const target of targets) {
      const distance = floor.walkingDistance(start.x, start.z, [target]);
      assert.ok(Number.isFinite(distance), JSON.stringify(target));
    }
  }
});

test('everybody has time to reach the checkout from anywhere', () => {
  const slowestTilesPerSecond = 1.9;
  const longest = Math.max(
    ...floor.displays.map(({ front }) => {
      const { x, z } = floor.centre(front.column, front.row);
      return floor.walkingDistance(x, z, floor.finishTiles);
    }),
  );
  assert.ok(longest / slowestTilesPerSecond < BARGAIN.checkoutSeconds, `${longest} tiles`);
});

test('storeys only meet at escalators', () => {
  const largestStep = 0.8;
  floor.forEachTile((_, column, row) => {
    if (floor.isSolid(column, row)) return;
    const { x, z } = floor.centre(column, row);
    for (const [dx, dz] of floor.openSides(column, row)) {
      const next = floor.centre(column + dx, row + dz);
      const step = Math.abs(floor.heightAt(x, z) - floor.heightAt(next.x, next.z));
      assert.ok(step <= largestStep, `step of ${step} at ${column},${row}`);
    }
  });
});

test('robots only drive on open floor', () => {
  for (const route of MALL.robots) {
    const [from, to] = route.map(([column, row]) => floor.centre(column, row));
    assert.ok(floor.isPathClear(from, to, 0.95), JSON.stringify(route));
  }
});

for (const { id, aiPace: pace, wits } of DIFFICULTIES) {
  test(`${id} computer drivers play whole matches`, () => {
    for (const seed of [1, 2, 3]) {
      const match = createMatch({ store: MALL, seed, pace, wits });
      const events = autoplay(match, 500);
      const count = (type) => events.filter((event) => event.type === type).length;
      assert.ok(match.isOver, `seed ${seed}`);
      assert.equal(count('offer'), BARGAIN.rounds);
      assert.ok(count('offerTaken') >= BARGAIN.rounds - 1, `${count('offerTaken')} taken`);
      assert.ok(count('finish') >= 1);
    }
  });
}
