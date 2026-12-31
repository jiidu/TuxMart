import * as THREE from 'three';
import { nearestTargets, nextWaypoint } from '../sim/navigation.js';
import { glow, group, ring, turned } from './primitives.js';

const NEEDED_COLOR = 0xffd52e;
const CHECKOUT_COLOR = 0x3ecf7a;
const CART_HINT_DELAY_SECONDS = 2;
const CART_COLOR = 0x5cc8ff;

/**
 * Navigation help for one human player: beams over wanted products and an arrow on the floor.
 * Everything is on the player's own render layer, so the other half of the screen never sees it.
 */
export class Guide {
  constructor(match, racer, layer) {
    this.match = match;
    this.racer = racer;
    this.beams = match.floor.displays.map((display) => {
      const beam = createBeam(NEEDED_COLOR);
      beam.position.set(display.x, match.floor.heightAt(display.x, display.z), display.z);
      return { productId: display.productId, object: beam };
    });
    this.checkoutBeams = match.floor.finishTiles.map(({ x, z }) => {
      const beam = createBeam(CHECKOUT_COLOR);
      beam.position.set(x, match.floor.heightAt(x, z), z);
      return beam;
    });
    this.arrows = {
      needed: createArrow(NEEDED_COLOR),
      checkout: createArrow(CHECKOUT_COLOR),
      cart: createArrow(CART_COLOR),
    };
    this.object = group(
      ...this.beams.map((beam) => beam.object),
      ...this.checkoutBeams,
      ...Object.values(this.arrows),
    );
    this.object.traverse((part) => part.layers.set(layer));
  }

  update(time) {
    const { racer, match } = this;
    const { rules } = match;
    const needsCheckout = rules.needsCheckout(racer);
    const pulse = 1 + Math.sin(time * 5) * 0.12;
    for (const { productId, object } of this.beams) {
      object.visible = rules.isOnOffer(productId) && racer.finishTime === null;
      object.scale.set(pulse, 1, pulse);
    }
    this.checkoutBeams.forEach((beam) => (beam.visible = needsCheckout && !racer.parkedCart));
    this.updateArrow(needsCheckout, time);
  }

  updateArrow(needsCheckout, time) {
    const { racer, match } = this;
    Object.values(this.arrows).forEach((arrow) => (arrow.visible = false));
    if (racer.finishTime !== null || racer.ride) return;
    let kind = needsCheckout ? 'checkout' : 'needed';
    let groups = match.rules.goalTiles(racer);
    if (racer.parkedCart && (racer.carrying || needsCheckout)) {
      // Gives the player a moment to remember where the cart was.
      this.searchStart ??= time;
      if (time - this.searchStart < CART_HINT_DELAY_SECONDS) return;
      kind = 'cart';
      groups = [[match.floor.toTile(racer.parkedCart.x, racer.parkedCart.z)]];
    }
    if (kind !== 'cart') this.searchStart = null;
    const targets = nearestTargets(match.floor, racer, groups);
    if (!targets) return;
    const waypoint = nextWaypoint(match.floor, racer, targets);
    const arrow = this.arrows[kind];
    arrow.visible = true;
    const base = match.floor.heightAt(racer.x, racer.z);
    arrow.position.set(racer.x, base + 2.75 + Math.sin(time * 4) * 0.06, racer.z);
    arrow.rotation.y = Math.atan2(-(waypoint.x - racer.x), -(waypoint.z - racer.z));
  }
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

/** A flat arrow pointing towards negative z, thick enough to be seen from any side. */
function createArrow(color) {
  const outline = [
    [0, 0.75],
    [0.55, 0.1],
    [0.2, 0.1],
    [0.2, -0.6],
    [-0.2, -0.6],
    [-0.2, 0.1],
    [-0.55, 0.1],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const geometry = new THREE.ExtrudeGeometry(new THREE.Shape(outline), {
    depth: 0.12,
    bevelSize: 0.04,
    bevelThickness: 0.04,
  });
  const arrow = new THREE.Mesh(geometry, glow(color, 0.5));
  // Leaning the tip up keeps the arrow readable from a low camera.
  arrow.rotation.x = -Math.PI / 2 + 0.35;
  arrow.scale.setScalar(0.7);
  return group(arrow);
}
