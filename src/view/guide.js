import * as THREE from 'three';
import { glow, group, ring, turned } from './primitives.js';

const NEEDED_COLOR = 0xffd52e;
const CHECKOUT_COLOR = 0x3ecf7a;
// Players find the department by its signs; the beam only helps with the last few steps.
const BEAM_METRES = 15;

/**
 * Beams of light for one human player: over the product on offer when it is near, and over the
 * checkouts when they are open.
 * Everything is on the player's own render layer, so the other half of the screen never sees it.
 */
export class Guide {
  constructor(match, racer, layer) {
    this.match = match;
    this.racer = racer;
    this.beams = match.floor.displays.map((display) => {
      const beam = createBeam(NEEDED_COLOR);
      beam.position.set(display.x, match.floor.heightAt(display.x, display.z), display.z);
      return { display, object: beam };
    });
    this.checkoutBeams = entrancesOf(match.floor).map(({ x, z }) => {
      const beam = createBeam(CHECKOUT_COLOR);
      beam.position.set(x, match.floor.heightAt(x, z), z);
      return beam;
    });
    this.object = group(...this.beams.map((beam) => beam.object), ...this.checkoutBeams);
    this.object.traverse((part) => part.layers.set(layer));
  }

  update(time) {
    const { racer, match } = this;
    const { rules } = match;
    const needsCheckout = rules.needsCheckout(racer);
    const pulse = 1 + Math.sin(time * 5) * 0.12;
    for (const { display, object } of this.beams) {
      const isNear = Math.hypot(display.x - racer.x, display.z - racer.z) < BEAM_METRES;
      object.visible = isNear && rules.wants(racer, display.productId);
      object.scale.set(pulse, 1, pulse);
    }
    this.checkoutBeams.forEach((beam) => (beam.visible = needsCheckout && !racer.parkedCart));
  }
}

/** The first tile of every checkout lane. */
function entrancesOf(floor) {
  return floor.finishTiles.filter(({ column, row }) => floor.tileAt(column, row - 1) !== 'X');
}

function createBeam(color) {
  const material = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const height = 7;
  const column = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, height, 20, 1, true),
    material,
  );
  column.position.y = height / 2;
  return group(column, turned(ring(0.8, 0.07, glow(color), [0, 0.08, 0]), [Math.PI / 2, 0, 0]));
}
