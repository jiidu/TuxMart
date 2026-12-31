import { ball, box, capsule, cylinder, group, merged, paint, ring, turned } from '../primitives.js';
import { face, hand, limb, mirrored, shoe, stretch, turnedShape } from './bodyParts.js';

const SKIN = 0xf2c7a8;
const HAIR = 0x8a8f9c;
const CARDIGAN = 0x1f7a5c;
const CARDIGAN_EDGE = 0x155a43;
const BLOUSE = 0xfdf3e3;
const SKIRT = 0x7b2f55;
const LEATHER = 0x8a5227;
const PEARL = paint(0xfffaf0, { roughness: 0.2 });
const HEAD_Y = 1.6;

const SKIRT_PROFILE = [
  [0.33, 0.4],
  [0.32, 0.46],
  [0.29, 0.62],
  [0.25, 0.78],
  [0.19, 0.88],
];
const CARDIGAN_PROFILE = [
  [0.25, 0.76],
  [0.23, 0.86],
  [0.22, 0.98],
  [0.26, 1.14],
  [0.22, 1.27],
  [0.1, 1.33],
];

/** Birgitta Book, a teacher who marks the race as well as the homework. */
export function createBirgitta() {
  const outfit = [
    turnedShape(SKIRT_PROFILE, SKIRT, [1, 1, 0.9]),
    turned(ring(0.325, 0.014, 0xd9a7bf, [0, 0.43, 0]), [Math.PI / 2, 0, 0]),
    turnedShape(CARDIGAN_PROFILE, CARDIGAN, [1, 1, 0.84]),
    ball(0.15, BLOUSE, [0, 1.12, -0.13], [0.7, 1.35, 0.72]),
    ...mirrored((x) => [
      turned(capsule(0.014, 0.4, CARDIGAN_EDGE, [x * 0.085, 1.0, -0.187]), [-0.08, 0, x * -0.13]),
      turned(box([0.13, 0.02, 0.1], BLOUSE, [x * 0.075, 1.29, -0.12], 0.008), [0.7, x * 0.4, 0]),
    ]),
    ...[0.82, 0.9, 0.98].map((y) => ball(0.017, 0xe0b94a, [0.03, y, -0.215])),
    cylinder(0.075, 0.09, 0.14, SKIN, [0, 1.34, 0]),
    ...createNecklace(),
    ...createSatchel(),
  ];
  const head = [
    ball(0.232, SKIN, [0, HEAD_Y, 0], [0.97, 1.08, 1]),
    ...face({
      y: HEAD_Y,
      skin: SKIN,
      brow: 0x6d717d,
      iris: 0x6b4a2b,
      lips: 0xc22f4a,
      browTilt: -0.15,
    }),
    ...mirrored((x) => [
      ball(0.04, 0xf0a090, [x * 0.14, HEAD_Y - 0.055, -0.175], [1, 0.7, 0.4]),
      ring(0.073, 0.0095, 0x8c1f3a, [x * 0.09, HEAD_Y + 0.032, -0.262]),
      turned(box([0.012, 0.014, 0.25], 0x8c1f3a, [x * 0.2, HEAD_Y + 0.045, -0.14], 0.004), [
        0,
        x * 0.29,
        0,
      ]),
      ball(0.022, PEARL, [x * 0.238, HEAD_Y - 0.065, 0]),
      ball(0.13, HAIR, [x * 0.13, HEAD_Y + 0.17, -0.09], [1.1, 0.75, 1.05]),
    ]),
    box([0.04, 0.012, 0.012], 0x8c1f3a, [0, HEAD_Y + 0.04, -0.27], 0.004),
    ball(0.245, HAIR, [0, HEAD_Y + 0.065, 0.045], [1.02, 1, 1]),
    ball(0.135, HAIR, [0, HEAD_Y + 0.31, 0.08], [1, 0.9, 1]),
    turned(ring(0.095, 0.024, HAIR, [0, HEAD_Y + 0.25, 0.075]), [Math.PI / 2, 0, 0]),
    ...createPencil(),
  ];
  const headGroup = group(...head);
  headGroup.scale.setScalar(1.2);
  headGroup.position.y = -0.28;
  const body = merged(group(...outfit, headGroup));
  const legs = mirrored((x) => [createLeg(x)]);
  const arms = mirrored((x) => [createArm(x)]);
  return { object: group(body, ...legs, ...arms), body, legs, arms };
}

