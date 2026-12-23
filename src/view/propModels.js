import { POWERUPS } from '../data/powerups.js';
import { ball, box, cylinder, glow, group, merged, paint, ring, turned } from './primitives.js';

export function createRobot() {
  return merged(
    group(
      box([1.5, 0.4, 1.5], 0xf28c28, [0, 0.35, 0], 0.12),
      box([1.56, 0.1, 1.56], 0x23262b, [0, 0.2, 0]),
      box([0.9, 1, 0.6], 0x39405c, [0, 1.05, 0.3], 0.08),
      box([0.66, 0.24, 0.04], glow(0x5de8ff, 2), [0, 1.3, -0.02]),
      ...[-1, 1].map((x) => ball(0.12, glow(0xfff2b0, 3), [x * 0.5, 0.4, -0.74])),
      cylinder(0.13, 0.13, 0.18, glow(0xff5a3c, 2.5), [0, 1.65, 0.3]),
    ),
  );
}

export function createPuddle() {
  const foam = paint(0x9be7f5, { roughness: 0.05, transparent: true, opacity: 0.75 });
  const bubbles = [0, 1, 2, 3, 4].map((index) => {
    const angle = index * 2.4;
    return ball(0.12, foam, [Math.cos(angle) * 0.6, 0.08, Math.sin(angle) * 0.6]);
  });
  return merged(group(cylinder(1, 1.05, 0.04, foam, [0, 0.04, 0]), ...bubbles));
}

/** The floating box that hides a random power-up. */
export function createPowerupBox() {
  return merged(
    group(
      box([0.75, 0.75, 0.75], 0xf7f0dc, [0, 0, 0], 0.1),
      box([0.79, 0.16, 0.79], 0xff5a3c),
      box([0.16, 0.79, 0.79], 0xff5a3c),
      ...[-1, 1].map((x) =>
        turned(ring(0.16, 0.05, 0xff5a3c, [x * 0.15, 0.48, 0]), [0, 0, x * 0.5]),
      ),
    ),
  );
}

const POWERUP_ICONS = {
  espresso: ({ color }) =>
    group(
      cylinder(0.32, 0.22, 0.42, 0xffffff),
      cylinder(0.28, 0.28, 0.03, color, [0, 0.21, 0]),
      ring(0.14, 0.045, 0xffffff, [0.36, 0.02, 0]),
      cylinder(0.45, 0.4, 0.05, 0xffffff, [0, -0.25, 0]),
    ),
  soap: ({ color }) =>
    group(
      box([0.8, 0.32, 0.5], color, [0, -0.1, 0], 0.14),
      ball(0.15, 0xe6fbff, [0.2, 0.22, 0]),
      ball(0.1, 0xe6fbff, [-0.05, 0.3, 0.05]),
      ball(0.07, 0xe6fbff, [0.36, 0.42, 0]),
    ),
  grabber: ({ color }) =>
    turned(
      group(
        cylinder(0.05, 0.05, 0.6, 0x8a939c, [0, -0.2, 0]),
        ring(0.22, 0.06, color, [0, 0.28, 0], Math.PI * 1.5),
        box([0.24, 0.12, 0.12], color, [0, -0.5, 0]),
      ),
      [0, 0, -0.6],
    ),
  horn: ({ color }) =>
    turned(
      group(
        cylinder(0.12, 0.12, 0.45, 0xd23b2f, [0, -0.25, 0]),
        cylinder(0.32, 0.06, 0.45, color, [0, 0.22, 0]),
      ),
      [0, 0, -0.5],
    ),
};

export function createPowerupIcon(powerupId) {
  return POWERUP_ICONS[powerupId](POWERUPS[powerupId]);
}
