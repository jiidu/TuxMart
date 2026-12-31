import { ball, box, capsule, cylinder, group, merged, paint, ring, turned } from '../primitives.js';
import { face, hand, limb, mirrored, shoe, stretch, turnedShape } from './bodyParts.js';

const SKIN = paint(0xc98253, { roughness: 0.5 });
const SHADE = 0xb06e43;
const VEST = 0xe8412f;
const TRIM = 0xffffff;
const SHORTS = 0x1f3f9e;
const HAIR = 0xf0cf57;
const HEAD_Y = 1.66;

const VEST_PROFILE = [
  [0.2, 0.72],
  [0.25, 0.8],
  [0.28, 0.98],
  [0.36, 1.18],
  [0.33, 1.32],
  [0.14, 1.39],
];

/** Max Muscle, a bodybuilder whose cart counts as a warm-up. */
export function createMax() {
  const torso = [
    turnedShape(VEST_PROFILE, VEST, [1.18, 1, 0.8]),
    ...mirrored((x) => [
      ball(0.17, VEST, [x * 0.155, 1.2, -0.17], [1.05, 0.82, 0.72]),
      ball(0.2, SKIN, [x * 0.27, 1.33, 0.02], [1.15, 0.62, 0.95]),
      ball(0.17, VEST, [x * 0.2, 1.14, 0.16], [1.05, 1.35, 0.7]),
      turned(capsule(0.035, 0.2, TRIM, [x * 0.17, 1.36, -0.1]), [0.5, 0, x * 0.5]),
    ]),
    // The top buttons of the abdomen show through the vest.
    ...[0.9, 0.99].flatMap((y) => mirrored((x) => [ball(0.06, VEST, [x * 0.065, y, -0.205])])),
    cylinder(0.3, 0.29, 0.1, 0x4a2f1c, [0, 0.8, 0], 28),
    box([0.17, 0.12, 0.05], 0xf2c230, [0, 0.8, -0.29], 0.02),
    box([0.34, 0.07, 0.02], TRIM, [0, 1.24, 0.285], 0.01),
    cylinder(0.13, 0.17, 0.2, SKIN, [0, 1.42, 0.01]),
    turned(ring(0.16, 0.016, 0xf2c230, [0, 1.36, -0.06]), [Math.PI / 2 - 0.5, 0, 0]),
    ball(0.045, 0xf2c230, [0, 1.27, -0.235], [1, 1, 0.4]),
  ];
  const head = [
    ball(0.225, SKIN, [0, HEAD_Y, 0], [1, 1.05, 1]),
    box([0.3, 0.17, 0.26], SKIN, [0, HEAD_Y - 0.13, -0.06], 0.07),
    ball(0.035, SHADE, [0, HEAD_Y - 0.2, -0.185], [1.3, 0.6, 0.5]),
    ...face({
      y: HEAD_Y,
      skin: SKIN,
      brow: 0xa8842a,
      iris: 0x3f8f5a,
      lips: 0x7f3328,
      browTilt: 0.28,
      smile: 0.06,
    }),
    ...mirrored((x) => [
      turned(capsule(0.032, 0.13, HAIR, [x * 0.055, HEAD_Y - 0.078, -0.232]), [
        0,
        0,
        Math.PI / 2 + x * 0.35,
      ]),
      box([0.05, 0.18, 0.2], HAIR, [x * 0.205, HEAD_Y + 0.08, 0.04], 0.02),
    ]),
    ball(0.235, HAIR, [0, HEAD_Y + 0.07, 0.04], [1.01, 1, 0.98]),
    // A flat top, shaved with the help of a spirit level.
    box([0.34, 0.2, 0.33], HAIR, [0, HEAD_Y + 0.24, 0.0], 0.06),
    turned(ring(0.228, 0.03, VEST, [0, HEAD_Y + 0.15, 0]), [Math.PI / 2 - 0.12, 0, 0]),
  ];
  const headGroup = group(...head);
  headGroup.scale.setScalar(1.08);
  headGroup.position.y = -0.1;
  const body = merged(group(...torso, headGroup));
  const legs = mirrored((x) => [createLeg(x)]);
  const arms = mirrored((x) => [createArm(x)]);
  return { object: group(body, ...legs, ...arms), body, legs, arms };
}

function createArm(side) {
  return limb(
    [side * 0.45, 1.29, 0],
    ball(0.17, SKIN, [0, -0.02, 0], [1, 1, 1.05]),
    stretch(0.115, -0.05, -0.25, SKIN),
    ball(0.125, SKIN, [0, -0.17, -0.05], [0.95, 1.25, 0.95]),
    ball(0.11, SKIN, [0, -0.19, 0.055], [0.9, 1.25, 0.8]),
    ball(0.105, SKIN, [0, -0.36, 0], [1, 1.3, 1]),
    cylinder(0.083, 0.088, 0.08, TRIM, [0, -0.47, 0]),
    cylinder(0.086, 0.089, 0.025, VEST, [0, -0.47, 0]),
    ...hand(-0.56, SKIN, 1.2, side),
  );
}

function createLeg(side) {
  return limb(
    [side * 0.16, 0.78, 0],
    cylinder(0.15, 0.175, 0.3, SHORTS, [0, -0.1, 0]),
    box([0.02, 0.29, 0.09], TRIM, [side * 0.163, -0.1, 0], 0.005),
    ball(0.12, SKIN, [0, -0.28, -0.015], [1, 1.2, 1.05]),
    ball(0.075, SHADE, [0, -0.4, -0.045], [1, 0.8, 0.8]),
    stretch(0.075, -0.4, -0.62, SKIN),
    ball(0.095, SKIN, [0, -0.5, 0.035], [0.95, 1.4, 0.9]),
    cylinder(0.083, 0.083, 0.09, TRIM, [0, -0.62, 0]),
    ...shoe(-0.7, 0xffc22e, TRIM, 0.33),
  );
}
