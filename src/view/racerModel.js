import * as THREE from 'three';
import { CHARACTER_BY_ID } from '../data/characters.js';
import { ball, box, cylinder, glow, group, merged, paint, ring, turned } from './primitives.js';
import { createPenguin } from './penguinModel.js';
import { createProduct } from './productModels.js';

export const RACER_COLORS = [0xff5a3c, 0x19b5a5, 0xffc22e, 0x9a6bff];

const STEEL = paint(0xc9d2da, { metalness: 0.75, roughness: 0.3 });
const BASKET = { width: 0.86, depth: 1.05, floor: 0.45, top: 0.98 };

export function createCart(color) {
  const { width, depth, floor, top } = BASKET;
  const middle = (floor + top) / 2;
  const height = top - floor;
  const bars = [];
  const barsPerSide = 7;
  for (let index = 0; index <= barsPerSide; index += 1) {
    const share = index / barsPerSide - 0.5;
    for (const side of [-1, 1]) {
      bars.push(box([0.02, height, 0.02], STEEL, [(side * width) / 2, middle, share * depth]));
      bars.push(box([0.02, height, 0.02], STEEL, [share * width, middle, (side * depth) / 2]));
    }
    bars.push(box([width, 0.02, 0.02], STEEL, [0, floor, share * depth]));
  }
  const rims = [floor, middle, top].flatMap((y) => [
    box([width + 0.04, 0.04, 0.04], STEEL, [0, y, -depth / 2]),
    box([width + 0.04, 0.04, 0.04], STEEL, [0, y, depth / 2]),
    box([0.04, 0.04, depth], STEEL, [-width / 2, y, 0]),
    box([0.04, 0.04, depth], STEEL, [width / 2, y, 0]),
  ]);
  const wheels = [-1, 1].flatMap((x) =>
    [-1, 1].flatMap((z) => [
      turned(cylinder(0.11, 0.11, 0.08, 0x23262b, [x * 0.36, 0.11, z * 0.42]), [0, 0, Math.PI / 2]),
      box([0.05, 0.3, 0.05], STEEL, [x * 0.36, 0.3, z * 0.42]),
    ]),
  );
  const handle = [
    turned(cylinder(0.045, 0.045, 0.95, color, [0, 1.12, 0.72]), [0, 0, Math.PI / 2]),
    ...[-1, 1].map((x) => box([0.04, 0.04, 0.3], STEEL, [x * 0.4, 1.05, 0.62])),
    box([0.6, 0.2, 0.03], color, [0, 0.72, -depth / 2 - 0.03]),
  ];
  return merged(group(...bars, ...rims, ...wheels, ...handle));
}

const HEAD_Y = 1.62;
const NECK_Y = 1.4;
// Big heads and hands keep the characters readable from the camera's distance.
const HEAD_SCALE = 1.3;
const HAND_SCALE = [1.5, 1.5, 1.5];

const ACCESSORIES = {
  headband: (look) =>
    group(
      ball(0.255, look.hair, [0, HEAD_Y + 0.06, 0.04], [1, 0.95, 1]),
      ball(0.13, look.hair, [0, HEAD_Y + 0.2, 0.2]),
      turned(ring(0.245, 0.035, 0xff5a7a, [0, HEAD_Y + 0.08, 0]), [Math.PI / 2, 0, 0]),
      ring(0.1, 0.012, 0xffd34d, [0, 1.2, -0.24]),
    ),
  bandHat: (look) =>
    group(
      ball(0.25, look.hair, [0, HEAD_Y + 0.02, 0.05]),
      cylinder(0.25, 0.22, 0.24, 0x9c2f3f, [0, HEAD_Y + 0.27, 0]),
      cylinder(0.23, 0.23, 0.05, 0xffd34d, [0, HEAD_Y + 0.17, 0]),
      box([0.3, 0.03, 0.18], 0x1d1d22, [0, HEAD_Y + 0.15, -0.22]),
      ball(0.06, 0xffffff, [0, HEAD_Y + 0.44, 0]),
      box([0.2, 0.05, 0.04], look.hair, [0, HEAD_Y - 0.07, -0.23]),
    ),
  nightCap: (look) =>
    group(
      ball(0.25, look.hair, [0, HEAD_Y + 0.02, 0.04]),
      cylinder(0.1, 0.25, 0.26, 0x5f8fd0, [0, HEAD_Y + 0.24, 0.02]),
      turned(cylinder(0.02, 0.1, 0.34, 0x5f8fd0, [0.13, HEAD_Y + 0.42, 0.06]), [0, 0, -0.9]),
      ball(0.07, 0xffffff, [0.28, HEAD_Y + 0.5, 0.06]),
      turned(ring(0.235, 0.04, 0xffffff, [0, HEAD_Y + 0.12, 0]), [Math.PI / 2, 0, 0]),
    ),
  beanie: (look) =>
    group(
      ball(0.2, look.hair, [0, HEAD_Y - 0.12, 0.12], [1.2, 1.3, 0.7]),
      ball(0.255, 0x39c2b0, [0, HEAD_Y + 0.08, 0.01], [1, 0.95, 1]),
      turned(ring(0.235, 0.05, 0xffe27a, [0, HEAD_Y + 0.08, 0]), [Math.PI / 2, 0, 0]),
      ball(0.09, 0xffe27a, [0, HEAD_Y + 0.36, 0]),
    ),
  goggles: (look) =>
    group(
      ball(0.255, look.hair, [0, HEAD_Y + 0.05, 0.05]),
      ...[-1, 1].map((x) => ball(0.12, look.hair, [x * 0.26, HEAD_Y - 0.02, 0.1])),
      turned(ring(0.245, 0.025, 0x3a2a20, [0, HEAD_Y + 0.13, 0]), [Math.PI / 2, 0, 0]),
      ...[-1, 1].map((x) =>
        turned(cylinder(0.075, 0.075, 0.05, 0x8fe3ff, [x * 0.09, HEAD_Y + 0.15, -0.23]), [
          Math.PI / 2,
          0,
          0,
        ]),
      ),
    ),
  robot: () =>
    group(
      box([0.46, 0.38, 0.4], 0xc7d0d6, [0, HEAD_Y, 0], 0.06),
      box([0.36, 0.2, 0.03], 0x10202a, [0, HEAD_Y + 0.02, -0.2]),
      ...[-1, 1].map((x) => box([0.07, 0.1, 0.02], glow(0x5dffb0), [x * 0.09, HEAD_Y, -0.22])),
      cylinder(0.015, 0.015, 0.22, 0x4b5660, [0, HEAD_Y + 0.28, 0]),
      ball(0.05, glow(0xff5a3c), [0, HEAD_Y + 0.4, 0]),
      box([0.22, 0.34, 0.02], 0xffffff, [0, 1.02, -0.25]),
    ),
};