/** Tucked through the bun, where every teacher keeps one. */
function createPencil() {
  const pencil = group(
    cylinder(0.016, 0.016, 0.36, 0xffc22e, [0, 0, 0], 6),
    cylinder(0.017, 0.017, 0.04, 0xf08a9c, [0, 0.2, 0], 8),
    cylinder(0.016, 0.003, 0.05, 0xf3dcb8, [0, -0.205, 0], 6),
  );
  pencil.position.set(0, HEAD_Y + 0.32, 0.08);
  pencil.rotation.set(0.2, 0, 1.15);
  return [pencil];
}

function createNecklace() {
  const beads = 13;
  return Array.from({ length: beads }, (_, index) => {
    const angle = (index / (beads - 1) - 0.5) * Math.PI * 0.95;
    const drop = Math.cos(angle) * 0.075;
    return ball(0.017, PEARL, [Math.sin(angle) * 0.12, 1.3 - drop, -0.06 - Math.cos(angle) * 0.14]);
  });
}

/** A school bag on the back with books sticking out, which is the side the camera sees. */
function createSatchel() {
  const books = [0xe23d2e, 0x2563c9, 0xffc22e].flatMap((color, index) => {
    const x = -0.11 + index * 0.105;
    const height = 0.3 + (index % 2) * 0.05;
    return [
      box([0.08, height, 0.13], color, [x, 1.13, 0.29], 0.01),
      box([0.06, height, 0.115], BLOUSE, [x, 1.137, 0.287], 0),
    ];
  });
  return [
    box([0.4, 0.34, 0.17], LEATHER, [0, 0.98, 0.29], 0.04),
    box([0.4, 0.19, 0.03], 0x6e3f1c, [0, 1.03, 0.385], 0.015),
    ...mirrored((x) => [
      box([0.035, 0.2, 0.02], 0x54300f, [x * 0.11, 0.98, 0.405], 0.005),
      box([0.055, 0.045, 0.02], 0xe0b94a, [x * 0.11, 0.92, 0.415], 0.008),
      turned(ring(0.17, 0.018, LEATHER, [x * 0.16, 1.12, 0.04], Math.PI), [0, Math.PI / 2, 0]),
    ]),
    ...books,
  ];
}

function createArm(side) {
  return limb(
    [side * 0.255, 1.23, 0],
    ball(0.09, CARDIGAN, [0, -0.02, 0]),
    stretch(0.07, -0.02, -0.26, CARDIGAN),
    stretch(0.062, -0.26, -0.42, CARDIGAN),
    cylinder(0.071, 0.073, 0.05, CARDIGAN_EDGE, [0, -0.44, 0]),
    cylinder(0.06, 0.066, 0.025, BLOUSE, [0, -0.475, 0]),
    ...hand(-0.53, SKIN, 0.85, side),
  );
}

function createLeg(side) {
  return limb(
    [side * 0.11, 0.76, 0],
    stretch(0.07, -0.1, -0.36, 0x5a4048),
    stretch(0.056, -0.36, -0.62, 0x5a4048),
    ball(0.07, 0x5a4048, [0, -0.46, 0.02], [0.9, 1.5, 0.9]),
    ...shoe(-0.69, 0x8c1f3a, 0x3a1420, 0.25),
    turned(capsule(0.012, 0.11, 0x8c1f3a, [0, -0.62, -0.055]), [0, 0, Math.PI / 2]),
    box([0.07, 0.08, 0.06], 0x3a1420, [0, -0.7, 0.07], 0.01),
  );
}
