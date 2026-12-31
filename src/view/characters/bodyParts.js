import * as THREE from 'three';
import { ball, box, capsule, group, merged, ring, turned } from '../primitives.js';

const WHITE = 0xfdfdfb;
const PUPIL = 0x17171c;

/**
 * An arm or a leg that swings around its upper end. `parts` are placed relative to that joint, so
 * they hang down along negative y.
 */
export function limb(position, ...parts) {
  const result = merged(group(...parts));
  result.position.set(...position);
  return result;
}

/** A rounded stretch of a limb between two heights. */
export function stretch(radius, top, bottom, material, z = 0) {
  return capsule(radius, top - bottom, material, [0, (top + bottom) / 2, z]);
}

export function mirrored(build) {
  return [-1, 1].flatMap(build);
}

/** Eyes with a glint, brows, nose, ears and a mouth on a head of radius 0.24 centred at `y`. */
export function face({ y, skin, brow, iris, lips, browTilt = 0, smile = 0.075 }) {
  const eyes = mirrored((x) => [
    ball(0.058, WHITE, [x * 0.088, y + 0.035, -0.195], [1, 1.15, 0.7]),
    ball(0.033, iris, [x * 0.084, y + 0.032, -0.229], [1, 1.1, 0.5]),
    ball(0.019, PUPIL, [x * 0.083, y + 0.032, -0.242], [1, 1.1, 0.5]),
    ball(0.008, WHITE, [x * 0.083 + 0.01, y + 0.046, -0.25]),
    turned(capsule(0.014, 0.08, brow, [x * 0.09, y + 0.125, -0.212]), [
      0.2,
      0,
      Math.PI / 2 + x * browTilt,
    ]),
    ball(0.05, skin, [x * 0.235, y, 0.01], [0.5, 1, 0.8]),
  ]);
  const mouth = turned(ring(smile, 0.013, lips, [0, y - 0.065, -0.205], Math.PI * 0.7), [
    -0.25,
    0,
    Math.PI * 1.15,
  ]);
  return [...eyes, ball(0.036, skin, [0, y - 0.025, -0.245], [0.9, 1, 1.1]), mouth];
}

/** A hand with a thumb, closed around the handle of a cart. */
export function hand(y, material, size = 1, side = 1) {
  return [
    ball(0.085 * size, material, [0, y, -0.01], [0.85, 1.05, 1]),
    ball(0.034 * size, material, [-side * 0.06 * size, y + 0.02, -0.05], [0.8, 1.5, 0.8]),
  ];
}

/** A shoe with a sole; the toe points towards negative z. */
export function shoe(y, upper, sole, length = 0.3) {
  return [
    ball(0.1, upper, [0, y + 0.02, -0.05], [0.95, 0.8, length / 0.19]),
    box([0.17, 0.045, length + 0.04], sole, [0, y - 0.05, -0.05], 0.02),
  ];
}

/** A body of revolution, given as [radius, height] pairs from the bottom up. */
export function turnedShape(profile, material, scale = [1, 1, 1]) {
  const points = new THREE.SplineCurve(profile.map((point) => new THREE.Vector2(...point)));
  const result = ball(1, material);
  result.geometry = new THREE.LatheGeometry(points.getPoints(20), 28);
  result.scale.set(...scale);
  return result;
}
