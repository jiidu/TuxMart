import { POWERUP_IDS } from '../data/powerups.js';
import { BargainRules } from './bargainRules.js';
import {
  BUMP,
  CART_RADIUS,
  CART_REACH,
  COUNTDOWN_SECONDS,
  CRASH,
  ESPRESSO,
  FLOOR_ITEM_LIFETIME_SECONDS,
  FLOOR_ITEM_REACH,
  MAGNET_REACH,
  MAGNET_SECONDS,
  HORN,
  PICKUP_REACH,
  POWERUP_RESPAWN_SECONDS,
  RIDES,
  ROBOT,
  SOAP,
  THROW,
} from './constants.js';
import { Floor } from './floor.js';
import {
  createRacer,
  forwardOf,
  moveBody,
  NO_INPUT,
  radiusOf,
  slowDown,
  speedOf,
  startRide,
  stepRacer,
  stepRide,
} from './racer.js';
import { createRandom, pick } from './random.js';

// Low enough that a cart left at full speed keeps rolling for a while.
const PARKED_CART_FRICTION = 0.7;
const SLOPE_ACCELERATION = 7;
const PARKED_CART_MASS = 0.5;
// The distance between a racer's centre and the cart they let go of or grab.
const CART_OFFSET = 1.2;

/** One complete match. Knows nothing about rendering: the view reads state and events. */
export class Match {
  /** @param entrants list of { characterId, isHuman, pace } in starting order */
  constructor({ store, entrants, seed }) {
    this.floor = new Floor(store);
    this.random = createRandom(seed);
    this.countdown = COUNTDOWN_SECONDS;
    this.time = 0;
    this.isOver = false;
    this.events = [];
    this.puddles = [];
    this.floorItems = [];
    this.racers = entrants.map((entrant, id) =>
      createRacer({ id, ...entrant, start: this.floor.starts[id] }),
    );
    this.powerups = this.floor.powerupTiles.map(({ x, z }, index) => ({
      x,
      z,
      respawn: 0,
      // Every kind is somewhere at the start.
      powerupId: POWERUP_IDS[index % POWERUP_IDS.length],
    }));
    this.robots = store.robots.map((route) => this.createRobot(route));
    this.rules = new BargainRules(this);
  }

  createRobot(route) {
    const stops = route.map(([column, row]) => this.floor.centre(column, row));
    return { ...stops[0], stops, target: 1, heading: 0 };
  }

  emit(type, details = {}) {
    this.events.push({ type, ...details });
  }

  takeEvents() {
    const events = this.events;
    this.events = [];
    return events;
  }

  standings() {
    return [...this.racers].sort((a, b) => this.rules.compare(a, b));
  }

  /** @param inputs one input object per racer, in racer order */
  step(inputs, dt) {
    if (this.isOver) return;
    if (this.countdown > 0) {
      this.stepCountdown(dt);
      return;
    }
    this.time += dt;
    this.racers.forEach((racer, index) => {
      const input = racer.finishTime === null ? inputs[index] : NO_INPUT;
      this.stepRacer(racer, input, dt);
    });
    this.collideRacers();
    this.stepParkedCarts(dt);
    this.stepRobots(dt);
    this.stepPuddles(dt);
    this.stepPowerups(dt);
    this.stepFloorItems(dt);
    this.racers.forEach((racer) => this.collectProducts(racer));
    this.rules.step(dt);
    if (this.rules.isOver()) {
      this.isOver = true;
      this.emit('over');
    }
  }

  stepCountdown(dt) {
    const before = Math.ceil(this.countdown);
    this.countdown = Math.max(0, this.countdown - dt);
    const after = Math.ceil(this.countdown);
    if (after === before) return;
    this.emit(after === 0 ? 'go' : 'countdown', { number: after });
  }

  /** Racers in the air are out of reach of everything on the floor. */
  racersOnFloor() {
    return this.racers.filter((racer) => !racer.ride);
  }

