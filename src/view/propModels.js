import * as THREE from 'three';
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

const POWERUP_ICONS = {
  // A cup so strong that lightning strikes out of it.
  espresso: () => {
    const bolt = glow(0xffd52e, 0.9);
    return group(
      cylinder(0.36, 0.24, 0.46, 0xffffff, [0, -0.1, 0]),
      cylinder(0.32, 0.32, 0.03, 0x4a2814, [0, 0.13, 0]),
      ring(0.15, 0.05, 0xffffff, [0.4, -0.08, 0]),
      cylinder(0.5, 0.44, 0.06, 0xd8342c, [0, -0.36, 0]),
      turned(box([0.15, 0.36, 0.1], bolt, [0.06, 0.52, 0], 0), [0, 0, -0.5]),
      turned(box([0.15, 0.36, 0.1], bolt, [-0.04, 0.3, 0], 0), [0, 0, -0.5]),
      box([0.3, 0.09, 0.1], bolt, [0.01, 0.41, 0], 0),
    );
  },
  soap: ({ color }) => {
    const bubble = paint(0xe6fbff, { roughness: 0.05, transparent: true, opacity: 0.75 });
    return group(
      box([0.95, 0.34, 0.6], color, [0, -0.2, 0], 0.15),
      box([0.55, 0.05, 0.3], 0xffffff, [0, -0.02, 0], 0.02),
      ball(0.22, bubble, [0.25, 0.25, 0]),
      ball(0.15, bubble, [-0.15, 0.32, 0.1]),
      ball(0.1, bubble, [0.02, 0.6, 0]),
      ball(0.08, bubble, [-0.35, 0.55, 0]),
    );
  },
  // A horseshoe with bright tips and sparks between them.
  magnet: () => {
    const spark = glow(0xffe14d, 1.2);
    return group(
      ring(0.3, 0.13, 0xe0322f, [0, -0.15, 0], -Math.PI),
      ...[-0.3, 0.3].flatMap((x) => [
        cylinder(0.13, 0.13, 0.3, 0xe0322f, [x, 0, 0]),
        cylinder(0.135, 0.135, 0.2, 0xe8eef2, [x, 0.25, 0]),
      ]),
      ...[-0.3, 0, 0.3].map((x) =>
        turned(box([0.05, 0.22, 0.05], spark, [x * 1.2, 0.55, 0], 0), [0, 0, -x]),
      ),
    );
  },
  // Points up and to the side, with rings of noise coming out of it.
  horn: ({ color }) => {
    const noise = glow(0xffffff, 0.5);
    const waves = [0.55, 0.72].map((y, index) =>
      turned(ring(0.26 + index * 0.12, 0.03, noise, [0, y, 0]), [Math.PI / 2, 0, 0]),
    );
    return turned(
      group(
        cylinder(0.17, 0.17, 0.5, 0xd23b2f, [0, -0.42, 0]),
        cylinder(0.18, 0.18, 0.08, 0xffffff, [0, -0.3, 0]),
        cylinder(0.4, 0.08, 0.5, color, [0, 0.12, 0]),
        ...waves,
      ),
      [0, 0, -0.45],
    );
  },
};

export function createPowerupIcon(powerupId) {
  return POWERUP_ICONS[powerupId](POWERUPS[powerupId]);
}

/** A power-up floating in a beam of its own colour, so that everybody sees from afar what it is. */
export class PowerupModel {
  constructor() {
    this.stands = Object.entries(POWERUPS).map(([powerupId, { color }]) => {
      const icon = merged(createPowerupIcon(powerupId));
      icon.scale.setScalar(1.25);
      const stand = group(createStand(color), icon);
      return { powerupId, icon, stand };
    });
    this.object = group(...this.stands.map(({ stand }) => stand));
  }

  update({ powerupId, respawn }, time) {
    this.object.visible = respawn === 0;
    for (const { powerupId: id, icon, stand } of this.stands) {
      stand.visible = id === powerupId;
      icon.position.y = 1.15 + Math.sin(time * 3) * 0.12;
      icon.rotation.y = time * 1.5;
    }
  }
}

function createStand(color) {
  const height = 2.4;
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.62, height, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  beam.position.y = height / 2;
  const plate = merged(
    group(
      cylinder(0.72, 0.78, 0.08, 0xffffff, [0, 0.04, 0], 24),
      cylinder(0.6, 0.6, 0.02, glow(color, 0.7), [0, 0.09, 0], 24),
    ),
  );
  return group(plate, beam);
}
