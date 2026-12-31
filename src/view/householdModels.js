import { ball, box, capsule, cylinder, glow, group, paint, ring, turned } from './primitives.js';

const STEEL = paint(0xc3ccd4, { metalness: 0.7, roughness: 0.3 });
const WHITE = 0xfbfaf5;
const DARK = 0x23262b;

/** Places copies evenly on a circle around the y axis. */
function around(count, radius, build) {
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2;
    return build(Math.cos(angle) * radius, Math.sin(angle) * radius, angle);
  });
}

// The models that are not food; the rest are in productModels.js.
export const HOUSEHOLD_BUILDERS = {
  toothpaste: () =>
    turned(
      group(
        box([0.34, 0.06, 0.12], 0x2f8fd8, [0, -0.46, 0]),
        turned(cylinder(0.13, 0.17, 0.7, WHITE, [0, -0.1, 0]), [0, 0, 0]),
        cylinder(0.155, 0.165, 0.24, 0x2f8fd8, [0, -0.12, 0]),
        cylinder(0.08, 0.1, 0.14, 0xe8403a, [0, 0.31, 0]),
        ball(0.07, 0x7fe0d0, [0, 0.42, 0], [1, 1.3, 1]),
      ),
      [0, 0, 0.35],
    ),
  shampoo: () =>
    group(
      box([0.44, 0.62, 0.26], 0xb14fc4, [0, -0.16, 0], 0.1),
      box([0.34, 0.3, 0.28], 0xffe9f6, [0, -0.16, 0], 0.03),
      cylinder(0.07, 0.07, 0.12, WHITE, [0, 0.2, 0]),
      cylinder(0.025, 0.025, 0.16, WHITE, [0, 0.31, 0]),
      box([0.12, 0.07, 0.3], WHITE, [0, 0.41, 0.07]),
    ),
  lightbulb: () =>
    group(
      ball(0.33, glow(0xffe88a, 0.7), [0, 0.14, 0], [1, 1.05, 1]),
      cylinder(0.2, 0.14, 0.2, glow(0xffe88a, 0.7), [0, -0.18, 0]),
      ...[-0.3, -0.37, -0.44].map((y) => cylinder(0.145, 0.145, 0.045, STEEL, [0, y, 0])),
      cylinder(0.07, 0.03, 0.06, DARK, [0, -0.5, 0]),
    ),
  duck: () =>
    group(
      ball(0.38, 0xffd22e, [-0.06, -0.18, 0], [1.1, 0.75, 0.85]),
      turned(ball(0.15, 0xffd22e, [-0.44, -0.02, 0], [1, 0.7, 0.8]), [0, 0, -0.6]),
      ball(0.24, 0xffd22e, [0.18, 0.22, 0]),
      ball(0.13, 0xf47b20, [0.42, 0.18, 0], [1.1, 0.42, 1]),
      ...[-1, 1].flatMap((z) => [
        ball(0.045, DARK, [0.33, 0.3, z * 0.14]),
        ball(0.2, 0xf5b81c, [-0.12, -0.14, z * 0.27], [1.1, 0.6, 0.4]),
      ]),
    ),
  cactus: () =>
    group(
      cylinder(0.28, 0.2, 0.32, 0xc8643a, [0, -0.34, 0]),
      cylinder(0.31, 0.31, 0.08, 0xd97b4e, [0, -0.18, 0]),
      capsule(0.16, 0.46, 0x4c9a4a, [0, 0.12, 0]),
      ...[-1, 1].flatMap((x) => [
        turned(capsule(0.075, 0.14, 0x4c9a4a, [x * 0.22, 0.06 + x * 0.07, 0]), [0, 0, Math.PI / 2]),
        capsule(0.075, 0.16, 0x4c9a4a, [x * 0.33, 0.16 + x * 0.07, 0]),
      ]),
      ...[-0.05, 0.12, 0.29].flatMap((y) =>
        around(6, 0.16, (x, z) => ball(0.018, 0xf7f3d0, [x, y, z])),
      ),
      ball(0.09, 0xf06fa5, [0.03, 0.52, 0], [1.2, 0.7, 1.2]),
    ),
  alarmclock: () =>
    group(
      turned(cylinder(0.36, 0.36, 0.2, 0xe0403a), [Math.PI / 2, 0, 0]),
      turned(cylinder(0.3, 0.3, 0.22, WHITE), [Math.PI / 2, 0, 0]),
      box([0.035, 0.2, 0.02], DARK, [0, 0.08, 0.12]),
      turned(box([0.035, 0.15, 0.02], DARK, [0.06, -0.03, 0.12]), [0, 0, 1.1]),
      ...[-1, 1].flatMap((x) => [
        turned(ball(0.15, STEEL, [x * 0.24, 0.36, 0], [1, 0.65, 1]), [0, 0, x * -0.6]),
        turned(cylinder(0.03, 0.03, 0.2, STEEL, [x * 0.24, -0.38, 0]), [0, 0, x * 0.5]),
      ]),
      cylinder(0.03, 0.05, 0.16, STEEL, [0, 0.42, 0]),
    ),
  sock: () =>
    group(
      cylinder(0.18, 0.17, 0.55, 0x3a6fd0, [-0.12, 0.12, 0]),
      ...[0.02, 0.18].map((y) => cylinder(0.183, 0.18, 0.07, 0xffc22e, [-0.12, y, 0])),
      cylinder(0.2, 0.2, 0.12, WHITE, [-0.12, 0.38, 0]),
      ball(0.19, WHITE, [-0.12, -0.2, 0]),
      turned(capsule(0.16, 0.26, 0x3a6fd0, [0.1, -0.25, 0]), [0, 0, Math.PI / 2 - 0.12]),
      ball(0.165, WHITE, [0.27, -0.27, 0]),
    ),
  hammer: () =>
    turned(
      group(
        cylinder(0.055, 0.075, 0.85, 0xc98d4e, [0, -0.12, 0]),
        cylinder(0.08, 0.085, 0.3, 0xe0403a, [0, -0.4, 0]),
        box([0.3, 0.17, 0.17], STEEL, [0.08, 0.34, 0]),
        turned(cylinder(0.12, 0.12, 0.12, STEEL, [0.27, 0.34, 0]), [0, 0, Math.PI / 2]),
        turned(box([0.3, 0.06, 0.15], STEEL, [-0.18, 0.32, 0]), [0, 0, 0.35]),
      ),
      [0, 0, -0.45],
    ),
  battery: () =>
    group(
      cylinder(0.24, 0.24, 0.55, 0x25272e, [0, -0.14, 0]),
      cylinder(0.242, 0.242, 0.24, 0xd98a3d, [0, 0.25, 0]),
      cylinder(0.09, 0.09, 0.1, STEEL, [0, 0.41, 0]),
      box([0.16, 0.045, 0.02], WHITE, [0, 0.25, 0.24], 0.005),
      box([0.045, 0.16, 0.02], WHITE, [0, 0.25, 0.24], 0.005),
      box([0.16, 0.045, 0.02], WHITE, [0, -0.2, 0.24], 0.005),
    ),
  teapot: () =>
    group(
      ball(0.36, 0x3f8fb8, [0, -0.08, 0], [1, 0.85, 1]),
      cylinder(0.2, 0.22, 0.05, WHITE, [0, 0.21, 0]),
      ball(0.19, 0x3f8fb8, [0, 0.22, 0], [1, 0.5, 1]),
      ball(0.06, WHITE, [0, 0.35, 0]),
      turned(cylinder(0.045, 0.09, 0.38, 0x3f8fb8, [0.42, 0.02, 0]), [0, 0, -0.75]),
      ring(0.18, 0.04, WHITE, [-0.4, -0.04, 0]),
      ...around(7, 0.33, (x, z) => ball(0.055, 0xffd9e4, [x, -0.02, z])),
    ),
  floppy: () =>
    group(
      box([0.82, 0.84, 0.1], 0x2f5fc4),
      box([0.42, 0.26, 0.12], STEEL, [0.04, 0.29, 0], 0.01),
      box([0.1, 0.18, 0.13], 0x2f5fc4, [0.13, 0.29, 0], 0.01),
      box([0.62, 0.4, 0.12], WHITE, [0, -0.2, 0], 0.01),
      ...[-0.1, -0.2, -0.3].map((y) => box([0.5, 0.025, 0.13], 0xe0403a, [0, y, 0], 0.005)),
    ),
  joystick: () =>
    group(
      box([0.72, 0.2, 0.62], DARK, [0, -0.34, 0], 0.07),
      ball(0.15, 0x4a4f5c, [0, -0.22, 0], [1, 0.6, 1]),
      turned(cylinder(0.05, 0.06, 0.5, 0x4a4f5c, [0.04, 0.05, 0]), [0, 0, -0.15]),
      ball(0.15, 0xe0302a, [0.09, 0.36, 0]),
      cylinder(0.075, 0.075, 0.08, 0xffc22e, [-0.24, -0.22, 0.18]),
      cylinder(0.075, 0.075, 0.08, 0x3ecf7a, [0.24, -0.22, 0.18]),
    ),
  plunger: () =>
    group(
      cylinder(0.045, 0.045, 0.75, 0xd9a865, [0, 0.12, 0]),
      ball(0.06, 0xd9a865, [0, 0.5, 0]),
      cylinder(0.1, 0.16, 0.1, 0xc23a28, [0, -0.2, 0]),
      ball(0.3, 0xc23a28, [0, -0.36, 0], [1, 0.62, 1]),
      cylinder(0.31, 0.29, 0.06, 0x9c2a1c, [0, -0.44, 0]),
    ),
  umbrella: () =>
    group(
      turned(cylinder(0.015, 0.6, 0.3, 0xe8406a, [0, 0.28, 0], 8), [0, 0, 0]),
      ...around(8, 0.56, (x, z) => ball(0.03, WHITE, [x, 0.12, z])),
      cylinder(0.022, 0.022, 0.85, STEEL, [0, -0.02, 0]),
      ball(0.03, STEEL, [0, 0.46, 0]),
      turned(ring(0.09, 0.03, 0x7a4a28, [0.09, -0.44, 0], Math.PI), [0, 0, Math.PI]),
    ),
};
