import { CART_REACH, THROW } from '../sim/constants.js';
import { distanceBetween } from '../sim/match.js';
import { speedOf } from '../sim/racer.js';

// How long a racer has to do something before the tip about it is no longer needed.
const LEARNED_SECONDS = { drive: 1.5, sprint: 0.8 };
const MOVING_SPEED = 2;
const NEARBY_METRES = 9;
const SPRINT_STAMINA = 0.6;

/** Which key each tip is about; tips without one only say where to go. */
export const TIP_ACTIONS = {
  drive: 'drive',
  sprint: 'sprint',
  usePowerup: 'use',
  throw: 'use',
  leaveCart: 'cart',
  takeCart: 'cart',
};

/** Picks the most useful piece of advice for one player at this moment. */
export class TipPicker {
  constructor(match, racer) {
    this.match = match;
    this.racer = racer;
    this.practice = { drive: 0, sprint: 0 };
  }

  /** Returns the id of a tip, or null when the player needs no help. */
  update(dt) {
    const { racer } = this;
    if (speedOf(racer) > MOVING_SPEED) this.practice.drive += dt;
    if (racer.sprinting) this.practice.sprint += dt;
    if (racer.finishTime !== null || racer.ride) return null;
    if (this.practice.drive < LEARNED_SECONDS.drive) return 'drive';
    return racer.parkedCart ? this.tipOnFoot() : this.tipWithCart();
  }

  tipOnFoot() {
    const { racer } = this;
    const distance = distanceBetween(racer, racer.parkedCart);
    if (racer.carrying) return distance < THROW.maxDistance ? 'throw' : 'returnToCart';
    if (this.isSomethingToFetch()) return 'fetch';
    return distance < CART_REACH ? 'takeCart' : 'returnToCart';
  }

  tipWithCart() {
    const { racer, match } = this;
    if (this.isSomethingToFetch()) return 'leaveCart';
    if (racer.powerup) return 'usePowerup';
    if (match.rules.needsCheckout(racer)) return 'checkout';
    const canSprint = racer.stamina > SPRINT_STAMINA;
    if (canSprint && this.practice.sprint < LEARNED_SECONDS.sprint) return 'sprint';
    // One product is enough to have learned how the signs work.
    return match.rules.offer && racer.basket.length === 0 ? 'findOffer' : null;
  }

  isSomethingToFetch() {
    const { racer, match } = this;
    return match.rules
      .walkingGoals()
      .flat()
      .some((place) => distanceBetween(racer, place) < NEARBY_METRES);
  }
}