  stepRacer(racer, input, dt) {
    if (racer.ride) {
      if (stepRide(racer, dt)) this.emit('rideEnd', { racer });
      return;
    }
    const isStunned = racer.stunTimer > 0;
    if (input.usePowerup && !isStunned) {
      if (racer.carrying) this.throwCarried(racer);
      else if (racer.powerup) this.usePowerup(racer);
    }
    if (input.toggleCart && !isStunned) this.toggleCart(racer);
    const impact = stepRacer(racer, input, this.floor, dt);
    if (impact > BUMP.soundSpeed) this.emit('wallHit', { racer, impact });
    if (impact > CRASH.wallSpeed && !racer.parkedCart) this.crash(racer, racer, impact);
    this.boardRide(racer);
  }

  boardRide(racer) {
    const route = this.floor.rides.find(
      ({ start }) => distanceBetween(racer, start) < RIDES.triggerRadius,
    );
    if (!route) return;
    startRide(racer, route);
    this.emit('rideStart', { racer, route });
  }

  // --- Leaving the cart ---------------------------------------------------------------------

  toggleCart(racer) {
    const forward = forwardOf(racer.heading);
    if (!racer.parkedCart) {
      racer.parkedCart = {
        x: racer.x,
        z: racer.z,
        vx: racer.vx,
        vz: racer.vz,
        heading: racer.heading,
      };
      racer.x -= forward.x * CART_OFFSET;
      racer.z -= forward.z * CART_OFFSET;
      this.floor.resolveCollision(racer, radiusOf(racer));
      this.emit('cartLeft', { racer });
      return;
    }
    if (distanceBetween(racer, racer.parkedCart) > CART_REACH) return;
    const { x, z } = racer.parkedCart;
    Object.assign(racer, { x, z, parkedCart: null });
    this.emit('cartTaken', { racer });
  }

  stepParkedCarts(dt) {
    for (const owner of this.racers) {
      const cart = owner.parkedCart;
      if (!cart) continue;
      slowDown(cart, PARKED_CART_FRICTION, dt);
      cart.vz += this.floor.slopeAt(cart.x, cart.z) * SLOPE_ACCELERATION * dt;
      const impact = moveBody(cart, CART_RADIUS, this.floor, dt);
      if (impact > CRASH.wallSpeed) this.crash(owner, cart, impact);
      this.depositCarried(owner);
      for (const racer of this.racersOnFloor()) {
        if (racer !== owner) this.pushParkedCart(racer, owner);
      }
    }
  }

  depositCarried(owner) {
    if (!owner.carrying || owner.ride || distanceBetween(owner, owner.parkedCart) > CART_REACH)
      return;
    const productId = owner.carrying;
    owner.carrying = null;
    this.emit('deposit', { racer: owner, productId });
    this.rules.collect(owner, productId);
  }

  /** Throws the carried product forwards, aiming at the racer's own cart if it is ahead. */
  throwCarried(racer) {
    const forward = forwardOf(racer.heading);
    const cart = racer.parkedCart;
    const offset = { x: cart.x - racer.x, z: cart.z - racer.z };
    const distance = Math.hypot(offset.x, offset.z);
    const alignment = (offset.x * forward.x + offset.z * forward.z) / (distance || 1);
    const isAimed = alignment > Math.cos(THROW.aimAngle) && distance < THROW.maxDistance;
    const direction = isAimed ? { x: offset.x / distance, z: offset.z / distance } : forward;
    const error = 1 + (this.random() * 2 - 1) * THROW.error;
    const length = (isAimed ? distance : THROW.defaultDistance) * error;
    const speed = length / flightSeconds();
    const productId = racer.carrying;
    racer.carrying = null;
    this.floorItems.push({
      productId,
      x: racer.x,
      z: racer.z,
      vx: direction.x * speed,
      vz: direction.z * speed,
      age: 0,
      height: THROW.startHeight,
      climb: THROW.upSpeed,
      thrower: racer,
    });
    this.emit('throw', { racer, productId });
  }

