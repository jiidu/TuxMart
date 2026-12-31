import * as THREE from 'three';
import { TILE_SIZE } from '../sim/constants.js';
import { cylinder, group, merged, paint, ring, turned } from './primitives.js';

const JETS = 10;
const DROPS_PER_JET = 9;
const DROP_SECONDS = 1.1;
const STONE = 0xe9e2d2;

/** A round fountain that fills a square of tiles, with drops falling in arcs. */
export class FountainModel {
  constructor({ x, z, tiles }, ground) {
    const radius = (tiles * TILE_SIZE) / 2 - 0.1;
    const water = paint(0x4fb8e0, { roughness: 0.08, metalness: 0.1 });
    this.time = 0;
    this.reach = radius * 0.62;
    this.spout = 1.1 + radius * 0.35;
    const basin = merged(
      group(
        // A mosaic in the floor around the basin.
        cylinder(radius + 0.75, radius + 0.75, 0.05, 0x1f8f8a, [0, 0, 0], 32),
        cylinder(radius + 0.55, radius + 0.55, 0.06, 0xffc22e, [0, 0, 0], 32),
        cylinder(radius + 0.4, radius + 0.4, 0.07, 0xfff8e6, [0, 0, 0], 32),
        cylinder(radius, radius, 0.3, STONE, [0, 0.15, 0], 32),
        turned(ring(radius - 0.12, 0.2, STONE, [0, 0.45, 0]), [Math.PI / 2, 0, 0]),
        cylinder(radius - 0.15, radius - 0.15, 0.1, water, [0, 0.36, 0], 32),
        cylinder(0.22, 0.4, this.spout, STONE, [0, this.spout / 2, 0]),
        cylinder(radius * 0.32, 0.2, 0.3, STONE, [0, this.spout - 0.2, 0]),
        cylinder(radius * 0.28, radius * 0.28, 0.06, water, [0, this.spout - 0.03, 0]),
      ),
    );
    this.drops = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.07 + radius * 0.012, 6, 5),
      new THREE.MeshBasicMaterial({ color: 0xd8f4ff }),
      JETS * DROPS_PER_JET,
    );
    this.drops.frustumCulled = false;
    this.object = group(basin, this.drops);
    this.object.position.set(x, ground, z);
    this.matrix = new THREE.Matrix4();
    this.update(0);
  }

  update(dt) {
    this.time += dt;
    const surface = 0.4;
    const jump = 1.3 + this.reach * 0.35;
    for (let index = 0; index < this.drops.count; index += 1) {
      const angle = ((index % JETS) / JETS) * Math.PI * 2;
      const delay = Math.floor(index / JETS) / DROPS_PER_JET;
      const share = (this.time / DROP_SECONDS + delay) % 1;
      const fall = this.spout + (surface - this.spout) * share ** 2;
      const height = fall + 4 * jump * share * (1 - share);
      const distance = this.reach * share;
      this.matrix.setPosition(Math.cos(angle) * distance, height, Math.sin(angle) * distance);
      this.drops.setMatrixAt(index, this.matrix);
    }
    this.drops.instanceMatrix.needsUpdate = true;
  }
}
