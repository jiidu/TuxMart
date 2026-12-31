import assert from 'node:assert/strict';
import test from 'node:test';
import { POWERUP_IDS } from '../src/data/powerups.js';
import { MALL } from '../src/data/mall.js';
import { speedOf, workingPowerup } from '../src/sim/racer.js';
import { advance, autoplay, createMatch, startedMatch } from './helpers.js';

const PRODUCTS_IN_CART = ['milk', 'cake', 'pizza'];

function fillCart(match, racer) {
  PRODUCTS_IN_CART.forEach((productId) => match.rules.collect(racer, productId));
}

test('nobody moves during the countdown', () => {
  const match = createMatch();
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

/** Throws from five metres behind the cart, with a fixed amount of luck. */
function throwWithLuck(luck) {
  const match = startedMatch({ racers: 1 });
  const [racer] = match.racers;
  const productId = 'cake';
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
  assert.deepEqual(racer.basket, ['cake']);
  assert.equal(match.floorItems.length, 0);
});

test('a bad throw leaves the product on the floor', () => {
  // The highest roll throws too far; short throws can still drop in over the near edge.
  const { match, racer } = throwWithLuck(0.999);
  assert.deepEqual(racer.basket, []);
  assert.equal(match.floorItems.length, 1);
});

test('a cart left on an escalator rolls away downhill', () => {
  const match = startedMatch({ store: MALL, racers: 1 });
  const [racer] = match.racers;
  Object.assign(racer, match.floor.centre(30, 26));
  advance(match, 1, [{ toggleCart: true }]);
  const before = racer.parkedCart.z;
  advance(match, 120);
  assert.ok(racer.parkedCart.z > before + 5);
});

test('a sprinting hit makes the victim drop a product', () => {
  const match = startedMatch({ racers: 2 });
  const [attacker, victim] = match.racers;
  fillCart(match, victim);
  // Side by side in the open area above the start line.
  Object.assign(victim, { x: 20, z: 25.5 });
  Object.assign(attacker, { x: 18.2, z: 25.5, heading: -Math.PI / 2, vx: 10 });
  advance(match, 8, [{ throttle: 1, sprint: true }]);
  assert.equal(victim.basket.length, PRODUCTS_IN_CART.length - 1);
  assert.equal(match.floorItems.length, 1);
  assert.ok(victim.immuneTimer > 0);
});

/** Drives a full cart into the left wall of the test store, with a fixed amount of luck. */
function crashIntoWall({ luck, vx }) {
  const match = startedMatch({ racers: 1 });
  const [racer] = match.racers;
  fillCart(match, racer);
  match.random = () => luck;
  Object.assign(racer, { x: 4, z: 26, vx, vz: 0, heading: Math.PI / 2 });
  advance(match, 20, [{ throttle: 1 }]);
  return { match, racer };
}

test('a hard crash into a wall can spill products, a gentle one never does', () => {
  const lost = (options) => PRODUCTS_IN_CART.length - crashIntoWall(options).racer.basket.length;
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
  assert.equal(racer.basket.length, PRODUCTS_IN_CART.length);
});

test('a rival who runs into a parked cart can spill it', () => {
  const match = startedMatch({ racers: 2 });
  const [owner, rival] = match.racers;
  fillCart(match, owner);
  advance(match, 1, [{ toggleCart: true }]);
  Object.assign(owner.parkedCart, { x: 20, z: 26, vx: 0, vz: 0 });
  Object.assign(owner, { x: 30, z: 26 });
  Object.assign(rival, { x: 18.4, z: 26, heading: -Math.PI / 2, vx: 7, vz: 0 });
  match.random = () => 0.1;
  advance(match, 5, [{}, { throttle: 1 }]);
  assert.equal(owner.basket.length, PRODUCTS_IN_CART.length - 1);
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

test('leaving the cart with a shelf behind does not trap the racer in it', () => {
  const match = startedMatch({ racers: 1 });
  const [racer] = match.racers;
  // Right below a shelf, facing away from it.
  Object.assign(racer, { ...match.floor.centre(4, 5), heading: Math.PI, vx: 0, vz: 0 });
  assert.ok(match.floor.isSolid(4, 4));
  advance(match, 1, [{ toggleCart: true }]);
  const { column, row } = match.floor.toTile(racer.x, racer.z);
  assert.equal(match.floor.isSolid(column, row), false);
});

test('nobody ends up inside a shelf during a full race', () => {
  const match = createMatch({ store: MALL, seed: 9 });
  const inside = [];
  const originalStep = match.step.bind(match);
  match.step = (...args) => {
    originalStep(...args);
    for (const racer of match.racersOnFloor()) {
      const { column, row } = match.floor.toTile(racer.x, racer.z);
      if (match.floor.isSolid(column, row)) inside.push(racer.id);
    }
  };
  autoplay(match, 120);
  assert.deepEqual(inside, []);
});

test('everybody can see which power-up lies where, and gets exactly that one', () => {
  const match = startedMatch({ store: MALL, racers: 1 });
  const [racer] = match.racers;
  const offered = new Set(match.powerups.map(({ powerupId }) => powerupId));
  assert.deepEqual([...offered].sort(), [...POWERUP_IDS].sort());
  const [powerup] = match.powerups;
  const { powerupId } = powerup;
  Object.assign(racer, { x: powerup.x, z: powerup.z });
  advance(match, 1);
  assert.equal(racer.powerup, powerupId);
  assert.ok(powerup.respawn > 0);
});

test('a working power-up tells how much of its time is left', () => {
  const match = startedMatch({ racers: 1 });
  const [racer] = match.racers;
  assert.equal(workingPowerup(racer), null);
  racer.powerup = 'magnet';
  advance(match, 1, [{ usePowerup: true }]);
  assert.equal(racer.powerup, null);
  const before = workingPowerup(racer);
  advance(match, 30);
  const after = workingPowerup(racer);
  assert.equal(before.id, 'magnet');
  assert.ok(after.share < before.share && after.share > 0);
});