  /** Moves a product through the air. Returns whether it landed in the thrower's cart. */
  stepThrownItem(item, dt) {
    item.climb -= THROW.gravity * dt;
    item.height = Math.max(0, item.height + item.climb * dt);
    const { thrower } = item;
    const cart = thrower.parkedCart ?? thrower;
    const isCaught =
      item.climb < 0 &&
      item.height < THROW.catchHeight &&
      distanceBetween(item, cart) < THROW.catchRadius;
    if (isCaught) {
      this.emit('deposit', { racer: thrower, productId: item.productId });
      this.rules.collect(thrower, item.productId);
    } else if (item.height === 0) {
      this.emit('miss', { racer: thrower, productId: item.productId });
    }
    return isCaught;
  }

  pushParkedCart(racer, owner) {
    const cart = { ...owner.parkedCart, mass: PARKED_CART_MASS };
    const closingSpeed = bounceApart(racer, radiusOf(racer), cart, CART_RADIUS);
    if (closingSpeed === null) return;
    const { x, z, vx, vz } = cart;
    Object.assign(owner.parkedCart, { x, z, vx, vz });
    if (closingSpeed < BUMP.spillSpeed) return;
    if (racer.sprinting) this.spill(owner, owner.parkedCart);
    else this.crash(owner, owner.parkedCart, closingSpeed);
  }

  // --- Collisions ---------------------------------------------------------------------------

  collideRacers() {
    const racers = this.racersOnFloor();
    for (let first = 0; first < racers.length; first += 1) {
      for (let second = first + 1; second < racers.length; second += 1) {
        this.collidePair(racers[first], racers[second]);
      }
    }
  }

  collidePair(a, b) {
    // Finished racers wait in the checkout lane and must not block it.
    if (a.finishTime !== null || b.finishTime !== null) return;
    const speedA = speedOf(a);
    const speedB = speedOf(b);
    const closingSpeed = bounceApart(a, radiusOf(a), b, radiusOf(b));
    if (closingSpeed === null) return;
    if (closingSpeed > BUMP.soundSpeed) {
      this.emit('bump', { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, impact: closingSpeed });
    }
    if (closingSpeed < BUMP.spillSpeed) return;
    const [attacker, victim] = speedA > speedB ? [a, b] : [b, a];
    const isCharging = attacker.sprinting || attacker.espressoTimer > 0;
    if (!isCharging) {
      // The slower one was run into, so it is their cart that tips.
      if (!victim.parkedCart) this.crash(victim, victim, closingSpeed);
      return;
    }
    if (victim.immuneTimer > 0) return;
    this.stun(victim, BUMP.stunSeconds);
    if (!victim.parkedCart) this.spill(victim, victim);
    else if (victim.carrying) this.throwCarried(victim);
  }

  stun(racer, seconds) {
    racer.stunTimer = seconds;
    racer.immuneTimer = seconds + BUMP.immuneSeconds;
  }

  /** A crash without a deliberate shove: products may fall out, but it takes some bad luck. */
  crash(racer, from, impact) {
    if (racer.spillTimer > 0 || this.random() > CRASH.spillChance) return;
    this.spill(racer, from, impact > CRASH.hardSpeed ? CRASH.hardSpillCount : 1);
  }

  /** Drops up to `count` products on the floor around the cart at `from`. */
  spill(racer, from, count = 1) {
    if (racer.spillTimer > 0) return;
    racer.spillTimer = CRASH.pauseSeconds;
    for (let dropped = 0; dropped < count; dropped += 1) this.dropProduct(racer, from);
  }

