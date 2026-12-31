import { PRODUCTS } from '../data/products.js';
import { CLOSING_SECONDS, LIST_LENGTH, OFFER, OFFERS_ROUND_SECONDS } from './constants.js';
import { createRandom, pick, shuffled } from './random.js';

/**
 * Rules decide what racers look for and when the match ends. Both rule sets share an interface:
 * wants(racer, productId), collect(racer, productId), goalTiles(racer), step(dt), isOver(),
 * compare(a, b), needs(racer, productId).
 */
export class ListRules {
  canLeaveCart = true;

  constructor(match, isTrial) {
    this.match = match;
    // A time trial always uses the same list, so that times can be compared.
    const random = isTrial ? createRandom(match.floor.store.seed) : match.random;
    const products = shuffled(random, PRODUCTS).slice(0, LIST_LENGTH);
    for (const racer of match.racers) {
      racer.list = products.map((product) => ({ productId: product.id, collected: false }));
    }
  }

  /** Products are fetched on foot: nobody can pick anything up while pushing a cart. */
  wants(racer, productId) {
    return Boolean(racer.parkedCart) && !racer.carrying && this.needs(racer, productId);
  }

  needs(racer, productId) {
    if (racer.finishTime !== null || racer.carrying === productId) return false;
    return racer.list.some((entry) => entry.productId === productId && !entry.collected);
  }

  collect(racer, productId) {
    racer.list.find((entry) => entry.productId === productId).collected = true;
    if (this.isListDone(racer)) this.match.emit('listDone', { racer });
  }

  isListDone(racer) {
    return racer.list.every((entry) => entry.collected);
  }

  /** Takes a random collected product back out of the cart, or returns null. */
  spill(racer) {
    if (racer.finishTime !== null) return null;
    const collected = racer.list.filter((entry) => entry.collected);
    if (collected.length === 0) return null;
    const entry = pick(this.match.random, collected);
    entry.collected = false;
    return entry.productId;
  }

  step() {
    const { floor, racers, time } = this.match;
    for (const racer of racers) {
      if (racer.finishTime !== null || racer.parkedCart || racer.ride) continue;
      if (!this.isListDone(racer)) continue;
      if (floor.symbolAt(racer.x, racer.z) !== 'X') continue;
      racer.finishTime = time;
      const place = racers.filter((other) => other.finishTime !== null).length;
      this.match.emit('finish', { racer, place });
    }
  }

  secondsLeft() {
    const finishTimes = this.match.racers
      .map((racer) => racer.finishTime)
      .filter((time) => time !== null);
    if (finishTimes.length === 0) return null;
    return Math.max(0, Math.min(...finishTimes) + CLOSING_SECONDS - this.match.time);
  }

  isOver() {
    const { racers } = this.match;
    const humans = racers.filter((racer) => racer.isHuman);
    const waitingFor = humans.length > 0 ? humans : racers;
    return waitingFor.every((racer) => racer.finishTime !== null) || this.secondsLeft() === 0;
  }

  compare(a, b) {
    if (a.finishTime !== null || b.finishTime !== null) {
      return (a.finishTime ?? Infinity) - (b.finishTime ?? Infinity);
    }
    return collectedCount(b) - collectedCount(a);
  }

  goalTiles(racer) {
    if (this.isListDone(racer)) return [this.match.floor.finishTiles];
    return racer.list
      .filter((entry) => !entry.collected && entry.productId !== racer.carrying)
      .map(({ productId }) => [
        this.match.floor.displayOf(productId).front,
        ...this.looseTiles(productId),
      ]);
  }

  /** Where a product lies on the floor, for example after falling out of a cart. */
  looseTiles(productId) {
    const { floor, floorItems } = this.match;
    return floorItems
      .filter((item) => item.productId === productId && !(item.height > 0))
      .map(({ x, z }) => ({ ...floor.toTile(x, z), x, z }));
  }
}

export class OfferRules {
  // Offers are snatched at full speed, straight from the cart.
  canLeaveCart = false;

  constructor(match) {
    this.match = match;
    this.offer = null;
    this.pause = 0;
  }

  wants(racer, productId) {
    return this.needs(racer, productId);
  }

  needs(_racer, productId) {
    return this.offer?.productId === productId;
  }

  collect(racer, productId) {
    const value = Math.round(this.offer.value);
    racer.score += value;
    this.lastProductId = productId;
    this.offer = null;
    this.pause = OFFER.pauseSeconds;
    this.match.emit('offerTaken', { racer, productId, value });
  }

  spill() {
    return null;
  }

  step(dt) {
    if (this.offer) {
      const value = this.offer.value - OFFER.valueLossPerSecond * dt;
      this.offer.value = Math.max(OFFER.minValue, value);
      return;
    }
    this.pause -= dt;
    if (this.pause > 0) return;
    const choices = PRODUCTS.filter((product) => product.id !== this.lastProductId);
    const productId = pick(this.match.random, choices).id;
    this.offer = { productId, value: OFFER.startValue };
    this.match.emit('offer', { productId });
  }

  secondsLeft() {
    return Math.max(0, OFFERS_ROUND_SECONDS - this.match.time);
  }

  isOver() {
    return this.secondsLeft() === 0;
  }

  compare(a, b) {
    return b.score - a.score;
  }

  goalTiles() {
    const { floor } = this.match;
    if (this.offer) return [[floor.displayOf(this.offer.productId).front]];
    return floor.powerupTiles.map((tile) => [tile]);
  }
}

export function collectedCount(racer) {
  return racer.list.filter((entry) => entry.collected).length;
}
