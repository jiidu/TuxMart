import { CART_REACH } from './constants.js';
import { clamp } from './floor.js';
import { headingTowards, nearestTargets, nextWaypoint, turnBetween } from './navigation.js';
import { NO_INPUT, speedOf } from './racer.js';

// Close enough to a product to leave the cart, and to fetch another one on the same walk.
const PARKING_TILES = 2;
const WALKING_TILES = 4;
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
    const targets = nearestTargets(floor, racer, rules.goalTiles(racer));
    if (!rules.canLeaveCart) return { targets, toggleCart: false };

    const isFetching = !rules.isListDone(racer) && !racer.carrying;
    const distance = targets ? floor.walkingDistance(racer.x, racer.z, targets) : Infinity;
    if (!racer.parkedCart) {
      return { targets, toggleCart: isFetching && distance <= PARKING_TILES };
    }
    if (isFetching && distance <= WALKING_TILES) return { targets, toggleCart: false };
    const cart = racer.parkedCart;
    const isAtCart = Math.hypot(cart.x - racer.x, cart.z - racer.z) < CART_REACH;
    return { targets: [floor.toTile(cart.x, cart.z)], toggleCart: isAtCart && !racer.carrying };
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
