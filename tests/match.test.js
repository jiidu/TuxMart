import assert from 'node:assert/strict';
import test from 'node:test';
import { STORE_BY_ID } from '../src/data/stores.js';
import { LIST_LENGTH } from '../src/sim/constants.js';
import { speedOf } from '../src/sim/racer.js';
import { collectedCount } from '../src/sim/rules.js';
import { advance, autoplay, createMatch, skipCountdown } from './helpers.js';

const store = STORE_BY_ID.corner;

function startedMatch(options) {
  const match = createMatch({ store, ...options });
  skipCountdown(match);
  return match;
}

function moveToProduct(match, racer, productId) {
  const { front } = match.floor.displayOf(productId);
  Object.assign(racer, match.floor.centre(front.column, front.row), { vx: 0, vz: 0 });
}

test('nobody moves during the countdown', () => {
  const match = createMatch({ store });
  const { x, z } = match.racers[0];
  advance(match, 60, [{ throttle: 1 }]);
  assert.deepEqual([match.racers[0].x, match.racers[0].z], [x, z]);
});

test('sprinting is faster and uses stamina', () => {
  const match = startedMatch({ racers: 2 });
  advance(match, 40, [{ throttle: 1, sprint: true }, { throttle: 1 }]);
  const [sprinter, walker] = match.racers;
  assert.ok(speedOf(sprinter) > speedOf(walker));
  assert.ok(sprinter.stamina < 1);
});

test('products cannot be picked up while pushing the cart', () => {
  const match = startedMatch({ racers: 1 });
  const [racer] = match.racers;
  moveToProduct(match, racer, racer.list[0].productId);
  advance(match, 2);
  assert.equal(racer.carrying, null);
  assert.equal(collectedCount(racer), 0);
});

test('a product is fetched on foot and can be carried to the cart', () => {
  const match = startedMatch({ racers: 1 });
  const [racer] = match.racers;
  const { productId } = racer.list[0];
  advance(match, 1, [{ toggleCart: true }]);
  const cart = racer.parkedCart;
  moveToProduct(match, racer, productId);
  advance(match, 1);
  assert.equal(racer.carrying, productId);
  assert.equal(collectedCount(racer), 0);
  Object.assign(racer, { x: cart.x, z: cart.z + 1 });
  advance(match, 1);
  assert.equal(racer.carrying, null);
  assert.equal(collectedCount(racer), 1);
  advance(match, 1, [{ toggleCart: true }]);
  assert.equal(racer.parkedCart, null);
});

/** Throws from five metres behind the cart, with a fixed amount of luck. */
function throwWithLuck(luck) {
  const match = startedMatch({ racers: 1 });
  const [racer] = match.racers;
  const { productId } = racer.list[0];
  advance(match, 1, [{ toggleCart: true }]);
  Object.assign(racer.parkedCart, { x: 20, z: 24, vx: 0, vz: 0 });
  Object.assign(racer, { x: 20, z: 29, vx: 0, vz: 0, heading: 0, carrying: productId });
  match.random = () => luck;
  advance(match, 1, [{ usePowerup: true }]);
  assert.equal(racer.carrying, null);
  advance(match, 60);
  return { match, racer };
}

test('a good throw lands in the cart', () => {
  const { match, racer } = throwWithLuck(0.5);
  assert.equal(collectedCount(racer), 1);
  assert.equal(match.floorItems.length, 0);
});

test('a bad throw leaves the product on the floor', () => {
  // The highest roll throws too far; short throws can still drop in over the near edge.
  const { match, racer } = throwWithLuck(0.999);
  assert.equal(collectedCount(racer), 0);
  assert.equal(match.floorItems.length, 1);
});

test('a cart left on a ramp rolls away downhill', () => {
  const match = createMatch({ store: STORE_BY_ID.midsummer, racers: 1 });
  skipCountdown(match);
  const [racer] = match.racers;
  Object.assign(racer, match.floor.centre(23, 17));
  advance(match, 1, [{ toggleCart: true }]);
  const before = racer.parkedCart.z;
  advance(match, 120);
  assert.ok(racer.parkedCart.z > before + 5);
});

test('the checkout only accepts a complete list', () => {
  const match = startedMatch({ racers: 1 });
  const [racer] = match.racers;
  const lane = match.floor.finishTiles[0];
  Object.assign(racer, { x: lane.x, z: lane.z });
  advance(match, 1);
  assert.equal(racer.finishTime, null);
  racer.list.forEach((entry) => (entry.collected = true));
  advance(match, 1);
  assert.notEqual(racer.finishTime, null);
  assert.equal(match.isOver, true);
});

