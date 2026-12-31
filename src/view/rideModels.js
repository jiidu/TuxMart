import * as THREE from 'three';
import { TEXTS } from '../data/texts.js';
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
const HATCH = {
  size: 2.1,
  openAngle: 1.9,
  closingSeconds: 1.6,
  frameWidth: 0.22,
  stripes: 9,
};

/** The visible parts of a ride. Both kinds have object, launch() and update(dt). */
export function createRideModel(ride) {
  return ride.kind === 'vacuum' ? new VacuumModel(ride) : new TrapdoorModel(ride);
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
  const board = sign(TEXTS.signs.vacuum, {
    width: 3.4,
    height: 0.55,
    background: '#e0453a',
    color: '#ffffff',
  });
  board.position.set(x, height + MOUTH_HEIGHT + 0.65, z + TUBE_RADIUS + 0.12);
  return board;
}

/**
 * Closed, it is a steel hatch in the floor with a striped frame. When somebody steps on it, two flaps fly open and a
 * spring pops up.
 */
class TrapdoorModel {
  constructor({ start, heading }) {
    this.openness = 0;
    this.flaps = [-1, 1].map((side) => createFlap(side));
    this.spring = createSpring();
    const pit = box([HATCH.size, 0.02, HATCH.size], 0x14161c, [0, 0.02, 0], 0);
    this.works = group(pit, this.spring);
    this.object = group(createFrame(), this.works, ...this.flaps);
    this.object.position.set(start.x, start.height, start.z);
    this.object.rotation.y = heading;
    this.update(0);
  }

  launch() {
    this.openness = 1;
  }

  update(dt) {
    this.openness = Math.max(0, this.openness - dt / HATCH.closingSeconds);
    this.works.visible = this.openness > 0;
    // Stays wide open for a moment before it closes.
    const share = Math.min(1, this.openness * 1.6);
    this.flaps.forEach((flap, index) => {
      flap.rotation.z = (index === 0 ? 1 : -1) * share * HATCH.openAngle;
    });
    this.spring.scale.y = Math.max(0.05, share);
  }
}

/** Yellow and black warning stripes around the flaps. They lie flat on the floor. */
function createFrame() {
  const { size, frameWidth, stripes } = HATCH;
  const middle = (size + frameWidth) / 2;
  const length = (size + frameWidth * 2) / stripes;
  const pieces = Array.from({ length: stripes }, (_, index) => {
    const along = (index - (stripes - 1) / 2) * length;
    const color = index % 2 === 0 ? 0xffc22e : 0x22262b;
    return [-middle, middle].flatMap((across) => [
      box([length, 0.03, frameWidth], color, [along, 0.015, across], 0),
      box([frameWidth, 0.028, length], color, [across, 0.014, along], 0),
    ]);
  });
  const frame = merged(group(...pieces.flat()));
  frame.children.forEach((part) => (part.castShadow = false));
  return frame;
}

/** Hinged at its outer edge, so its origin is there. */
function createFlap(side) {
  const width = HATCH.size / 2;
  const flap = group(box([width, 0.07, HATCH.size], 0x9aa5ae, [(-side * width) / 2, 0.04, 0], 0));
  flap.position.x = side * width;
  return flap;
}

function createSpring() {
  const coils = [0.15, 0.4, 0.65, 0.9].map((y) =>
    turned(ring(0.38, 0.05, 0x8a939c, [0, y, 0]), [Math.PI / 2, 0, 0]),
  );
  return merged(group(...coils, cylinder(0.6, 0.6, 0.1, 0xd23b2f, [0, 1.1, 0], 24)));
}
