import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTERS } from '../src/data/characters.js';
import { PRODUCTS } from '../src/data/products.js';
import { STORES } from '../src/data/stores.js';
import { Floor } from '../src/sim/floor.js';
import { autoplay, createMatch } from './helpers.js';

test('all characters have equally strong stats', () => {
  for (const { id, stats } of CHARACTERS) {
    const total = Object.values(stats).reduce((sum, stat) => sum + stat, 0);
    assert.equal(total, 12, id);
  }
});

for (const store of STORES) {
  test(`${store.id}: the floor plan is a closed rectangle`, () => {
    const width = store.plan[0].length;
    for (const [index, row] of store.plan.entries()) {
      assert.equal(row.length, width, `row ${index}`);
      assert.ok(row.startsWith('#') && row.endsWith('#'), `row ${index}`);
    }
    assert.match(store.plan[0], /^#+$/);
    assert.match(store.plan.at(-1), /^#+$/);
  });

  test(`${store.id}: every product, power-up and checkout can be reached`, () => {
    const floor = new Floor(store);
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

  test(`${store.id}: storeys only meet at ramps`, () => {
    const floor = new Floor(store);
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

  test(`${store.id}: robots only drive on open floor`, () => {
    const floor = new Floor(store);
    for (const route of store.robots) {
      const [from, to] = route.map(([column, row]) => floor.centre(column, row));
      assert.ok(floor.isPathClear(from, to, 0.95), JSON.stringify(route));
    }
  });

  test(`${store.id}: computer drivers finish every mode`, () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const race = createMatch({ store, seed });
      autoplay(race, 200);
      assert.ok(race.isOver, `list race, seed ${seed}`);
      assert.ok(race.racers.some((racer) => racer.finishTime !== null));
    }
    const trial = createMatch({ store, mode: 'trial', racers: 1 });
    autoplay(trial, 200);
    assert.ok(trial.isOver, 'time trial');
    const offers = createMatch({ store, mode: 'offers' });
    autoplay(offers, 200);
    assert.ok(offers.isOver, 'offers');
    assert.ok(offers.standings()[0].score > 0);
  });
}

test('midsummer: the slide is one way', () => {
  const store = STORES.find(({ id }) => id === 'midsummer');
  const floor = new Floor(store);
  const top = floor.centre(27, 5);
  const bottom = floor.centre(27, 20);
  const down = floor.walkingDistance(top.x, top.z, [{ column: 27, row: 20 }]);
  const up = floor.walkingDistance(bottom.x, bottom.z, [{ column: 27, row: 5 }]);
  assert.equal(down, 15);
  assert.ok(up > down);
});