  dropProduct(racer, from) {
    const productId = this.rules.spill(racer);
    if (!productId) return;
    const angle = this.random() * Math.PI * 2;
    const throwSpeed = 5;
    const item = {
      productId,
      x: from.x,
      z: from.z,
      vx: Math.cos(angle) * throwSpeed,
      vz: Math.sin(angle) * throwSpeed,
      age: 0,
    };
    this.floorItems.push(item);
    this.emit('spill', { racer, productId, x: from.x, z: from.z });
  }

  stepRobots(dt) {
    for (const robot of this.robots) {
      const target = robot.stops[robot.target];
      const distance = distanceBetween(robot, target);
      const stride = ROBOT.speed * dt;
      if (distance <= stride) {
        robot.target = (robot.target + 1) % robot.stops.length;
        continue;
      }
      const directionX = (target.x - robot.x) / distance;
      const directionZ = (target.z - robot.z) / distance;
      robot.x += directionX * stride;
      robot.z += directionZ * stride;
      robot.heading = Math.atan2(-directionX, -directionZ);
      this.racersOnFloor().forEach((racer) => this.hitByRobot(racer, robot));
    }
  }

  hitByRobot(racer, robot) {
    const distance = distanceBetween(racer, robot);
    const minimum = ROBOT.radius + radiusOf(racer);
    if (distance >= minimum || distance === 0) return;
    const normalX = (racer.x - robot.x) / distance;
    const normalZ = (racer.z - robot.z) / distance;
    racer.x = robot.x + normalX * minimum;
    racer.z = robot.z + normalZ * minimum;
    this.floor.resolveCollision(racer, radiusOf(racer));
    if (racer.immuneTimer > 0) return;
    racer.vx = normalX * ROBOT.pushSpeed;
    racer.vz = normalZ * ROBOT.pushSpeed;
    this.stun(racer, BUMP.stunSeconds);
    this.emit('robotHit', { racer, x: racer.x, z: racer.z });
  }

  // --- Things on the floor ------------------------------------------------------------------

  stepPuddles(dt) {
    this.puddles = this.puddles.filter((puddle) => {
      puddle.age += dt;
      const victim = this.racersOnFloor().find(
        (racer) =>
          racer.finishTime === null &&
          racer.immuneTimer === 0 &&
          (racer.id !== puddle.ownerId || puddle.age > SOAP.ownerSafeSeconds) &&
          distanceBetween(racer, puddle) < SOAP.radius,
      );
      if (victim) {
        this.stun(victim, SOAP.stunSeconds);
        this.emit('slip', { racer: victim, x: puddle.x, z: puddle.z });
      }
      return !victim && puddle.age < SOAP.lifetimeSeconds;
    });
  }

  stepFloorItems(dt) {
    const itemRadius = 0.3;
    const itemFriction = 3;
    // The delay keeps the victim from catching the product in mid-air.
    const catchableAfter = 0.6;
    this.floorItems = this.floorItems.filter((item) => {
      const isFlying = item.height > 0;
      moveBody(item, itemRadius, this.floor, dt);
      if (isFlying) return !this.stepThrownItem(item, dt);
      item.age += dt;
      slowDown(item, itemFriction, dt);
      const finder =
        item.age > catchableAfter &&
        this.racersOnFloor().find(
          (racer) =>
            distanceBetween(racer, item) < FLOOR_ITEM_REACH && this.rules.wantsLoose(racer),
        );
      if (finder) this.giveProduct(finder, item.productId);
      return !finder && item.age < FLOOR_ITEM_LIFETIME_SECONDS;
    });
  }

  collectProducts(racer) {
    if (racer.stunTimer > 0 || racer.ride) return;
    const reach = racer.magnetTimer > 0 ? MAGNET_REACH : PICKUP_REACH;
    for (const display of this.floor.displays) {
      if (!this.rules.wants(racer, display.productId)) continue;
      if (distanceBetween(racer, display) < reach) this.giveProduct(racer, display.productId);
    }
  }

