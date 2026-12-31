import * as THREE from 'three';
import { texts } from '../i18n/index.js';
import {
  ball,
  box,
  cylinder,
  glow,
  group,
  merged,
  paint,
  ring,
  sign,
  turned,
} from './primitives.js';

const TUBE_RADIUS = 1.15;
// The tube ends above the heads, so that people can walk under it.
const MOUTH_HEIGHT = 2.7;
const HOOP_SPACING = 4;
const VACUUM_COLOR = 0xe0453a;
const ARM = { rest: -0.12, thrown: 1.25, returnSeconds: 1.4 };

/** The visible parts of a ride. Both kinds have object, launch() and update(dt). */
export function createRideModel(ride) {
  return ride.kind === 'vacuum' ? new VacuumModel(ride) : new CatapultModel(ride);
}

/** A glass pipe of the central vacuum cleaner, with a nozzle at the start. */
class VacuumModel {
  constructor({ start, end, corners }) {
    const glass = new THREE.MeshStandardMaterial({
      color: 0xbfe8f5,
      transparent: true,
      opacity: 0.28,
      roughness: 0.05,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const points = corners.map(({ x, z, height }) => new THREE.Vector3(x, height, z));
    points[0].y += MOUTH_HEIGHT;
    points[3].y += MOUTH_HEIGHT;
    const pipes = points.slice(1).map((point, index) => createPipe(points[index], point, glass));
    const elbows = points.slice(1, 3).map((point) => ball(TUBE_RADIUS, glass, point.toArray()));
    const hoops = points.slice(1).flatMap((point, index) => createHoops(points[index], point));
    this.swirl = createSwirl(start);
    this.object = group(
      merged(group(...hoops, createMouth(start), createMouth(end))),
      ...pipes,
      ...elbows,
      this.swirl,
      createVacuumSign(start),
    );
    [...pipes, ...elbows].forEach((part) => (part.castShadow = false));
  }

  launch() {}

  update(dt) {
    this.swirl.rotation.y -= dt * 5;
  }
}

/** Points along a pipe are described by turning the y axis of a cylinder towards its end. */
function alignWithPipe(object, from, to) {
  const direction = to.clone().sub(from).normalize();
  object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
  return object;
}

function createPipe(from, to, material) {
  const geometry = new THREE.CylinderGeometry(
    TUBE_RADIUS,
    TUBE_RADIUS,
    from.distanceTo(to),
    18,
    1,
    true,
  );
  const pipe = new THREE.Mesh(geometry, material);
  pipe.position.copy(from).lerp(to, 0.5);
  return alignWithPipe(pipe, from, to);
}

function createHoops(from, to) {
  const count = Math.max(1, Math.floor(from.distanceTo(to) / HOOP_SPACING));
  return Array.from({ length: count + 1 }, (_, index) => {
    const position = from.clone().lerp(to, index / count);
    const hoop = turned(ring(TUBE_RADIUS, 0.07, VACUUM_COLOR), [Math.PI / 2, 0, 0]);
    const holder = group(hoop);
    holder.position.copy(position);
    return alignWithPipe(holder, from, to);
  });
}

function createMouth({ x, z, height }) {
  const mouth = cylinder(TUBE_RADIUS, TUBE_RADIUS * 1.35, 0.5, VACUUM_COLOR, [
    x,
    height + MOUTH_HEIGHT,
    z,
  ]);
  // Open at both ends, so that riders do not pass through a lid.
  mouth.geometry = new THREE.CylinderGeometry(TUBE_RADIUS, TUBE_RADIUS * 1.35, 0.5, 20, 1, true);
  mouth.material = paint(VACUUM_COLOR, { side: THREE.DoubleSide });
  return mouth;
}

/** Curved blades on the floor that turn under the nozzle. */
function createSwirl({ x, z, height }) {
  const air = glow(0x8fdcff, 0.8);
  const blades = [0, 1, 2].map((index) =>
    turned(ring(0.75, 0.05, air, [0, 0.08 + index * 0.02, 0], Math.PI * 0.5), [
      Math.PI / 2,
      0,
      (index / 3) * Math.PI * 2,
    ]),
  );
  const base = cylinder(1.15, 1.2, 0.05, 0x2b3140, [0, 0.03, 0], 28);
  const swirl = group(base, ...blades);
  swirl.position.set(x, height, z);
  return swirl;
}

function createVacuumSign({ x, z, height }) {
  const board = sign(texts().signs.vacuum, {
    width: 3.4,
    height: 0.55,
    background: '#e0453a',
    color: '#ffffff',
  });
  board.position.set(x, height + MOUTH_HEIGHT + 0.65, z + TUBE_RADIUS + 0.12);
  return board;
}

/** A sprung plate that swings up, and a painted target where the racer comes down. */
class CatapultModel {
  constructor({ start, end, heading }) {
    this.angle = ARM.rest;
    this.arm = createArm();
    const base = merged(
      group(
        cylinder(1.2, 1.25, 0.06, 0x2b3140, [0, 0.03, 0], 28),
        ...[-1, 1].map((x) => box([0.16, 0.5, 0.5], 0x8a5a3a, [x * 0.95, 0.28, -0.95])),
        turned(cylinder(0.07, 0.07, 2, 0x8a939c, [0, 0.4, -0.95]), [0, 0, Math.PI / 2]),
      ),
    );
    const machine = group(base, this.arm);
    machine.position.set(start.x, start.height, start.z);
    machine.rotation.y = heading;
    this.object = group(machine, createTarget(end));
    this.update(0);
  }

  launch() {
    this.angle = ARM.thrown;
  }

  update(dt) {
    const step = ((ARM.thrown - ARM.rest) / ARM.returnSeconds) * dt;
    this.angle = Math.max(ARM.rest, this.angle - step);
    this.arm.rotation.x = -this.angle;
  }
}

/** Hinged at its front edge, so its origin is on the axle. */
function createArm() {
  const arm = merged(
    group(
      box([1.5, 0.1, 1.7], 0xffc22e, [0, 0, 0.9]),
      ...[0.45, 0.95, 1.45].map((z) => box([0.9, 0.04, 0.16], 0xd23b2f, [0, 0.06, z])),
      box([1.5, 0.22, 0.08], 0xd23b2f, [0, 0.1, 1.72]),
    ),
  );
  arm.position.set(0, 0.4, -0.95);
  return arm;
}

function createTarget({ x, z, height }) {
  const discs = [
    [1.15, 0xd23b2f],
    [0.8, 0xffffff],
    [0.42, 0xd23b2f],
  ].map(([radius, color], index) =>
    cylinder(radius, radius, 0.02, color, [0, 0.02 + index * 0.012, 0], 28),
  );
  const target = merged(group(...discs));
  target.position.set(x, height, z);
  return target;
}
