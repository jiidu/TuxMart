import * as THREE from 'three';
import { POWERUPS } from '../data/powerups.js';
import { HORN } from '../sim/constants.js';
import { cylinder, glow, group, merged, turned } from './primitives.js';
import { createPowerupIcon } from './propModels.js';

const SHOCKWAVE_SECONDS = 0.7;

/** The ring of noise that spreads from a foghorn as far as it reaches. */
export class Shockwave {
  constructor() {
    const material = new THREE.MeshBasicMaterial({
      color: POWERUPS.horn.color,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.object = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40, 1, true), material);
    this.object.visible = false;
    this.age = SHOCKWAVE_SECONDS;
  }

  start({ x, z, height }) {
    this.age = 0;
    this.object.position.set(x, height + 0.6, z);
  }

  update(dt) {
    this.age += dt;
    const share = this.age / SHOCKWAVE_SECONDS;
    this.object.visible = share < 1;
    if (!this.object.visible) return;
    const radius = 0.5 + HORN.radius * share;
    this.object.scale.set(radius, 1.2 * (1 - share) + 0.1, radius);
    this.object.material.opacity = 0.7 * (1 - share);
  }
}

/** What a working power-up looks like on a cart: flames behind it, or a magnet above it. */
export class CartEffects {
  constructor() {
    this.flames = group(
      ...[-0.25, 0.25].flatMap((x) => [
        createFlame(0.16, 0.9, 0xff6a2b, x),
        createFlame(0.09, 0.6, 0xffe14d, x),
      ]),
    );
    this.magnet = merged(createPowerupIcon('magnet'));
    this.object = group(this.flames, this.magnet);
  }

  update({ espressoTimer, magnetTimer }, time) {
    this.flames.visible = espressoTimer > 0;
    this.flames.scale.z = 1 + Math.sin(time * 40) * 0.25;
    this.magnet.visible = magnetTimer > 0;
    this.magnet.position.set(0, 1.75 + Math.sin(time * 6) * 0.06, -0.1);
    this.magnet.rotation.y = time * 3;
  }
}

/** Shoots backwards from under the cart. */
function createFlame(radius, length, color, x) {
  const place = [x, 0.3, 0.5 + length / 2];
  return turned(cylinder(0, radius, length, glow(color, 1.6), place, 8), [Math.PI / 2, 0, 0]);
}