  giveProduct(racer, productId) {
    this.rules.take(racer, productId);
    this.emit('pickup', { racer, productId });
    if (racer.parkedCart) racer.carrying = productId;
    else this.rules.collect(racer, productId);
  }

  // --- Power-ups ----------------------------------------------------------------------------

  stepPowerups(dt) {
    for (const powerup of this.powerups) {
      powerup.respawn = Math.max(0, powerup.respawn - dt);
      if (powerup.respawn > 0) continue;
      const taker = this.racersOnFloor().find(
        (racer) => !racer.powerup && distanceBetween(racer, powerup) < FLOOR_ITEM_REACH,
      );
      if (!taker) continue;
      taker.powerup = powerup.powerupId;
      powerup.powerupId = pick(this.random, POWERUP_IDS);
      powerup.respawn = POWERUP_RESPAWN_SECONDS;
      this.emit('powerup', { racer: taker, powerupId: taker.powerup });
    }
  }

  usePowerup(racer) {
    const powerupId = racer.powerup;
    racer.powerup = null;
    this.emit('usePowerup', { racer, powerupId, x: racer.x, z: racer.z });
    const effects = {
      espresso: () => {
        racer.espressoTimer = ESPRESSO.seconds;
        racer.stamina = 1;
      },
      magnet: () => (racer.magnetTimer = MAGNET_SECONDS),
      soap: () => this.dropPuddle(racer),
      horn: () => this.blowHorn(racer),
    };
    effects[powerupId]();
  }

  dropPuddle(racer) {
    const behind = 1.6;
    const forward = forwardOf(racer.heading);
    const puddle = {
      x: racer.x - forward.x * behind,
      z: racer.z - forward.z * behind,
      vx: 0,
      vz: 0,
      ownerId: racer.id,
      age: 0,
    };
    this.floor.resolveCollision(puddle, SOAP.radius / 2);
    this.puddles.push(puddle);
  }

  blowHorn(racer) {
    for (const other of this.racersOnFloor()) {
      const distance = distanceBetween(racer, other);
      if (other === racer || distance > HORN.radius || other.immuneTimer > 0) continue;
      const share = HORN.push / Math.max(distance, 1);
      other.vx += (other.x - racer.x) * share;
      other.vz += (other.z - racer.z) * share;
      this.stun(other, HORN.stunSeconds);
    }
  }
}

/** The time a thrown product needs to fall to the height of the cart. */
function flightSeconds() {
  const { startHeight, catchHeight, upSpeed, gravity } = THROW;
  const drop = startHeight - catchHeight;
  return (upSpeed + Math.sqrt(upSpeed ** 2 + 2 * gravity * drop)) / gravity;
}

export function distanceBetween(a, b) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

/** Separates two overlapping bodies. Returns their closing speed, or null if they do not touch. */
function bounceApart(a, radiusA, b, radiusB) {
  const restitution = 0.5;
  const distance = distanceBetween(a, b);
  const overlap = radiusA + radiusB - distance;
  if (overlap <= 0 || distance === 0) return null;
  const normalX = (b.x - a.x) / distance;
  const normalZ = (b.z - a.z) / distance;
  const totalMass = a.mass + b.mass;
  const shareA = b.mass / totalMass;
  const shareB = a.mass / totalMass;
  a.x -= normalX * overlap * shareA;
  a.z -= normalZ * overlap * shareA;
  b.x += normalX * overlap * shareB;
  b.z += normalZ * overlap * shareB;
  const closingSpeed = (a.vx - b.vx) * normalX + (a.vz - b.vz) * normalZ;
  if (closingSpeed <= 0) return 0;
  const impulse = (1 + restitution) * closingSpeed;
  a.vx -= normalX * impulse * shareA;
  a.vz -= normalZ * impulse * shareA;
  b.vx += normalX * impulse * shareB;
  b.vz += normalZ * impulse * shareB;
  return closingSpeed;
}
