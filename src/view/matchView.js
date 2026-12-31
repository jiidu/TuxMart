import * as THREE from 'three';
import { TILE_SIZE } from '../sim/constants.js';
import { clamp } from '../sim/floor.js';
import { Guide } from './guide.js';
import { Particles } from './particles.js';
import { setFlatShading } from './primitives.js';
import { createProduct } from './productModels.js';
import { createPowerupBox, createPuddle, createRobot } from './propModels.js';
import { RACER_COLORS, RacerModel } from './racerModel.js';
import { RetroPass } from './retroPass.js';
import { StoreModel } from './storeModel.js';

const CAMERAS = {
  modern: { distance: 6.4, height: 5.4, lookAhead: 2.6, lookHeight: 0.9 },
  // Low and close, so that the shelves tower around the player.
  retro: { distance: 5.2, height: 3.7, lookAhead: 3.2, lookHeight: 1.1 },
};
const CAMERA_FOLLOW_RATE = 5;
// Indoor air for the retro look: the far end of the store fades into the dark.
const RETRO_FOG = { near: 24, far: 85, brightness: 0.22 };
const FIELD_OF_VIEW = { normal: 58, fast: 68 };
const FLOOR_BOUNCE_COLOR = 0xb8b0a8;
// Only the surroundings of the player who is being drawn cast shadows.
const SHADOWS = { pixels: 2048, reach: 34, ahead: 14 };
const SUN_OFFSET = new THREE.Vector3(-20, 40, 28);
const CONFETTI = [0xff5a3c, 0x19b5a5, 0xffc22e, 0x9a6bff, 0xffffff];

/** Draws a match: reads the simulation state every frame and reacts to its events. */
export class MatchView {
  constructor(renderer, match, graphics, studio) {
    this.renderer = renderer;
    this.graphics = graphics;
    this.match = match;
    this.time = 0;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(match.floor.store.theme.sky);
    if (graphics.retro) this.addFog();
    this.addLights();
    this.storeModel = new StoreModel(match.floor, studio);
    this.particles = new Particles();
    this.racerModels = match.racers.map((racer) => new RacerModel(racer, match.floor));
    this.robotModels = match.robots.map(createRobot);
    this.powerupModels = match.powerups.map(createPowerupBox);
    this.looseModels = new Map();
    this.scene.add(
      this.storeModel.object,
      this.particles.object,
      ...this.racerModels.map((model) => model.object),
      ...this.robotModels,
      ...this.powerupModels,
    );
    this.racerModels.forEach((model) => model.useBlobShadows(!graphics.shadows));
    this.players = this.createPlayers();
    setFlatShading(this.scene, Boolean(graphics.retro));
    this.retroPass = graphics.retro ? new RetroPass() : null;
    renderer.domElement.classList.toggle('pixelated', Boolean(graphics.retro));
  }

  createPlayers() {
    const humans = this.match.racers.filter((racer) => racer.isHuman);
    return humans.map((racer, index) => {
      const layer = index + 1;
      const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW.normal, 1, 0.1, 160);
      camera.layers.enable(layer);
      const guide = new Guide(this.match, racer, layer);
      this.scene.add(guide.object);
      return { racer, camera, guide, heading: racer.heading, shake: 0, base: 0, distance: 5 };
    });
  }

  addFog() {
    const color = new THREE.Color(this.match.floor.store.theme.wall);
    color.multiplyScalar(RETRO_FOG.brightness);
    this.scene.background = color;
    this.scene.fog = new THREE.Fog(color, RETRO_FOG.near, RETRO_FOG.far);
  }

  addLights() {
    const { theme } = this.match.floor.store;
    this.scene.add(new THREE.HemisphereLight(0xffffff, FLOOR_BOUNCE_COLOR, theme.ambient));
    const { pixels, reach } = SHADOWS;
    const sun = new THREE.DirectionalLight(0xfff3df, theme.sun);
    sun.castShadow = this.graphics.shadows;
    sun.shadow.mapSize.set(pixels, pixels);
    sun.shadow.normalBias = 0.05;
    Object.assign(sun.shadow.camera, {
      left: -reach,
      right: reach,
      top: reach,
      bottom: -reach,
      near: 1,
      far: 120,
    });
    this.sun = sun;
    this.sunSide = new THREE.Vector3(0, 1, 0).cross(SUN_OFFSET).normalize();
    this.sunUp = SUN_OFFSET.clone().cross(this.sunSide).normalize();
    this.aimSun({ x: this.match.floor.width / 2, z: this.match.floor.depth / 2, heading: 0 });
    this.scene.add(sun, sun.target);
  }

  /** Moves the shadows to where a racer is looking. */
  aimSun({ x, z, heading }) {
    const { reach, pixels, ahead } = SHADOWS;
    const { target, position } = this.sun;
    target.position.set(x - Math.sin(heading) * ahead, 0, z - Math.cos(heading) * ahead);
    // Moving by whole shadow pixels keeps the edges of the shadows from crawling.
    const pixel = (reach * 2) / pixels;
    for (const axis of [this.sunSide, this.sunUp]) {
      const along = target.position.dot(axis);
      target.position.addScaledVector(axis, Math.round(along / pixel) * pixel - along);
    }
    position.copy(target.position).add(SUN_OFFSET);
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
      usePowerup: () => burst({ ...at, colors: [RACER_COLORS[racer.id]], count: 18, speed: 5 }),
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
      const model = this.powerupModels[index];
      model.visible = powerup.respawn === 0;
      const base = floor.heightAt(powerup.x, powerup.z);
      model.position.set(
        powerup.x,
        base + 0.85 + Math.sin(this.time * 3 + index) * 0.12,
        powerup.z,
      );
      model.rotation.y = this.time * 1.5;
    });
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
      this.scene.remove(model);
      this.looseModels.delete(thing);
    }
    for (const thing of present) {
      if (!this.looseModels.has(thing)) {
        const model = thing.productId ? createProduct(thing.productId, 0.75) : createPuddle();
        setFlatShading(model, Boolean(this.graphics.retro));
        this.looseModels.set(thing, model);
        this.scene.add(model);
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
    const { innerWidth, innerHeight } = window;
    const { renderer, scene } = this;
    const cameras = this.players.map(({ camera }) => camera);
    const width = innerWidth / cameras.length;
    for (const camera of cameras) {
      camera.aspect = width / innerHeight;
      camera.updateProjectionMatrix();
    }
    if (this.retroPass) {
      this.retroPass.render(renderer, scene, cameras, (camera) =>
        this.storeModel.prepareFor(camera),
      );
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.graphics.maxPixelRatio));
    renderer.setSize(innerWidth, innerHeight, false);
    renderer.setScissorTest(true);
    cameras.forEach((camera, index) => {
      renderer.setViewport(index * width, 0, width, innerHeight);
      renderer.setScissor(index * width, 0, width, innerHeight);
      const { racer, heading } = this.players[index];
      if (this.graphics.shadows) this.aimSun({ x: racer.x, z: racer.z, heading });
      this.storeModel.prepareFor(camera);
      renderer.render(scene, camera);
    });
  }

  /** Frees GPU memory. Shared materials and product geometry are simply uploaded again. */
  dispose() {
    this.retroPass?.dispose();
    this.scene.traverse((part) => {
      part.geometry?.dispose();
      part.material?.map?.dispose();
      part.shadow?.dispose();
    });
  }
}
