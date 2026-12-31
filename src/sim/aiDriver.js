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
    this.hesitateUntil = 0;
    this.lostUntil = 0;
  }

  think(dt) {
    const { match, racer } = this;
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
      return { targets: this.mistake(targets), toggleCart: false };
    }
    if (walk <= WALKING_TILES) return { targets: walkTo, toggleCart: false };
    const cart = racer.parkedCart;
    const isAtCart = Math.hypot(cart.x - racer.x, cart.z - racer.z) < CART_REACH;
    return { targets: [floor.toTile(cart.x, cart.z)], toggleCart: isAtCart && !racer.carrying };
  }

  /** Not everybody knows the store: now and then a new goal sends the driver the wrong way. */
  mistake(targets) {
    const { match, racer } = this;
    const goal = targets?.map(({ column, row }) => `${column},${row}`).join();
    if (goal !== this.lastGoal) {
      this.lastGoal = goal;
      const { hesitation, lostChance, lostSeconds } = racer.wits;
      this.hesitateUntil = match.time + hesitation * match.random();
      const isLost = match.random() < lostChance;
      this.lostUntil = isLost ? this.hesitateUntil + lostSeconds * (0.5 + match.random() / 2) : 0;
      this.wrongTargets = [pick(match.random, match.floor.displays).front];
    }
    if (match.time < this.hesitateUntil) return null;
    return match.time < this.lostUntil ? this.wrongTargets : targets;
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
