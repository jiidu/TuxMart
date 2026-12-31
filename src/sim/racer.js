import { CHARACTER_BY_ID } from '../data/characters.js';
import {
  CART_RADIUS,
  ESPRESSO,
  MAGNET_SECONDS,
  RIDES,
  SPRINT,
  WALKER_RADIUS,
} from './constants.js';
import { clamp } from './floor.js';
import { turnBetween } from './navigation.js';

export const NO_INPUT = Object.freeze({
  throttle: 0,
  steer: 0,
  sprint: false,
  usePowerup: false,
  toggleCart: false,
});

const TIMERS = ['espressoTimer', 'magnetTimer', 'stunTimer', 'immuneTimer', 'spillTimer'];
const COAST_DECELERATION = 6;
const OVERSPEED_DECELERATION = 14;
const REVERSE_SPEED_SHARE = 0.4;
const STUN_FRICTION = 2.5;
// How quickly sideways sliding dies out; low values make the cart drift.
const GRIP = 7;
// Walking without a cart is quicker, which is the reward for leaving it behind.
const ON_FOOT = { speed: 1.2, acceleration: 1.7, turning: 1.3 };

// How well a computer driver knows the store: the shortest and longest time, in seconds, that it
// strays around before it finds a new goal, and how often it then blunders into a ride.
export const SHARP_WITS = Object.freeze({ strays: [0, 0], blunderChance: 0 });

export function createRacer({ id, characterId, isHuman, pace = 1, wits = SHARP_WITS, start }) {
  const { speed, acceleration, handling, weight } = CHARACTER_BY_ID[characterId].stats;
  return {
    id,
    characterId,
    isHuman,
    wits,
    topSpeed: (5.9 + 0.3 * speed) * pace,
    acceleration: 10 + 1.8 * acceleration,
    turnRate: 2.4 + 0.16 * handling,
    mass: 0.8 + 0.14 * weight,
    x: start.x,
    z: start.z,
    vx: 0,
    vz: 0,
    // Heading 0 looks towards the top of the floor plan (negative z); positive turns left.
    heading: 0,
    stamina: 1,
    sprinting: false,
    espressoTimer: 0,
    magnetTimer: 0,
    stunTimer: 0,
    immuneTimer: 0,
    // Keeps one long crash from emptying the whole cart.
    spillTimer: 0,
    powerup: null,
    parkedCart: null,
    // While on a ride: { route, time, height }.
    ride: null,
    carrying: null,
    // The ids of the products in the cart.
    basket: [],
    score: 0,
    finishTime: null,
    // Time spent standing in a checkout lane.
    isInLane: false,
  };
}

export function forwardOf(heading) {
  return { x: -Math.sin(heading), z: -Math.cos(heading) };
}

export function radiusOf(racer) {
  return racer.parkedCart ? WALKER_RADIUS : CART_RADIUS;
}

export function speedOf(body) {
  return Math.hypot(body.vx, body.vz);
}

/** Advances one racer by one step. Returns the speed of a possible wall hit. */
export function stepRacer(racer, input, floor, dt) {
  tickTimers(racer, dt);
  if (racer.stunTimer > 0) {
    racer.sprinting = false;
    slowDown(racer, STUN_FRICTION, dt);
  } else {
    drive(racer, input, dt);
  }
  return moveBody(racer, radiusOf(racer), floor, dt);
}

export function startRide(racer, route) {
  racer.ride = { route, time: 0, height: route.start.height };
  racer.sprinting = false;
  // Turning the short way round keeps the camera from spinning.
  racer.heading += turnBetween(racer.heading, route.heading);
}

/** Carries a racer through the air. Returns whether they have just landed. */
export function stepRide(racer, dt) {
  tickTimers(racer, dt);
  const { ride } = racer;
  ride.time += dt;
  const share = Math.min(1, ride.time / ride.route.seconds);
  const { x, z, height } = ride.route.positionAt(share);
  Object.assign(racer, { x, z });
  ride.height = height;
  if (share < 1) return false;
  const forward = forwardOf(racer.heading);
  racer.vx = forward.x * RIDES.landingSpeed;
  racer.vz = forward.z * RIDES.landingSpeed;
  racer.ride = null;
  return true;
}

export function moveBody(body, radius, floor, dt) {
  const escalatorSpeed = floor.escalatorSpeedAt(body.x, body.z);
  body.x += body.vx * dt;
  body.z += (body.vz + escalatorSpeed) * dt;
  return floor.resolveCollision(body, radius);
}

export function slowDown(body, friction, dt) {
  const keep = Math.exp(-friction * dt);
  body.vx *= keep;
  body.vz *= keep;
}

function tickTimers(racer, dt) {
  for (const timer of TIMERS) {
    racer[timer] = Math.max(0, racer[timer] - dt);
  }
}

function drive(racer, input, dt) {
  const stance = racer.parkedCart ? ON_FOOT : { speed: 1, acceleration: 1, turning: 1 };

  updateSprint(racer, input, dt);
  racer.heading += input.steer * racer.turnRate * stance.turning * dt;

  const forward = forwardOf(racer.heading);
  let forwardSpeed = racer.vx * forward.x + racer.vz * forward.z;
  let sidewaysSpeed = racer.vx * -forward.z + racer.vz * forward.x;

  const topSpeed = racer.topSpeed * stance.speed * boostFactor(racer);
  const push = racer.acceleration * stance.acceleration * dt;
  if (forwardSpeed > topSpeed) {
    forwardSpeed = Math.max(topSpeed, forwardSpeed - OVERSPEED_DECELERATION * dt);
  } else if (input.throttle !== 0) {
    forwardSpeed = clamp(
      forwardSpeed + input.throttle * push,
      -topSpeed * REVERSE_SPEED_SHARE,
      topSpeed,
    );
  } else {
    const coast = COAST_DECELERATION * dt;
    forwardSpeed = Math.sign(forwardSpeed) * Math.max(0, Math.abs(forwardSpeed) - coast);
  }
  sidewaysSpeed *= Math.exp(-GRIP * dt);

  racer.vx = forward.x * forwardSpeed - forward.z * sidewaysSpeed;
  racer.vz = forward.z * forwardSpeed + forward.x * sidewaysSpeed;
}

function updateSprint(racer, input, dt) {
  const wantsSprint = input.sprint && input.throttle > 0;
  // An empty meter has to recover a little before the next sprint can begin.
  const minimumToStart = racer.sprinting ? 0 : 0.15;
  racer.sprinting = wantsSprint && racer.stamina > minimumToStart;
  const change = racer.sprinting ? -SPRINT.drainPerSecond : SPRINT.refillPerSecond;
  racer.stamina = clamp(racer.stamina + change * dt, 0, 1);
}

function boostFactor(racer) {
  if (racer.espressoTimer > 0) return ESPRESSO.speedFactor;
  return racer.sprinting ? SPRINT.speedFactor : 1;
}

/** The power-up that is working right now, with the share of its time that is left, or null. */
export function workingPowerup({ espressoTimer, magnetTimer }) {
  if (espressoTimer > 0) return { id: 'espresso', share: espressoTimer / ESPRESSO.seconds };
  if (magnetTimer > 0) return { id: 'magnet', share: magnetTimer / MAGNET_SECONDS };
  return null;
}
