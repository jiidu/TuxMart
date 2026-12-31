import * as THREE from 'three';
import {
  ball,
  box,
  capsule,
  cylinder,
  glow,
  group,
  merged,
  paint,
  ring,
  turned,
} from '../primitives.js';
import { face, limb, mirrored, stretch, turnedShape } from './bodyParts.js';

const SUIT = paint(0xf4f5f7, { roughness: 0.55 });
const GREY = 0xa9b1bd;
const DARK = 0x2a3040;
const RED = 0xe23d2e;
const BLUE = 0x2563c9;
const SKIN = 0xf0c09a;
const HAIR = 0xb5561f;
const HEAD_Y = 1.62;
const GLASS = paint(0xbfe4ff, {
  roughness: 0.03,
  metalness: 0.1,
  transparent: true,
  opacity: 0.24,
  depthWrite: false,
});

const TORSO = [
  [0.2, 0.68],
  [0.29, 0.78],
  [0.31, 0.98],
  [0.33, 1.16],
  [0.27, 1.3],
  [0.14, 1.36],
];

/** Ricky Rocket, an astronaut who never takes his jet pack off. */
export function createRicky() {
  const torso = [
    turnedShape(TORSO, SUIT, [1, 1, 0.82]),
    cylinder(0.302, 0.302, 0.07, DARK, [0, 0.82, 0], 28),
    box([0.1, 0.09, 0.05], 0xd9b23c, [0, 0.82, -0.25]),
    turned(ring(0.2, 0.045, GREY, [0, 1.35, 0]), [Math.PI / 2, 0, 0]),
    ...mirrored((x) => [
      turned(capsule(0.022, 0.42, RED, [x * 0.2, 1.08, -0.225]), [0.05, 0, x * -0.12]),
    ]),
    box([0.27, 0.19, 0.08], DARK, [0, 1.07, -0.27], 0.03),
    box([0.12, 0.07, 0.02], glow(0x59d9ff, 1.2), [-0.05, 1.1, -0.315], 0.008),
    ...[RED, 0xffc22e, 0x3ecf7a].map((color, index) =>
      ball(0.018, glow(color, 1), [-0.09 + index * 0.05, 1.02, -0.312]),
    ),
    turned(cylinder(0.03, 0.03, 0.03, 0xffc22e, [0.085, 1.07, -0.315]), [Math.PI / 2, 0, 0]),
    // A curved hose from the chest pack to the tanks.
    turned(ring(0.25, 0.022, GREY, [0.13, 1.03, -0.02], Math.PI), [0, Math.PI / 2, 0]),
  ];
  const head = [
    ball(0.235, SKIN, [0, HEAD_Y, 0], [1, 1.05, 1]),
    ...face({ y: HEAD_Y, skin: SKIN, brow: HAIR, iris: 0x2f77c9, lips: 0x9c3f35, smile: 0.09 }),
    ball(0.24, HAIR, [0, HEAD_Y + 0.07, 0.035], [1.02, 0.95, 1]),
    ...[-0.1, 0, 0.1].map((x, index) =>
      turned(
        ball(0.09, HAIR, [x, HEAD_Y + 0.24 + index * 0.012, -0.12], [0.9, 0.7, 1.3]),
        [0.5, 0, -0.3],
      ),
    ),
    ...createHelmet(),
  ];
  const headGroup = group(...head);
  headGroup.scale.setScalar(1.12);
  headGroup.position.y = -0.17;
  const body = merged(group(...torso, ...createJetPack(), headGroup));
  // Sunlight falls through the helmet.
  body.children
    .filter(({ material }) => material === GLASS)
    .forEach((part) => {
      part.castShadow = false;
      part.receiveShadow = false;
    });
  const legs = mirrored((x) => [createLeg(x)]);
  const arms = mirrored((x) => [createArm(x)]);
  return { object: group(body, ...legs, ...arms), body, legs, arms };
}

function createHelmet() {
  const shell = ball(0.375, SUIT, [0, HEAD_Y + 0.02, 0]);
  // Only the back of the helmet is solid.
  shell.geometry = new THREE.SphereGeometry(0.375, 28, 20, Math.PI * 0.08, Math.PI * 0.84);
  shell.material = paint(0xf4f5f7, { roughness: 0.4, side: THREE.DoubleSide });
  return [
    shell,
    ball(0.37, GLASS, [0, HEAD_Y + 0.02, 0]),
    turned(ring(0.27, 0.035, GREY, [0, HEAD_Y - 0.24, 0]), [Math.PI / 2, 0, 0]),
    ...mirrored((x) => [
      turned(cylinder(0.095, 0.11, 0.07, RED, [x * 0.375, HEAD_Y, 0.02]), [0, 0, Math.PI / 2]),
      turned(cylinder(0.05, 0.05, 0.09, GREY, [x * 0.385, HEAD_Y, 0.02]), [0, 0, Math.PI / 2]),
    ]),
    cylinder(0.012, 0.012, 0.28, GREY, [0.39, HEAD_Y + 0.18, 0.02], 8),
    ball(0.032, glow(RED, 1.6), [0.39, HEAD_Y + 0.33, 0.02]),
  ];
}

function createJetPack() {
  return [
    box([0.42, 0.5, 0.17], GREY, [0, 1.08, 0.31], 0.05),
    box([0.2, 0.22, 0.03], BLUE, [0, 1.14, 0.4], 0.02),
    turned(cylinder(0.05, 0.05, 0.02, 0xffffff, [0, 1.14, 0.42], 5), [Math.PI / 2, 0, 0]),
    ...mirrored((x) => [
      capsule(0.095, 0.55, SUIT, [x * 0.26, 1.1, 0.35]),
      cylinder(0.098, 0.098, 0.05, RED, [x * 0.26, 1.24, 0.35]),
      cylinder(0.05, 0.1, 0.13, DARK, [x * 0.26, 0.77, 0.35]),
      ball(0.065, glow(0xff9a2e, 1.8), [x * 0.26, 0.7, 0.35], [1, 1.2, 1]),
    ]),
  ];
}

function createArm(side) {
  return limb(
    [side * 0.33, 1.24, 0],
    ball(0.13, SUIT, [0, -0.02, 0]),
    stretch(0.098, -0.02, -0.26, SUIT),
    cylinder(0.103, 0.103, 0.045, BLUE, [0, -0.14, 0]),
    turned(ring(0.088, 0.02, GREY, [0, -0.27, 0]), [Math.PI / 2, 0, 0]),
    stretch(0.088, -0.28, -0.44, SUIT),
    cylinder(0.095, 0.095, 0.05, RED, [0, -0.44, 0]),
    ball(0.1, DARK, [0, -0.53, -0.01], [0.9, 1, 1.05]),
    ball(0.04, DARK, [-side * 0.075, -0.51, -0.05], [0.8, 1.4, 0.8]),
  );
}

function createLeg(side) {
  return limb(
    [side * 0.15, 0.76, 0],
    stretch(0.125, 0, -0.3, SUIT),
    turned(ring(0.105, 0.022, GREY, [0, -0.32, 0]), [Math.PI / 2, 0, 0]),
    box([0.14, 0.12, 0.05], GREY, [0, -0.32, -0.11], 0.025),
    stretch(0.11, -0.34, -0.54, SUIT),
    cylinder(0.12, 0.125, 0.05, RED, [0, -0.54, 0]),
    ball(0.13, GREY, [0, -0.63, -0.05], [0.95, 0.8, 1.45]),
    box([0.23, 0.07, 0.38], DARK, [0, -0.71, -0.05], 0.03),
  );
}
