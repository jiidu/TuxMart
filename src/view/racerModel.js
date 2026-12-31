import * as THREE from 'three';
import { ball, box, cylinder, glow, group, merged, paint, ring, turned } from './primitives.js';
import { createCharacter } from './characters/index.js';
import { CartEffects } from './powerupEffects.js';
import { createProduct } from './productModels.js';

export const RACER_COLORS = [0xff5a3c, 0x19b5a5, 0xffc22e, 0x9a6bff];

// How far behind their cart people walk, so that their hands meet the handle.
export const PUSHING_DISTANCE = 1.2;
const CART_OFFSET = 0.3;

const STEEL = paint(0xc9d2da, { metalness: 0.75, roughness: 0.3 });
const BASKET = { width: 0.86, depth: 1.05, floor: 0.45, top: 0.98 };

// Too thin for rounded edges to show, and there are dozens in every cart.
const bar = (size, position) => box(size, STEEL, position, 0);

export function createCart(color) {
  const { width, depth, floor, top } = BASKET;
  const middle = (floor + top) / 2;
  const height = top - floor;
  const bars = [];
  const barsPerSide = 7;
  for (let index = 0; index <= barsPerSide; index += 1) {
    const share = index / barsPerSide - 0.5;
    for (const side of [-1, 1]) {
      bars.push(bar([0.02, height, 0.02], [(side * width) / 2, middle, share * depth]));
      bars.push(bar([0.02, height, 0.02], [share * width, middle, (side * depth) / 2]));
    }
    bars.push(bar([width, 0.02, 0.02], [0, floor, share * depth]));
  }
  const rims = [floor, middle, top].flatMap((y) => [
    bar([width + 0.04, 0.04, 0.04], [0, y, -depth / 2]),
    bar([width + 0.04, 0.04, 0.04], [0, y, depth / 2]),
    bar([0.04, 0.04, depth], [-width / 2, y, 0]),
    bar([0.04, 0.04, depth], [width / 2, y, 0]),
  ]);
  const wheels = [-1, 1].flatMap((x) =>
    [-1, 1].flatMap((z) => [
      turned(cylinder(0.11, 0.11, 0.08, 0x23262b, [x * 0.36, 0.11, z * 0.42]), [0, 0, Math.PI / 2]),
      bar([0.05, 0.3, 0.05], [x * 0.36, 0.3, z * 0.42]),
    ]),
  );
  const handle = [
    turned(cylinder(0.045, 0.045, 0.95, color, [0, 1.12, 0.72]), [0, 0, Math.PI / 2]),
    ...[-1, 1].map((x) => bar([0.04, 0.04, 0.3], [x * 0.4, 1.05, 0.62])),
    box([0.6, 0.2, 0.03], color, [0, 0.72, -depth / 2 - 0.03]),
  ];
  return merged(group(...bars, ...rims, ...wheels, ...handle));
}

/** A soft dark disc that stands in for a real shadow when those are switched off. */
function addBlobShadow(owner) {
  const material = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.6, 12), material);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.05;
  owner.add(disc);
  return disc;
}

/** The racer's cart and person, kept in step with the simulation state. */
export class RacerModel {
  constructor(racer, floor) {
    this.floor = floor;
    this.racer = racer;
    this.stride = 0;
    this.shownProducts = '';
    this.person = createCharacter(racer.characterId);
    this.cart = createCart(RACER_COLORS[racer.id]);
    this.basket = new THREE.Group();
    this.effects = new CartEffects();
    this.cart.add(this.basket, this.effects.object);
    this.carried = new THREE.Group();
    this.carried.position.set(0, 1.25, -0.5);
    this.person.object.add(this.carried);
    this.hasBlobShadows = false;
    this.stars = group(
      ...[0, 1, 2].map((index) => {
        const angle = (index / 3) * Math.PI * 2;
        return ball(0.08, glow(0xffe14d), [Math.cos(angle) * 0.4, 2.15, Math.sin(angle) * 0.4]);
      }),
    );
    this.person.object.add(this.stars);
    this.object = group(this.person.object, this.cart);
    this.shadows = [this.person.object, this.cart].map((owner) => addBlobShadow(owner));
  }

