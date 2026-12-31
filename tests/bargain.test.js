import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTERS } from '../src/data/characters.js';
import { PRODUCTS } from '../src/data/products.js';
import { TEXTS } from '../src/data/texts.js';
import { valueOf } from '../src/sim/bargainRules.js';
import { BARGAIN, STEP_SECONDS } from '../src/sim/constants.js';
import { TipPicker } from '../src/ui/tips.js';
import { advance, startedMatch } from './helpers.js';

const steps = (seconds) => Math.ceil(seconds / STEP_SECONDS) + 1;

function untilOffer(match) {
  while (!match.rules.offer) advance(match, 1);
  return match.rules.offer;
}

function moveToProduct(match, racer, productId) {
  const { front } = match.floor.displayOf(productId);
  Object.assign(racer, match.floor.centre(front.column, front.row), { vx: 0, vz: 0 });
}

function moveToCheckout(match, racer) {
  const [{ x, z }] = match.floor.finishTiles;
  Object.assign(racer, { x, z, vx: 0, vz: 0 });
}

function untilCheckoutOpens(match, winner) {
  while (!match.rules.isCheckoutOpen) {
    if (match.rules.offer) moveToProduct(match, winner, match.rules.offer.productId);
    advance(match, 1);
  }
}

test('everything in the game has a name', () => {
  CHARACTERS.forEach(({ id }) => assert.ok(TEXTS.characters[id].name, id));
  for (const { id } of PRODUCTS) {
    const { name, brand, slogan } = TEXTS.products[id];
    assert.ok(name && brand && slogan, id);
  }
  const brands = PRODUCTS.map(({ id }) => TEXTS.products[id].brand);
  assert.equal(new Set(brands).size, PRODUCTS.length);
});

test('all characters have equally strong stats', () => {
  for (const { id, stats } of CHARACTERS) {
    const total = Object.values(stats).reduce((sum, stat) => sum + stat, 0);
    assert.equal(total, 12, id);
  }
});

test('the first one to reach an offer wins its value, and the next one follows a pause', () => {
  const match = startedMatch({ racers: 2 });
  const [racer, rival] = match.racers;
  const { productId } = untilOffer(match);
  match.takeEvents();
  moveToProduct(match, racer, productId);
  advance(match, 1);
  assert.equal(racer.score, valueOf(productId));
  assert.deepEqual(racer.basket, [productId]);
  assert.equal(rival.score, 0);
  const taken = match.takeEvents().find(({ type }) => type === 'offerTaken');
  assert.deepEqual([taken.racer, taken.value], [racer, valueOf(productId)]);
  assert.equal(match.rules.offer, null);
  advance(match, steps(BARGAIN.pauseSeconds));
  assert.notEqual(match.rules.offer.productId, productId);
});

test('an offer that nobody takes ends by itself', () => {
  const match = startedMatch({ racers: 1 });
  const { productId } = untilOffer(match);
  advance(match, steps(BARGAIN.offerSeconds));
  assert.ok(match.takeEvents().some(({ type }) => type === 'offerExpired'));
  assert.notEqual(match.rules.offer?.productId, productId);
});

test('points leave with a spilled product, and a rival on foot can take them', () => {
  const match = startedMatch({ racers: 2 });
  const [racer, rival] = match.racers;
  match.rules.collect(racer, 'cake');
  match.spill(racer, racer);
  assert.equal(racer.score, 0);
  const [item] = match.floorItems;
  advance(match, 60);
  Object.assign(rival, { x: item.x, z: item.z });
  advance(match, 1);
  assert.equal(match.floorItems.length, 1, 'not while pushing a cart');
  advance(match, 1, [{}, { toggleCart: true }]);
  Object.assign(rival, { x: item.x, z: item.z });
  advance(match, 2);
  assert.equal(match.floorItems.length, 0);
  assert.ok(rival.carrying === 'cake' || rival.score === valueOf('cake'));
});

test('after the last offer the late ones are disqualified', () => {
  const match = startedMatch({ racers: 2 });
  const [punctual, late] = match.racers;
  untilCheckoutOpens(match, late);
  assert.equal(match.rules.round, BARGAIN.rounds);
  assert.ok(late.score > 0);
  moveToCheckout(match, punctual);
  advance(match, 1);
  assert.notEqual(punctual.finishTime, null);
  Object.assign(late, match.floor.centre(1, 2));
  advance(match, steps(BARGAIN.checkoutSeconds));
  assert.ok(match.isOver);
  assert.ok(match.rules.isDisqualified(late));
  assert.equal(match.standings()[0], punctual);
});

test('checking out early takes a product and a moment, and secures the points', () => {
  const match = startedMatch({ racers: 2 });
  const [racer] = match.racers;
  moveToCheckout(match, racer);
  advance(match, steps(BARGAIN.earlyCheckoutSeconds));
  assert.equal(racer.finishTime, null, 'an empty cart cannot check out early');
  match.rules.collect(racer, 'cake');
  advance(match, 5);
  assert.equal(racer.finishTime, null);
  advance(match, steps(BARGAIN.earlyCheckoutSeconds));
  assert.notEqual(racer.finishTime, null);
  match.spill(racer, racer);
  assert.equal(racer.score, valueOf('cake'));
  assert.equal(match.isOver, false);
});

test('tips teach the keys one at a time and follow the situation', () => {
  const match = startedMatch({ racers: 1 });
  const [racer] = match.racers;
  const tips = new TipPicker(match, racer);
  assert.equal(tips.update(0.1), 'drive');
  racer.vx = 5;
  tips.update(2);
  assert.equal(tips.update(0.1), 'sprint');
  racer.sprinting = true;
  tips.update(1);
  assert.equal(tips.update(0.1), null);
  racer.powerup = 'soap';
  assert.equal(tips.update(0.1), 'usePowerup');
  match.floorItems.push({ productId: 'cake', x: racer.x + 3, z: racer.z });
  assert.equal(tips.update(0.1), 'leaveCart');
  racer.parkedCart = { x: racer.x, z: racer.z };
  assert.equal(tips.update(0.1), 'fetch');
  racer.carrying = 'cake';
  assert.equal(tips.update(0.1), 'throw');
});
