import * as THREE from 'three';
import { ESCALATOR_SPEED, TILE_SIZE } from '../sim/constants.js';
import { box, canvasTexture, capsule, group, merged, paint } from './primitives.js';

const STEP_DEPTH = 0.5;
// Half of each step sticks out of the slope that the racers follow.
const STEP_SINK = 0.05;
const STEEL = paint(0xb9c1c8, { metalness: 0.55, roughness: 0.35 });
const RUBBER = 0x17191e;
const BALUSTRADE = { height: 1, thickness: 0.05, skirt: 0.28 };
const GLASS = paint(0xbfe6ee, {
  transparent: true,
  opacity: 0.28,
  roughness: 0.05,
  depthWrite: false,
  side: THREE.DoubleSide,
});

/** An escalator with moving steps, glass balustrades and rubber handrails. */
export class EscalatorModel {
  constructor(floor, column, { rows: [first, last], north, south }) {
    const { x, z } = floor.centre(column, first);
    this.north = north;
    this.south = south;
    this.length = (last - first + 1) * TILE_SIZE;
    this.width = TILE_SIZE;
    this.direction = Math.sign(floor.escalatorSpeedAt(x, z));
    this.travelled = 0;
    this.steps = this.createSteps();
    const sides = [-1, 1].map((side) => this.createSide((side * this.width) / 2));
    this.object = group(this.steps, ...sides, this.createCombs());
    this.object.position.set(x, 0, first * TILE_SIZE);
    this.update(0);
  }

  heightAt(z) {
    return this.north + ((this.south - this.north) * z) / this.length;
  }

  createSteps() {
    const count = Math.round(this.length / STEP_DEPTH);
    const riser = Math.abs(this.south - this.north) / count;
    const geometry = new THREE.BoxGeometry(this.width - 0.1, riser * 2, STEP_DEPTH);
    const material = new THREE.MeshStandardMaterial({ map: createTreadTexture(), roughness: 0.5 });
    const steps = new THREE.InstancedMesh(geometry, material, count);
    steps.receiveShadow = true;
    // The steps move inside the instanced mesh, which would leave its bounds out of date.
    steps.frustumCulled = false;
    this.stepHeight = riser * 2;
    return steps;
  }

  /** A steel side with a glass pane and a handrail on top, all following the slope. */
  createSide(x) {
    const { height, thickness, skirt } = BALUSTRADE;
    const base = Math.min(this.north, this.south);
    const outline = (bottomAt, topAt) =>
      new THREE.Shape([
        new THREE.Vector2(0, bottomAt(0)),
        new THREE.Vector2(this.length, bottomAt(this.length)),
        new THREE.Vector2(this.length, topAt(this.length)),
        new THREE.Vector2(0, topAt(0)),
      ]);
    const above = (lift) => (z) => this.heightAt(z) + lift;
    const panel = (shape, depth, material) => {
      const result = box([1, 1, 1], material, [x + depth / 2, 0, 0], 0);
      result.geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
      // The shape is drawn along its own x axis, which has to run along the escalator.
      result.rotation.y = -Math.PI / 2;
      return result;
    };
    const slope = Math.atan2(this.south - this.north, this.length);
    const middle = this.length / 2;
    const rail = capsule(0.07, Math.hypot(this.length, this.south - this.north), RUBBER, [
      x,
      this.heightAt(middle) + height,
      middle,
    ]);
    rail.rotation.x = Math.PI / 2 - slope;
    const newels = [0, this.length].map((z) =>
      capsule(0.07, height - 0.1, RUBBER, [x, this.heightAt(z) + height / 2, z]),
    );
    return merged(
      group(
        panel(
          outline(() => base, above(skirt)),
          thickness * 3,
          STEEL,
        ),
        panel(outline(above(skirt), above(height)), thickness, GLASS),
        rail,
        ...newels,
      ),
    );
  }

  /** The metal plates with yellow edges where the steps disappear into the floor. */
  createCombs() {
    const plates = [0, this.length].flatMap((z) => {
      const inward = z === 0 ? 1 : -1;
      const y = this.heightAt(z) + 0.03;
      return [
        box([this.width, 0.05, 0.7], STEEL, [0, y, z - inward * 0.15], 0),
        box([this.width, 0.06, 0.09], 0xffc22e, [0, y, z + inward * 0.2], 0),
      ];
    });
    return merged(group(...plates));
  }

  update(dt) {
    this.travelled += this.direction * ESCALATOR_SPEED * dt;
    const matrix = new THREE.Matrix4();
    for (let index = 0; index < this.steps.count; index += 1) {
      const place = index * STEP_DEPTH + this.travelled;
      const z = ((place % this.length) + this.length) % this.length;
      matrix.setPosition(0, this.heightAt(z) - STEP_SINK - this.stepHeight / 2, z);
      this.steps.setMatrixAt(index, matrix);
    }
    this.steps.instanceMatrix.needsUpdate = true;
  }
}

/** Grooved metal with yellow lines around the edges of each step. */
function createTreadTexture() {
  return canvasTexture(1024, 104, (pen, width, height) => {
    pen.fillStyle = '#3d424b';
    pen.fillRect(0, 0, width, height);
    pen.fillStyle = '#7d858f';
    const groove = 16;
    for (let x = 0; x < width; x += groove) pen.fillRect(x, 0, groove / 2, height);
    pen.fillStyle = '#ffc22e';
    pen.fillRect(0, 0, width, 10);
    pen.fillRect(0, height - 10, width, 10);
    pen.fillRect(0, 0, 22, height);
    pen.fillRect(width - 22, 0, 22, height);
  });
}
