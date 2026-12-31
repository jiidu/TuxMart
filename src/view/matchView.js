import * as THREE from 'three';
import { POWERUPS } from '../data/powerups.js';
import { TILE_SIZE } from '../sim/constants.js';
import { clamp } from '../sim/floor.js';
import { Guide } from './guide.js';
import { Particles } from './particles.js';
import { createProduct } from './productModels.js';
import { createPuddle, createRobot, PowerupModel } from './propModels.js';
import { Shockwave } from './powerupEffects.js';
import { RacerModel } from './racerModel.js';
import { StoreScene } from './storeScene.js';

const CAMERAS = {
  modern: { distance: 6.4, height: 5.4, lookAhead: 2.6, lookHeight: 0.9 },
  // Low and close, so that the shelves tower around the player.
  retro: { distance: 5.2, height: 3.7, lookAhead: 3.2, lookHeight: 1.1 },
};
const CAMERA_FOLLOW_RATE = 5;
const FIELD_OF_VIEW = { normal: 58, fast: 68 };
const CONFETTI = [0xff5a3c, 0x19b5a5, 0xffc22e, 0x9a6bff, 0xffffff];

/** Draws a match: reads the simulation state every frame and reacts to its events. */
export class MatchView {
  constructor(renderer, match, graphics, storeModel) {
    this.graphics = graphics;
    this.match = match;
    this.time = 0;
    this.storeModel = storeModel;
    this.storeScene = new StoreScene(renderer, storeModel, graphics);
    this.particles = new Particles();
    this.racerModels = match.racers.map((racer) => new RacerModel(racer, match.floor));
    this.robotModels = match.robots.map(createRobot);
    this.powerupModels = match.powerups.map(() => new PowerupModel());
    this.looseModels = new Map();
    this.shockwaves = match.racers.map(() => new Shockwave());
    this.storeScene.add(
      this.particles.object,
      ...this.racerModels.map((model) => model.object),
      ...this.robotModels,
      ...this.powerupModels.map(({ object }) => object),
      ...this.shockwaves.map(({ object }) => object),
    );
    this.racerModels.forEach((model) => model.useBlobShadows(!graphics.shadows));
    this.players = this.createPlayers();
  }