function createFace() {
  const eyes = [-1, 1].flatMap((x) => [
    ball(0.055, 0xffffff, [x * 0.09, HEAD_Y + 0.02, -0.2]),
    ball(0.03, 0x1b1b20, [x * 0.09, HEAD_Y + 0.02, -0.245]),
  ]);
  return [...eyes, box([0.12, 0.025, 0.03], 0x8c3b34, [0, HEAD_Y - 0.11, -0.215])];
}

function createLimb(length, radius, material, endMaterial, position, endScale) {
  const limb = merged(
    group(
      cylinder(radius, radius * 0.9, length, material, [0, -length / 2, 0], 12),
      ball(
        radius * 1.25,
        endMaterial,
        [0, -length, endScale[2] > endScale[0] ? -0.05 : 0],
        endScale,
      ),
    ),
  );
  limb.position.set(...position);
  return limb;
}

/** A character whose limbs can be animated. Looks towards negative z. */
export function createPerson(characterId) {
  const { look, stats } = CHARACTER_BY_ID[characterId];
  if (look.body === 'penguin') return createPenguin();
  const isRobot = look.accessory === 'robot';
  // Heavier characters are also visibly wider.
  const girth = 0.88 + stats.weight * 0.07;
  const torso = isRobot
    ? box([0.52, 0.62, 0.42], look.top, [0, 1.08, 0], 0.06)
    : ball(0.27, look.top, [0, 1.08, 0], [girth, 1.3, 0.85 * girth]);
  const head = isRobot ? [] : [ball(0.24, look.skin, [0, HEAD_Y, 0]), ...createFace()];
  const headGroup = group(...head, ACCESSORIES[look.accessory](look));
  headGroup.scale.setScalar(HEAD_SCALE);
  headGroup.position.y = NECK_Y * (1 - HEAD_SCALE);
  const body = merged(group(torso, headGroup));

  const legs = [-1, 1].map((x) =>
    createLimb(0.68, 0.095, look.legs, 0x26262c, [x * 0.13, 0.78, 0], [1, 0.8, 1.6]),
  );
  const arms = [-1, 1].map((x) =>
    createLimb(0.5, 0.07, look.top, look.skin, [x * 0.29 * girth, 1.28, 0], HAND_SCALE),
  );
  return { object: group(body, ...legs, ...arms), body, legs, arms };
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
    this.person = createPerson(racer.characterId);
    this.cart = createCart(RACER_COLORS[racer.id]);
    this.basket = new THREE.Group();
    this.cart.add(this.basket);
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
    const forwardOffset = racer.parkedCart ? 0 : 0.72;
    placeAt(person.object, racer, -forwardOffset, this.floor);
    if (racer.parkedCart) placeAt(cart, racer.parkedCart, 0, this.floor);
    else placeAt(cart, racer, 0.3, this.floor);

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
    const collected = racer.list.filter((entry) => entry.collected);
    const signature = `${collected.map((entry) => entry.productId)}|${racer.carrying}`;
    if (signature === this.shownProducts) return;
    this.shownProducts = signature;
    this.basket.clear();
    collected.forEach(({ productId }, index) => {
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
