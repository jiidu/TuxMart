import { ball, box, capsule, group, merged, paint, turned } from '../primitives.js';
import { limb, mirrored, turnedShape } from './bodyParts.js';

const BLACK = paint(0x191a20, { roughness: 0.42 });
const WHITE = 0xfbf9f1;
const ORANGE = paint(0xf9a11b, { roughness: 0.45 });
const DARK_ORANGE = 0xd97a0c;
const HEAD_Y = 1.45;

const BACK = [
  [0.05, 0.16],
  [0.33, 0.24],
  [0.46, 0.52],
  [0.42, 0.86],
  [0.3, 1.14],
  [0.24, 1.3],
  [0.05, 1.42],
];

/** Tux, the Linux penguin created by Larry Ewing, modelled for this game. */
export function createTux() {
  const belly = [
    turnedShape(BACK, BLACK, [1, 1, 0.94]),
    ball(0.42, WHITE, [0, 0.66, -0.14], [1, 1.12, 0.9]),
    ball(0.3, WHITE, [0, 1.02, -0.13], [0.98, 1.1, 0.88]),
    turned(ball(0.17, BLACK, [0, 0.3, 0.44], [0.9, 0.35, 1.3]), [-0.45, 0, 0]),
  ];
  const head = [
    ball(0.29, BLACK, [0, HEAD_Y, 0], [1, 1.08, 1]),
    ball(0.2, WHITE, [0, HEAD_Y - 0.13, -0.13], [1.02, 0.72, 0.85]),
    ...mirrored((x) => [
      ball(0.105, WHITE, [x * 0.093, HEAD_Y + 0.07, -0.215], [0.88, 1.22, 0.72]),
      ball(0.05, 0x101014, [x * 0.072, HEAD_Y + 0.06, -0.286], [0.9, 1.2, 0.5]),
      ball(0.015, WHITE, [x * 0.072 + 0.018, HEAD_Y + 0.085, -0.31]),
      // Heavy eyelids give the calm look of the original.
      turned(ball(0.108, BLACK, [x * 0.097, HEAD_Y + 0.165, -0.2], [0.92, 0.5, 0.78]), [
        0.25,
        0,
        x * -0.22,
      ]),
    ]),
  ];
  const beak = [
    ball(0.15, ORANGE, [0, HEAD_Y - 0.06, -0.3], [1.02, 0.46, 1.25]),
    ball(0.13, DARK_ORANGE, [0, HEAD_Y - 0.105, -0.28], [0.95, 0.4, 1.15]),
    ball(0.075, ORANGE, [0, HEAD_Y - 0.015, -0.29], [0.8, 0.6, 1.3]),
    ...mirrored((x) => [ball(0.011, 0x7a4306, [x * 0.032, HEAD_Y + 0.004, -0.385])]),
  ];
  const body = merged(group(...belly, ...head, ...beak));
  const legs = mirrored((x) => [createFoot(x)]);
  const arms = mirrored((x) => [createFlipper(x)]);
  return { object: group(body, ...legs, ...arms), body, legs, arms };
}

function createFoot(side) {
  const toes = [-1, 0, 1].map((toe) =>
    turned(capsule(0.055, 0.2, ORANGE, [toe * 0.095, -0.27, -0.2]), [Math.PI / 2, 0, toe * 0.32]),
  );
  return limb(
    [side * 0.2, 0.33, -0.05],
    ball(0.15, ORANGE, [0, -0.25, -0.02], [1, 0.5, 1.15]),
    box([0.24, 0.035, 0.24], ORANGE, [0, -0.29, -0.17], 0.015),
    ...toes,
  );
}

function createFlipper(side) {
  return limb(
    [side * 0.33, 1.13, 0],
    ball(0.12, BLACK, [side * 0.02, -0.05, 0], [0.75, 1, 1]),
    turned(ball(0.125, BLACK, [side * 0.05, -0.27, 0], [0.45, 2.1, 1.05]), [0, 0, side * 0.1]),
    turned(ball(0.08, BLACK, [side * 0.08, -0.5, -0.01], [0.42, 1.3, 0.9]), [0, 0, side * 0.2]),
  );
}
