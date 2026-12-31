import assert from 'node:assert/strict';
import test from 'node:test';
import { DEPARTMENT_THEMES, findCentrepieceBlock } from '../src/view/departmentThemes.js';
import { MURALS } from '../src/view/murals.js';
import { DEPARTMENTS } from '../src/data/departments.js';
import { DIFFICULTIES } from '../src/data/difficulties.js';
import { MALL } from '../src/data/mall.js';
import { PRODUCT_BY_ID, PRODUCTS } from '../src/data/products.js';
import { TEXTS } from '../src/data/texts.js';
import { BARGAIN } from '../src/sim/constants.js';
import { Floor } from '../src/sim/floor.js';
import { downhillNeighbour } from '../src/sim/navigation.js';
import { arrowAngle, directionFrom, SIGNED_ROUTES } from '../src/view/signage.js';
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

test('products are in their own departments', () => {
  assert.equal(MALL.departments.length, DEPARTMENTS.length);
  for (const { id, landmark } of DEPARTMENTS) {
    assert.ok(TEXTS.departments[id], id);
    assert.equal(PRODUCT_BY_ID[landmark].department, id);
    assert.ok(floor.displaysIn(id).length >= 3, id);
    for (const { productId, x, z, facing } of floor.displaysIn(id)) {
      const { column, row } = floor.toTile(x - facing[0], z - facing[1]);
      assert.equal(floor.departmentAt(column, row).id, id, productId);
    }
  }
});

test('signposts keep to the right escalators and do not reveal trapdoors', () => {
  const posts = floor.findTiles('I');
  assert.ok(posts.length > 0);
  for (const post of posts) {
    for (const { id } of DEPARTMENTS) {
      const targets = floor.displaysIn(id).map(({ front }) => front);
      const distances = floor.distancesTo(targets, SIGNED_ROUTES);
      const direction = directionFrom(floor, post, targets);
      assert.ok(Math.abs(direction.length() - 1) < 1e-6);
      const [dx, dz] = floor
        .openSides(post.column, post.row)
        .reduce((best, side) =>
          exitDistance(post, side) < exitDistance(post, best) ? side : best,
        );
      function exitDistance({ column, row }, [sideX, sideZ]) {
        return distances[(row + sideZ) * floor.columns + column + sideX];
      }
      let place = { column: post.column + dx, row: post.row + dz };
      for (let step = 0; step < 200; step += 1) {
        const next = downhillNeighbour(floor, distances, place.column, place.row);
        if (!next || floor.rideFrom(place.column, place.row)) break;
        assert.ok(!floor.rideFrom(next.column, next.row)?.isSecret);
        const cost = floor.stepCost(place.column, place.row, next.row - place.row);
        assert.equal(cost, 1, `${id} from ${post.column},${post.row}`);
        place = next;
      }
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
      const events = autoplay(match, 900);
      const count = (type) => events.filter((event) => event.type === type).length;
      assert.ok(match.isOver, `seed ${seed}`);
      assert.equal(count('offer'), BARGAIN.rounds);
      assert.ok(count('offerTaken') >= BARGAIN.rounds - 1, `${count('offerTaken')} taken`);
      assert.ok(count('finish') >= 1);
    }
  });
}

test('beginners get a long head start, but blunder into trapdoors now and then', () => {
  const { aiPace: pace, wits } = DIFFICULTIES.find(({ id }) => id === 'easy');
  const match = createMatch({ store: MALL, seed: 4, pace, wits });
  const delays = [];
  let offeredAt = 0;
  let falls = 0;
  const { emit } = match;
  match.emit = (type, details) => {
    if (type === 'offer') offeredAt = match.time;
    if (type === 'offerTaken') delays.push(match.time - offeredAt);
    if (type === 'rideStart' && details.route.isSecret) falls += 1;
    emit.call(match, type, details);
  };
  autoplay(match, 900);
  const mean = delays.reduce((sum, delay) => sum + delay, 0) / delays.length;
  assert.ok(mean > 25, `${mean.toFixed(0)} s`);
  assert.ok(falls > 0);
});

test('every department has a theme, a mural and room for its centrepiece', () => {
  const floor = new Floor(MALL);
  for (const { id } of DEPARTMENTS) {
    const { trees, props, centrepiece } = DEPARTMENT_THEMES[id];
    for (const build of [...trees, ...props, centrepiece])
      assert.ok(build().children.length > 0, id);
    assert.ok(MURALS[id], id);
    const block = findCentrepieceBlock(floor, id);
    const nearest = Math.min(
      ...floor.displays.map(({ x, z }) => Math.hypot(x - block.x, z - block.z)),
    );
    assert.ok(nearest > 1.2, `${id} ${nearest}`);
  }
});

test('nothing blocks the way of those who drive straight ahead at the start', () => {
  const floor = new Floor(MALL);
  const clearTiles = 5;
  for (const { column, row } of floor.starts) {
    for (let step = 1; step <= clearTiles; step += 1) {
      assert.equal(floor.tileAt(column, row - step), '.', `${column},${row - step}`);
    }
  }
});

test('the arrows of a signpost are right for whoever reads that side', () => {
  const north = { x: 0, z: -1 };
  const east = { x: 1, z: 0 };
  // Somebody south of the sign reads its southern side while looking north.
  const [southSide, eastSide, northSide] = [0, Math.PI / 2, Math.PI];
  const quarter = Math.PI / 2;
  const isClose = (angle, wanted) => assert.ok(Math.abs(Math.cos(angle - wanted) - 1) < 1e-9);
  isClose(arrowAngle(north, southSide), 0);
  isClose(arrowAngle(east, southSide), quarter);
  isClose(arrowAngle(east, northSide), -quarter);
  isClose(arrowAngle(north, northSide), Math.PI);
  isClose(arrowAngle(north, eastSide), quarter);
});

test('there is room around the checkouts', () => {
  const floor = new Floor(MALL);
  const room = 3;
  const lanes = floor.finishTiles.filter(
    ({ column, row }) => floor.tileAt(column, row - 1) !== 'X',
  );
  assert.ok(lanes.length > 0);
  for (const { column, row } of lanes) {
    for (let step = 1; step <= room; step += 1) {
      assert.equal(floor.tileAt(column, row - step), '.', `${column},${row - step}`);
    }
  }
});