test('a sprinting hit makes the victim drop a product', () => {
  const match = startedMatch({ racers: 2 });
  const [attacker, victim] = match.racers;
  victim.list.forEach((entry) => (entry.collected = true));
  // Side by side in the open area above the start line.
  Object.assign(victim, { x: 20, z: 25.5 });
  Object.assign(attacker, { x: 18.2, z: 25.5, heading: -Math.PI / 2, vx: 10 });
  advance(match, 8, [{ throttle: 1, sprint: true }]);
  assert.equal(collectedCount(victim), LIST_LENGTH - 1);
  assert.equal(match.floorItems.length, 1);
  assert.ok(victim.immuneTimer > 0);
});

/** Drives a full cart into the left wall of the corner shop, with a fixed amount of luck. */
function crashIntoWall({ luck, vx }) {
  const match = startedMatch({ racers: 1 });
  const [racer] = match.racers;
  racer.list.forEach((entry) => (entry.collected = true));
  match.random = () => luck;
  Object.assign(racer, { x: 4, z: 26, vx, vz: 0, heading: Math.PI / 2 });
  advance(match, 20, [{ throttle: 1 }]);
  return { match, racer };
}

test('a hard crash into a wall can spill products, a gentle one never does', () => {
  const lost = (options) => LIST_LENGTH - collectedCount(crashIntoWall(options).racer);
  assert.equal(lost({ luck: 0.1, vx: -9 }), 1);
  assert.equal(lost({ luck: 0.1, vx: -14 }), 2);
  assert.equal(lost({ luck: 0.9, vx: -14 }), 0);
  assert.equal(lost({ luck: 0.1, vx: -5 }), 0);
});

test('a spilled product is fetched on foot and put back in the cart', () => {
  const { match, racer } = crashIntoWall({ luck: 0.1, vx: -9 });
  const [item] = match.floorItems;
  advance(match, 60);
  Object.assign(racer, { x: item.x, z: item.z, vx: 0, vz: 0 });
  advance(match, 1);
  assert.equal(match.floorItems.length, 1, 'not while pushing the cart');
  advance(match, 1, [{ toggleCart: true }]);
  const cart = racer.parkedCart;
  Object.assign(cart, { x: 20, z: 26, vx: 0, vz: 0 });
  Object.assign(racer, { x: item.x, z: item.z });
  advance(match, 1);
  assert.equal(racer.carrying, item.productId);
  Object.assign(racer, { x: cart.x, z: cart.z + 1 });
  advance(match, 1);
  assert.equal(collectedCount(racer), LIST_LENGTH);
});

test('a rival who runs into a parked cart can spill it', () => {
  const match = startedMatch({ racers: 2 });
  const [owner, rival] = match.racers;
  owner.list.forEach((entry) => (entry.collected = true));
  advance(match, 1, [{ toggleCart: true }]);
  Object.assign(owner.parkedCart, { x: 20, z: 26, vx: 0, vz: 0 });
  Object.assign(owner, { x: 30, z: 26 });
  Object.assign(rival, { x: 18.4, z: 26, heading: -Math.PI / 2, vx: 7, vz: 0 });
  match.random = () => 0.1;
  advance(match, 5, [{}, { throttle: 1 }]);
  assert.equal(collectedCount(owner), LIST_LENGTH - 1);
  assert.equal(match.floorItems.length, 1);
});

test('soap stuns others but not the one who just dropped it', () => {
  const match = startedMatch({ racers: 2 });
  const [owner, victim] = match.racers;
  owner.powerup = 'soap';
  advance(match, 1, [{ usePowerup: true }]);
  assert.equal(match.puddles.length, 1);
  assert.equal(owner.stunTimer, 0);
  const { x, z } = match.puddles[0];
  Object.assign(victim, { x, z });
  advance(match, 1);
  assert.ok(victim.stunTimer > 0);
  assert.equal(match.puddles.length, 0);
});

test('an offer goes to the first one there and is worth less over time', () => {
  const match = startedMatch({ racers: 1, mode: 'offers' });
  const [racer] = match.racers;
  // Park away from every display while the price drops.
  Object.assign(racer, match.floor.centre(8, 10));
  advance(match, 130);
  const { productId, value } = match.rules.offer;
  assert.ok(value < 100);
  moveToProduct(match, racer, productId);
  advance(match, 1);
  assert.ok(racer.score > 0 && racer.score <= Math.ceil(value));
});

test('nobody ends up inside a shelf during a full race', () => {
  const match = createMatch({ store: STORE_BY_ID.carnival, seed: 9 });
  const inside = [];
  const originalStep = match.step.bind(match);
  match.step = (...args) => {
    originalStep(...args);
    for (const racer of match.racers) {
      const { column, row } = match.floor.toTile(racer.x, racer.z);
      if (match.floor.isSolid(column, row)) inside.push(racer.id);
    }
  };
  autoplay(match, 200);
  assert.deepEqual(inside, []);
});
