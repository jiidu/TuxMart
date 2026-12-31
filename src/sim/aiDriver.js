import { CART_REACH } from './constants.js';
import { clamp } from './floor.js';
import { headingTowards, nearestTargets, nextWaypoint, turnBetween } from './navigation.js';
import { NO_INPUT, speedOf } from './racer.js';
import { pick } from './random.js';

// Close enough to a product to leave the cart, and to fetch another one on the same walk.
const PARKING_TILES = 2;
const WALKING_TILES = 4;
// Something on the floor this close is worth a stop on the way.
const DETOUR_TILES = 7;
// Even the lost ones notice the calls to the checkout, and find it in this share of the time.
const CHECKOUT_STRAY_SHARE = 0.25;
const DETOUR_SECONDS = 11;
const THROWING_DISTANCE = 5;
const SHARP_TURN = 0.9;
const STRAIGHT_AHEAD = 0.2;
const STEER_GAIN = 3.5;
const STUCK_SPEED = 0.8;
const STUCK_SECONDS = 0.7;
const BACK_OFF_SECONDS = 0.6;

/** Drives one racer towards its nearest goal, using the same inputs as a human player. */
export class AiDriver {
  constructor(match, racer) {
    this.match = match;
    this.racer = racer;
    this.stuckTime = 0;
    this.backOffTime = 0;
    this.powerupDelay = 1;
    this.lastGoal = null;
    this.strayUntil = 0;
    this.detourUntil = 0;
  }

  think(dt) {
    const { match, racer } = this;
    // Wherever a ride ends, it is time for a new idea.
    if (racer.ride) this.detourUntil = 0;
    if (match.countdown > 0 || racer.finishTime !== null || racer.ride) return NO_INPUT;
    const plan = this.choosePlan();
    if (!plan.targets) return NO_INPUT;
    const { targets } = plan;

    this.updateStuckState(dt);
    const waypoint = nextWaypoint(match.floor, racer, targets);
    const turn = turnBetween(racer.heading, headingTowards(racer, waypoint));
    const steer = clamp(turn * STEER_GAIN, -1, 1);
    if (this.backOffTime > 0) {
      return { ...NO_INPUT, throttle: -1, steer };
    }
    return {
      throttle: Math.abs(turn) > SHARP_TURN ? 0.25 : 1,
      steer,
      sprint: Math.abs(turn) < STRAIGHT_AHEAD && this.wantsSprint(waypoint),
      usePowerup: racer.carrying ? this.wantsThrow(dt) : this.wantsPowerup(dt),
      toggleCart: plan.toggleCart,
    };
  }

  /** Decides where to go next, and whether to let go of the cart or grab it again. */
  choosePlan() {
    const { match, racer } = this;
    const { floor, rules } = match;
    const walkTo = racer.carrying ? null : nearestTargets(floor, racer, rules.walkingGoals());
    const walk = walkTo ? floor.walkingDistance(racer.x, racer.z, walkTo) : Infinity;
    if (!racer.parkedCart) {
      if (walk <= DETOUR_TILES) return { targets: walkTo, toggleCart: walk <= PARKING_TILES };
      const targets = nearestTargets(floor, racer, rules.goalTiles(racer));
      return { targets: this.strayFrom(targets), toggleCart: false };
    }
    if (walk <= WALKING_TILES) return { targets: walkTo, toggleCart: false };
    const cart = racer.parkedCart;
    const isAtCart = Math.hypot(cart.x - racer.x, cart.z - racer.z) < CART_REACH;
    return { targets: [floor.toTile(cart.x, cart.z)], toggleCart: isAtCart && !racer.carrying };
  }

  /** Not everybody knows the store: some look in all the wrong places first. */
  strayFrom(targets) {
    const { match, racer } = this;
    const { time, random } = match;
    const goal = targets?.map(({ column, row }) => `${column},${row}`).join();
    if (goal !== this.lastGoal) {
      this.lastGoal = goal;
      const [shortest, longest] = racer.wits.strays;
      const share = match.rules.needsCheckout(racer) ? CHECKOUT_STRAY_SHARE : 1;
      this.strayUntil = time + (shortest + (longest - shortest) * random()) * share;
      this.detourUntil = 0;
    }
    if (time >= this.strayUntil) return targets;
    if (time >= this.detourUntil) {
      this.detourUntil = time + DETOUR_SECONDS;
      this.wrongTargets = [this.pickWrongTarget()];
    }
    return this.wrongTargets;
  }

  /** Another department, or a ride to who knows where. */
  pickWrongTarget() {
    const { floor, random, rules } = this.match;
    const { blunderChance } = this.racer.wits;
    if (floor.rides.length > 0 && random() < blunderChance) return pick(random, floor.rides).start;
    const others = floor.displays.filter(({ productId }) => !rules.isOnOffer(productId));
    return pick(random, others).front;
  }

  wantsThrow(dt) {
    const { racer } = this;
    const cart = racer.parkedCart;
    const distance = Math.hypot(cart.x - racer.x, cart.z - racer.z);
    const turn = turnBetween(racer.heading, headingTowards(racer, cart));
    const canHit = distance < THROWING_DISTANCE && Math.abs(turn) < STRAIGHT_AHEAD;
    const throwsPerSecond = 2;
    return canHit && this.match.random() < throwsPerSecond * dt;
  }

  updateStuckState(dt) {
    this.backOffTime = Math.max(0, this.backOffTime - dt);
    const isStuck = speedOf(this.racer) < STUCK_SPEED && this.racer.stunTimer === 0;
    this.stuckTime = isStuck ? this.stuckTime + dt : 0;
    if (this.stuckTime < STUCK_SECONDS) return;
    this.stuckTime = 0;
    this.backOffTime = BACK_OFF_SECONDS;
  }

  wantsSprint(waypoint) {
    const longStretch = 6;
    const distance = Math.hypot(waypoint.x - this.racer.x, waypoint.z - this.racer.z);
    return distance > longStretch && (this.racer.sprinting || this.racer.stamina > 0.7);
  }

  wantsPowerup(dt) {
    if (!this.racer.powerup) return false;
    this.powerupDelay -= dt;
    if (this.powerupDelay > 0) return false;
    this.powerupDelay = 1 + this.match.random() * 4;
    return true;
  }
}
