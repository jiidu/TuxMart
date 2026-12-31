import { PRODUCT_BY_ID, PRODUCTS } from '../data/products.js';
import { BARGAIN } from './constants.js';
import { pick, shuffled } from './random.js';

/**
 * One product at a time is announced, and whoever reaches it first wins its price as points. After
 * the last one everybody has to check out in time.
 *
 * Products are snatched straight from the cart, but whatever falls out has to be fetched on foot.
 */
export class BargainRules {
  constructor(match) {
    this.match = match;
    this.queue = shuffled(match.random, PRODUCTS).slice(0, BARGAIN.rounds);
    this.rounds = this.queue.length;
    this.round = 0;
    this.offer = null;
    this.pause = BARGAIN.firstPauseSeconds;
    this.closingTime = null;
  }

  get isCheckoutOpen() {
    return this.closingTime !== null;
  }

  wants(racer, productId) {
    return racer.finishTime === null && !racer.carrying && this.isOnOffer(productId);
  }

  /** Lost products belong to whoever picks them up, but only on foot. */
  wantsLoose(racer) {
    return racer.finishTime === null && Boolean(racer.parkedCart) && !racer.carrying;
  }

  isOnOffer(productId) {
    return this.offer?.productId === productId;
  }

  needsCheckout(racer) {
    return this.isCheckoutOpen && racer.finishTime === null;
  }

  /** Called when a racer gets hold of a product, before it is in the cart. */
  take(racer, productId) {
    if (this.offer?.productId !== productId) return;
    this.match.emit('offerTaken', { racer, productId, value: this.offer.value });
    this.endOffer();
  }

  collect(racer, productId) {
    racer.basket.push(productId);
    racer.score += valueOf(productId);
  }

  /** Takes a random product, and its points, back out of the cart. Returns null if it is empty. */
  spill(racer) {
    if (racer.finishTime !== null || racer.basket.length === 0) return null;
    const productId = pick(this.match.random, racer.basket);
    racer.basket.splice(racer.basket.indexOf(productId), 1);
    racer.score -= valueOf(productId);
    return productId;
  }

  step(dt) {
    this.match.racers.forEach((racer) => this.checkOut(racer, dt));
    if (this.isCheckoutOpen) return;
    if (this.offer) {
      this.offer.secondsLeft -= dt;
      if (this.offer.secondsLeft > 0) return;
      this.match.emit('offerExpired', { productId: this.offer.productId });
      this.endOffer();
      return;
    }
    this.pause -= dt;
    if (this.pause <= 0) this.startOffer();
  }

  startOffer() {
    const product = this.queue.shift();
    if (!product) {
      this.closingTime = this.match.time + BARGAIN.checkoutSeconds;
      this.match.emit('checkoutOpen', { seconds: BARGAIN.checkoutSeconds });
      return;
    }
    this.round += 1;
    const value = valueOf(product.id);
    this.offer = { productId: product.id, value, secondsLeft: BARGAIN.offerSeconds };
    this.match.emit('offer', { productId: product.id, value, round: this.round });
  }

  endOffer() {
    this.offer = null;
    this.pause = BARGAIN.pauseSeconds;
  }

  /** Leaving early secures the points, but takes a moment so that nobody does it by accident. */
  checkOut(racer, dt) {
    if (racer.finishTime !== null) return;
    const { floor, racers, time } = this.match;
    const isInLane = !racer.parkedCart && !racer.ride && floor.symbolAt(racer.x, racer.z) === 'X';
    const canLeave = this.isCheckoutOpen || racer.basket.length > 0;
    if (!isInLane || !canLeave) {
      racer.queueTime = 0;
      return;
    }
    if (racer.queueTime === 0 && !this.isCheckoutOpen) this.match.emit('queueing', { racer });
    racer.queueTime += dt;
    if (!this.isCheckoutOpen && racer.queueTime < BARGAIN.earlyCheckoutSeconds) return;
    racer.finishTime = time;
    const place = racers.filter((other) => other.finishTime !== null).length;
    this.match.emit('finish', { racer, place });
  }

  secondsLeft() {
    if (!this.isCheckoutOpen) return null;
    return Math.max(0, this.closingTime - this.match.time);
  }

  isOver() {
    return this.secondsLeft() === 0 || this.match.racers.every(hasCheckedOut);
  }

  /** Too late for the checkout: the points do not count. */
  isDisqualified(racer) {
    return this.secondsLeft() === 0 && !hasCheckedOut(racer);
  }

  compare(a, b) {
    return this.isDisqualified(a) - this.isDisqualified(b) || b.score - a.score;
  }

  goalTiles(racer) {
    const { floor } = this.match;
    if (this.needsCheckout(racer)) return [floor.finishTiles];
    if (this.offer) return [[floor.displayOf(this.offer.productId).front]];
    return floor.powerupTiles.map((tile) => [tile]);
  }

  walkingGoals() {
    const { floor, floorItems } = this.match;
    return floorItems
      .filter((item) => !(item.height > 0))
      .map(({ x, z }) => [{ ...floor.toTile(x, z), x, z }]);
  }
}

export function valueOf(productId) {
  return Math.round(PRODUCT_BY_ID[productId].price);
}

function hasCheckedOut(racer) {
  return racer.finishTime !== null;
}
