import * as THREE from 'three';
import { applyLook } from './primitives.js';
import { RetroPass } from './retroPass.js';

// Indoor air for the retro look: the far end of the store fades into the dark.
const RETRO_FOG = { near: 24, far: 85, brightness: 0.22 };
// Enough to see across the whole mall.
const VIEW_METRES = 160;
const FLOOR_BOUNCE_COLOR = 0xb8b0a8;
// Only the surroundings of whatever is being looked at cast shadows.
const SHADOWS = { pixels: 2048, reach: 34, ahead: 14 };
const SUN_OFFSET = new THREE.Vector3(-20, 40, 28);

/** The store with its light and air, drawn with the chosen graphics to one or two cameras. */
export class StoreScene {
  constructor(renderer, storeModel, graphics) {
    Object.assign(this, { renderer, storeModel, graphics });
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(storeModel.theme.sky);
    if (graphics.retro) this.addFog();
    this.addLights();
    // The store fills the picture. Characters are small, and dark ones need their highlights.
    this.addWithLook(storeModel.object, Boolean(graphics.simpleLighting));
    this.retroPass = graphics.retro ? new RetroPass() : null;
    renderer.domElement.classList.toggle('pixelated', Boolean(graphics.retro));
  }

  /** Materials are shared, so everything that is added gets the look of this scene. */
  add(...objects) {
    objects.forEach((object) => this.addWithLook(object, false));
  }

  addWithLook(object, simpleLighting) {
    applyLook(object, { flatShading: Boolean(this.graphics.retro), simpleLighting });
    this.scene.add(object);
  }

  remove(object) {
    this.scene.remove(object);
  }

  addFog() {
    const color = new THREE.Color(this.storeModel.theme.wall);
    color.multiplyScalar(RETRO_FOG.brightness);
    this.scene.background = color;
    this.scene.fog = new THREE.Fog(color, RETRO_FOG.near, RETRO_FOG.far);
  }

  addLights() {
    const { theme } = this.storeModel;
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
    this.aimSun({ x: 0, z: 0, heading: 0 });
    this.scene.add(
      new THREE.HemisphereLight(0xffffff, FLOOR_BOUNCE_COLOR, theme.ambient),
      sun,
      sun.target,
    );
  }

  /** Moves the shadows to what lies ahead of a place. */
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

  /** Draws the views side by side. Each has a camera and the place it follows: { x, z, heading }. */
  render(views) {
    const { innerWidth, innerHeight } = window;
    const { renderer, scene } = this;
    const cameras = views.map(({ camera }) => camera);
    const width = innerWidth / cameras.length;
    for (const camera of cameras) {
      camera.aspect = width / innerHeight;
      // Nothing can be seen behind the fog.
      camera.far = scene.fog?.far ?? VIEW_METRES;
      camera.updateProjectionMatrix();
    }
    const prepare = (index) => {
      if (this.graphics.shadows) this.aimSun(views[index].place);
      this.storeModel.prepareFor(cameras[index]);
    };
    if (this.retroPass) {
      this.retroPass.render(renderer, scene, cameras, prepare);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.graphics.maxPixelRatio));
    renderer.setSize(innerWidth, innerHeight, false);
    renderer.setScissorTest(true);
    cameras.forEach((camera, index) => {
      renderer.setViewport(index * width, 0, width, innerHeight);
      renderer.setScissor(index * width, 0, width, innerHeight);
      prepare(index);
      renderer.render(scene, camera);
    });
  }

  /**
   * Frees GPU memory, except for the store itself, which the next scene uses again. Shared
   * materials and product geometry are simply uploaded again.
   */
  dispose() {
    this.scene.remove(this.storeModel.object);
    this.retroPass?.dispose();
    this.scene.traverse((part) => {
      part.geometry?.dispose();
      part.material?.map?.dispose();
      part.shadow?.dispose();
    });
  }
}
