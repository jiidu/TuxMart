import { ball, box, group, merged, turned } from './primitives.js';

const COLORS = { back: 0x17181d, front: 0xfaf8f0, beak: 0xf7a51c, eye: 0x101014 };
const HEAD_Y = 1.5;

/**
 * Tux, the Linux penguin created by Larry Ewing, modelled for this game. Has the same parts as the
 * other characters, so that it is animated the same way. Looks towards negative z.
 */
export function createPenguin() {
  const belly = [
    ball(0.42, COLORS.back, [0, 0.74, 0.02], [1, 1.32, 0.92]),
    ball(0.37, COLORS.front, [0, 0.7, -0.1], [0.94, 1.27, 0.86]),
    turned(box([0.26, 0.08, 0.3], COLORS.back, [0, 0.3, 0.4]), [0.5, 0, 0]),
  ];
  const head = [
    ball(0.31, COLORS.back, [0, HEAD_Y, 0], [1, 1.05, 0.98]),
    ...[-1, 1].flatMap((x) => [
      ball(0.115, COLORS.front, [x * 0.1, HEAD_Y + 0.07, -0.23], [0.85, 1.2, 0.7]),
      ball(0.05, COLORS.eye, [x * 0.08, HEAD_Y + 0.07, -0.305], [0.9, 1.2, 0.6]),
    ]),
    ball(0.15, COLORS.beak, [0, HEAD_Y - 0.07, -0.3], [1.05, 0.42, 1.15]),
    ball(0.12, COLORS.beak, [0, HEAD_Y - 0.13, -0.27], [1, 0.4, 1]),
  ];
  const body = merged(group(...belly, ...head));
  const legs = [-1, 1].map((x) => createFoot(x));
  const arms = [-1, 1].map((x) => createFlipper(x));
  return { object: group(body, ...legs, ...arms), body, legs, arms };
}

function createFoot(side) {
  const toes = [-1, 0, 1].map((toe) =>
    ball(0.085, COLORS.beak, [toe * 0.09, -0.27, -0.2 + Math.abs(toe) * 0.04], [0.8, 0.55, 1.3]),
  );
  const foot = merged(group(ball(0.16, COLORS.beak, [0, -0.26, -0.04], [1, 0.5, 1.2]), ...toes));
  foot.position.set(side * 0.21, 0.35, -0.04);
  return foot;
}

function createFlipper(side) {
  const flipper = merged(group(ball(0.13, COLORS.back, [side * 0.04, -0.3, 0], [0.5, 2.5, 1.1])));
  flipper.position.set(side * 0.4, 1.16, 0);
  return flipper;
}