  useBlobShadows(isUsed) {
    this.hasBlobShadows = isUsed;
  }

  update(dt, time) {
    const { racer, person, cart } = this;
    const forwardOffset = racer.parkedCart ? 0 : PUSHING_DISTANCE - CART_OFFSET;
    placeAt(person.object, racer, -forwardOffset, this.floor);
    if (racer.parkedCart) placeAt(cart, racer.parkedCart, 0, this.floor);
    else placeAt(cart, racer, CART_OFFSET, this.floor);

    const speed = Math.hypot(racer.vx, racer.vz);
    this.stride += speed * dt * 1.9;
    const swing = Math.sin(this.stride) * Math.min(speed / 5, 1) * 0.9;
    person.legs[0].rotation.x = swing;
    person.legs[1].rotation.x = -swing;
    const isPushing = !racer.parkedCart || racer.carrying;
    person.arms[0].rotation.x = isPushing ? 1.25 : -swing;
    person.arms[1].rotation.x = isPushing ? 1.25 : swing;
    person.object.position.y += Math.abs(Math.sin(this.stride)) * Math.min(speed / 60, 0.08);
    if (racer.sprinting) person.object.rotation.x -= 0.16;
    this.shadows.forEach((shadow) => (shadow.visible = this.hasBlobShadows && !racer.ride));
    if (racer.ride) this.poseInAir(time);

    const isStunned = racer.stunTimer > 0;
    this.stars.visible = isStunned;
    this.stars.rotation.y = time * 6;
    person.object.rotation.z = isStunned ? Math.sin(time * 18) * 0.14 : 0;
    this.effects.update(racer, time);
    this.updateProducts();
  }

  /** Lifts the racer to the height of the ride, with flailing arms and a wobbling cart. */
  poseInAir(time) {
    const { racer, person, cart } = this;
    const flying = racer.parkedCart ? [person.object] : [person.object, cart];
    flying.forEach((object, index) => {
      object.position.y = racer.ride.height;
      object.rotation.x = Math.sin(time * 7 + index) * 0.22;
    });
    person.arms.forEach((arm, index) => (arm.rotation.x = 2.6 + Math.sin(time * 16 + index) * 0.4));
  }

  updateProducts() {
    const { racer } = this;
    const signature = `${racer.basket}|${racer.carrying}`;
    if (signature === this.shownProducts) return;
    this.shownProducts = signature;
    this.basket.clear();
    racer.basket.forEach((productId, index) => {
      const itemsPerRow = 3;
      const itemsPerLayer = 9;
      const model = createProduct(productId, 0.34);
      const layer = Math.floor(index / itemsPerLayer);
      const row = Math.floor((index % itemsPerLayer) / itemsPerRow);
      model.position.set(((index % itemsPerRow) - 1) * 0.26, 0.66 + layer * 0.3, (row - 1) * 0.31);
      model.rotation.y = index * 1.3;
      this.basket.add(model);
    });
    this.carried.clear();
    if (racer.carrying) this.carried.add(createProduct(racer.carrying, 0.5));
  }
}

/** Puts an object on the floor, tilted along the slope it stands on. */
function placeAt(object, { x, z, heading }, forwardOffset, floor) {
  const probe = 0.4;
  const ahead = { x: -Math.sin(heading), z: -Math.cos(heading) };
  const centreX = x + ahead.x * forwardOffset;
  const centreZ = z + ahead.z * forwardOffset;
  const front = floor.heightAt(centreX + ahead.x * probe, centreZ + ahead.z * probe);
  const back = floor.heightAt(centreX - ahead.x * probe, centreZ - ahead.z * probe);
  const climb = front - back;
  // A probe that reaches over a railing sees another storey, which is not a slope.
  const steepest = 0.5;
  const isSlope = Math.abs(climb) < steepest;
  object.position.set(centreX, isSlope ? (front + back) / 2 : floor.heightAt(x, z), centreZ);
  object.rotation.order = 'YXZ';
  object.rotation.set(isSlope ? Math.atan2(climb, probe * 2) : 0, heading, 0);
}