  createPlayers() {
    const humans = this.match.racers.filter((racer) => racer.isHuman);
    return humans.map((racer, index) => {
      const layer = index + 1;
      const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW.normal, 1, 0.1, 160);
      camera.layers.enable(layer);
      const guide = new Guide(this.match, racer, layer);
      this.storeScene.add(guide.object);
      return { racer, camera, guide, heading: racer.heading, shake: 0, base: 0, distance: 5 };
    });
  }

  handleEvent(event) {
    const { racer } = event;
    const cart = racer?.parkedCart ?? racer;
    const at = racer ? { x: racer.x, z: racer.z } : null;
    const burst = (options) => this.burst(options);
    const reactions = {
      pickup: () => burst({ ...at, y: 1.6, colors: [0xffd52e, 0xffffff], count: 14 }),
      bump: () =>
        burst({ x: event.x, z: event.z, colors: [0xffffff], count: 8, speed: 3, life: 0.4 }),
      spill: () => burst({ x: event.x, z: event.z, colors: [0xff5a3c, 0xffc22e], count: 22 }),
      deposit: () =>
        burst({ x: cart.x, z: cart.z, y: 1.2, colors: [0x3ecf7a, 0xffffff], count: 16 }),
      slip: () => burst({ x: event.x, z: event.z, colors: [0x9be7f5, 0xffffff], count: 24 }),
      robotHit: () => burst({ ...at, colors: [0xf28c28, 0x5de8ff], count: 20 }),
      usePowerup: () => {
        const colors = [POWERUPS[event.powerupId].color, 0xffffff];
        burst({ ...at, colors, count: 26, speed: 5 });
        if (event.powerupId !== 'horn') return;
        const height = this.match.floor.heightAt(at.x, at.z);
        this.shockwaves[racer.id].start({ ...at, height });
      },
      rideStart: () => {
        this.storeModel.rideModels[event.route.index].launch();
        burst({ ...at, colors: [0xffffff, 0x8fdcff], count: 26, speed: 5 });
      },
      rideEnd: () => burst({ ...at, y: 0.2, colors: [0xffffff], count: 18, speed: 3 }),
      finish: () => burst({ ...at, y: 2, colors: CONFETTI, count: 90, speed: 7, life: 1.8 }),
    };
    reactions[event.type]?.();
    if (['spill', 'slip', 'robotHit'].includes(event.type)) this.shakeFor(racer);
  }

  /** Heights in the options are measured from the floor below the burst. */
  burst({ y = 0.8, ...options }) {
    const ground = this.match.floor.heightAt(options.x, options.z);
    this.particles.burst({ ...options, y: ground + y, ground });
  }

  shakeFor(racer) {
    const player = this.players.find((candidate) => candidate.racer === racer);
    if (player) player.shake = 0.35;
  }

  update(dt) {
    const { floor } = this.match;
    this.time += dt;
    this.storeModel.update(dt);
    this.storeModel.displayModels.forEach((model) => (model.rotation.y = this.time * 0.9));
    this.racerModels.forEach((model) => model.update(dt, this.time));
    this.match.racers.forEach((racer) => this.addSprintDust(racer));
    this.match.robots.forEach((robot, index) => {
      this.robotModels[index].position.set(robot.x, floor.heightAt(robot.x, robot.z), robot.z);
      this.robotModels[index].rotation.y = robot.heading;
    });
    this.match.powerups.forEach((powerup, index) => {
      const { object } = this.powerupModels[index];
      object.position.set(powerup.x, floor.heightAt(powerup.x, powerup.z), powerup.z);
      this.powerupModels[index].update(powerup, this.time + index);
    });
    this.shockwaves.forEach((wave) => wave.update(dt));
    this.updateLooseModels();
    this.particles.update(dt);
    this.players.forEach((player) => {
      player.guide.update(this.time);
      this.updateCamera(player, dt);
    });
  }

  addSprintDust(racer) {
    const isFast = racer.sprinting || racer.espressoTimer > 0;
    const chancePerFrame = 0.4;
    if (!isFast || Math.random() > chancePerFrame) return;
    const colors = racer.espressoTimer > 0 ? [0xff8a3c, 0xffd52e] : [0xffffff];
    this.burst({
      x: racer.x + Math.sin(racer.heading),
      y: 0.15,
      z: racer.z + Math.cos(racer.heading),
      colors,
      count: 1,
      speed: 1.2,
      life: 0.5,
    });
  }

  /** Puddles and dropped products come and go, so their models are created on demand. */
  updateLooseModels() {
    const { puddles, floorItems } = this.match;
    const present = new Set([...puddles, ...floorItems]);
    for (const [thing, model] of this.looseModels) {
      if (present.has(thing)) continue;
      this.storeScene.remove(model);
      this.looseModels.delete(thing);
    }
    for (const thing of present) {
      if (!this.looseModels.has(thing)) {
        const model = thing.productId ? createProduct(thing.productId, 0.75) : createPuddle();
        this.looseModels.set(thing, model);
        this.storeScene.add(model);
      }
      const hop = Math.abs(Math.sin(thing.age * 5)) * Math.max(0, 1 - thing.age);
      const model = this.looseModels.get(thing);
      const base = this.match.floor.heightAt(thing.x, thing.z);
      model.position.set(
        thing.x,
        base + (thing.productId ? 0.5 + hop + (thing.height ?? 0) : 0),
        thing.z,
      );
      if (thing.productId) model.rotation.y = this.time * 2;
    }
  }

  updateCamera(player, dt) {
    const { racer, camera } = player;
    const view = this.graphics.retro ? CAMERAS.retro : CAMERAS.modern;
    const turn = racer.heading - player.heading;
    player.heading += turn * (1 - Math.exp(-CAMERA_FOLLOW_RATE * dt));
    const backX = Math.sin(player.heading);
    const backZ = Math.cos(player.heading);
    const { width, depth } = this.match.floor;
    const margin = TILE_SIZE + 0.4;
    player.shake = Math.max(0, player.shake - dt);
    const jolt = () => (Math.random() - 0.5) * player.shake;
    const base = this.match.floor.elevationOf(racer);
    // Smoothing hides the small steps between ramp tiles and storeys.
    player.base += (base - player.base) * (1 - Math.exp(-CAMERA_FOLLOW_RATE * dt));
    const wanted = this.freeDistance(racer, backX, backZ, view.distance);
    player.distance += (wanted - player.distance) * (1 - Math.exp(-CAMERA_FOLLOW_RATE * dt));
    // Coming closer also means looking more from above, which keeps the racer in view.
    const rise = (view.distance - player.distance) * 0.5;
    // Staying inside the walls keeps them from hiding the player.
    camera.position.set(
      clamp(racer.x + backX * player.distance, margin, width - margin) + jolt(),
      player.base + view.height + rise + jolt(),
      clamp(racer.z + backZ * player.distance, margin, depth - margin) + jolt(),
    );
    camera.lookAt(
      racer.x - backX * view.lookAhead,
      player.base + view.lookHeight,
      racer.z - backZ * view.lookAhead,
    );
    const isFast = racer.sprinting || racer.espressoTimer > 0;
    const targetFov = isFast ? FIELD_OF_VIEW.fast : FIELD_OF_VIEW.normal;
    camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-6 * dt));
  }

  /** How far back the camera fits before an upper storey would hide the racer. */
  freeDistance(racer, backX, backZ, longest) {
    const { floor } = this.match;
    const base = floor.elevationOf(racer);
    const nearest = 1.6;
    const step = 0.4;
    // Ramps rise behind the racer too, but gently enough to see over.
    const allowedRise = (distance) => 0.8 + distance * 0.42;
    for (let distance = nearest; distance < longest; distance += step) {
      const height = floor.heightAt(racer.x + backX * distance, racer.z + backZ * distance);
      if (height - base > allowedRise(distance)) return Math.max(nearest, distance - step);
    }
    return longest;
  }

  render() {
    this.storeScene.render(
      this.players.map(({ camera, racer, heading }) => ({
        camera,
        place: { x: racer.x, z: racer.z, heading },
      })),
    );
  }

  dispose() {
    this.storeScene.dispose();
  }
}
