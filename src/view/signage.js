import * as THREE from 'three';
import { DEPARTMENT_BY_ID, DEPARTMENTS } from '../data/departments.js';
import { TEXTS } from '../data/texts.js';
import { nextWaypoint } from '../sim/navigation.js';
import { box, canvasTexture, cylinder, group, merged, sign } from './primitives.js';
import { createProduct } from './productModels.js';

const WHITE = '#ffffff';
const POST = 0x4b5560;
const CHECKOUT_COLOR = 0x1f8f55;
const ROW = { width: 3, height: 0.5, spacing: 0.57, lowest: 1.2 };
const LANDMARK = { scale: 3.1, signHeight: 2.35, height: 4.6, turnsPerSecond: 0.06 };
// A landmark this close to the camera would fill the whole view.
const LANDMARK_HIDING_METRES = 5.5;
const SMALLEST_SIGNED_BLOCK = 3;

export function cssColorOf(color) {
  return `#${new THREE.Color(color).getHexString()}`;
}

/** A board that can be read from both sides. */
function createBoard(text, { width, height, color }) {
  const options = { width, height, background: cssColorOf(color), color: WHITE };
  const front = sign(text, options);
  front.position.z = 0.05;
  const back = sign(text, options);
  back.position.z = -0.05;
  back.rotation.y = Math.PI;
  return group(front, back, box([width + 0.06, height + 0.06, 0.08], color, [0, 0, 0], 0));
}

/**
 * A pillar that lists the other departments and the checkout. It turns towards whoever looks at it,
 * and so do its arrows: up means straight ahead.
 */
export class Signpost {
  constructor(floor, post) {
    const here = floor.departmentAt(post.column, post.row)?.id;
    const places = [
      ...DEPARTMENTS.filter(({ id }) => id !== here).map(({ id, color }) => ({
        name: TEXTS.departments[id],
        color,
        targets: floor.displaysIn(id).map(({ front }) => front),
      })),
      { name: TEXTS.signs.checkout, color: CHECKOUT_COLOR, targets: floor.finishTiles },
    ];
    this.rows = places.map(({ targets }, index) => {
      const arrow = createArrowDisc();
      const y = ROW.lowest + index * ROW.spacing;
      arrow.position.set(ROW.width / 2 - ROW.height / 2, y, 0.18);
      return { arrow, direction: directionFrom(floor, post, targets) };
    });
    this.boards = group(createDirectory(places), ...this.rows.map(({ arrow }) => arrow));
    const height = ROW.lowest + places.length * ROW.spacing;
    const stand = merged(
      group(
        cylinder(1, 1.1, 0.5, 0xf2ead8, [0, 0.25, 0], 24),
        cylinder(0.86, 0.86, 0.04, 0x4f8f3a, [0, 0.52, 0], 24),
        cylinder(0.07, 0.09, height, POST, [0, height / 2, 0], 10),
      ),
    );
    this.object = group(stand, this.boards);
    this.object.position.set(post.x, floor.heightAt(post.x, post.z), post.z);
  }

  /** Called for every camera before it draws. */
  prepareFor({ position }) {
    const turn = Math.atan2(
      position.x - this.object.position.x,
      position.z - this.object.position.z,
    );
    this.boards.rotation.y = turn;
    const ahead = { x: -Math.sin(turn), z: -Math.cos(turn) };
    const right = { x: Math.cos(turn), z: -Math.sin(turn) };
    for (const { arrow, direction } of this.rows) {
      const forwards = direction.x * ahead.x + direction.z * ahead.z;
      const sideways = direction.x * right.x + direction.z * right.z;
      arrow.rotation.z = -Math.atan2(sideways, forwards);
    }
  }
}

/** All the names on one board, the first one lowest. */
function createDirectory(places) {
  const height = places.length * ROW.spacing;
  const pixelsPerMetre = 110;
  const size = [ROW.width * pixelsPerMetre, height * pixelsPerMetre];
  const texture = canvasTexture(...size, (pen) => {
    pen.scale(pixelsPerMetre, pixelsPerMetre);
    pen.fillStyle = '#f7f3e8';
    pen.fillRect(0, 0, ROW.width, height);
    pen.textBaseline = 'middle';
    pen.font = '900 0.36px "Arial Narrow", Arial, sans-serif';
    places.forEach(({ name, color }, index) => {
      const top = height - (index + 1) * ROW.spacing + (ROW.spacing - ROW.height) / 2;
      pen.fillStyle = cssColorOf(color);
      pen.fillRect(0.04, top, ROW.width - 0.08, ROW.height);
      pen.fillStyle = WHITE;
      pen.fillText(name, 0.18, top + ROW.height * 0.54, ROW.width - 0.85);
    });
  });
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    emissive: 0xffffff,
    emissiveMap: texture,
    emissiveIntensity: 0.35,
  });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(ROW.width, height), material);
  board.position.set(0, ROW.lowest + (height - ROW.spacing) / 2, 0.15);
  return board;
}

let arrowMaterial = null;

/** A white disc with an arrow that points up until it is turned. */
function createArrowDisc() {
  arrowMaterial ??= new THREE.MeshBasicMaterial({
    map: canvasTexture(128, 128, (pen, size) => {
      pen.fillStyle = WHITE;
      pen.fillRect(0, 0, size, size);
      pen.fillStyle = '#1d2433';
      pen.beginPath();
      pen.moveTo(64, 14);
      pen.lineTo(106, 62);
      pen.lineTo(78, 62);
      pen.lineTo(78, 112);
      pen.lineTo(50, 112);
      pen.lineTo(50, 62);
      pen.lineTo(22, 62);
      pen.fill();
    }),
  });
  return new THREE.Mesh(new THREE.CircleGeometry(ROW.height * 0.46, 20), arrowMaterial);
}

// Signs do not give away the secret rides.
export const SIGNED_ROUTES = { useSecrets: false };

/** The direction in which the shortest route from a signpost to the nearest target starts. */
export function directionFrom(floor, post, targets) {
  const distances = floor.distancesTo(targets, SIGNED_ROUTES);
  const exits = floor.openSides(post.column, post.row).map(([dx, dz]) => {
    const [column, row] = [post.column + dx, post.row + dz];
    return { ...floor.centre(column, row), distance: distances[row * floor.columns + column] };
  });
  const nearest = exits.reduce((best, exit) => (exit.distance < best.distance ? exit : best));
  const waypoint = nextWaypoint(floor, nearest, targets, SIGNED_ROUTES);
  const direction = new THREE.Vector3(waypoint.x - post.x, 0, waypoint.z - post.z);
  return direction.normalize();
}

/** The name of the department above every larger block of shelves that has nothing else on it. */
export function createDepartmentSigns(floor, shelfHeight, centrepieceSpots) {
  const reach = 2.4;
  const isClear = ({ x, z }) =>
    floor.displays.every((display) => Math.hypot(display.x - x, display.z - z) > reach);
  return floor
    .findShelfBlocks()
    .filter(({ columns }) => columns >= SMALLEST_SIGNED_BLOCK)
    .filter((block) => isClear(block) && !hasLandmark(floor, block))
    .filter(({ x, z }) => !centrepieceSpots.some((spot) => spot.x === x && spot.z === z))
    .map(({ x, z, column, row }) => {
      const { id } = floor.departmentAt(column, row);
      const board = createBoard(TEXTS.departments[id], {
        width: 2.8,
        height: 0.6,
        color: DEPARTMENT_BY_ID[id].color,
      });
      const posts = [-1, 1].map((side) =>
        cylinder(0.03, 0.03, 0.9, POST, [side * 1.2, -0.5, 0], 6),
      );
      const result = group(board, ...posts);
      result.position.set(x, floor.heightAt(x, z) + shelfHeight + 1.1, z);
      return result;
    });
}

function hasLandmark(floor, { x, z }) {
  return floor.store.departments.some(({ landmark: [column, row] }) => {
    const place = floor.centre(column, row);
    return Math.hypot(place.x - x, place.z - z) < 1;
  });
}

/** A giant product turning slowly above its department, with the name below it. */
export class Landmark {
  constructor(floor, { id, landmark: [column, row] }, shelfHeight) {
    const { color, landmark } = DEPARTMENT_BY_ID[id];
    const { x, z } = floor.centre(column, row);
    this.product = createProduct(landmark, LANDMARK.scale);
    this.product.position.y = LANDMARK.height;
    const board = createBoard(TEXTS.departments[id], { width: 4.4, height: 0.95, color });
    board.position.y = LANDMARK.signHeight;
    const posts = [-1, 1].map((side) =>
      cylinder(0.05, 0.05, LANDMARK.signHeight, POST, [side * 1.9, LANDMARK.signHeight / 2, 0], 8),
    );
    this.object = group(this.product, board, ...posts);
    this.object.position.set(x, floor.heightAt(x, z) + shelfHeight, z);
  }

  update(dt) {
    this.product.rotation.y += dt * LANDMARK.turnsPerSecond * Math.PI * 2;
  }

  /** Called for every camera before it draws. */
  prepareFor({ position }) {
    const { x, z } = this.object.position;
    this.object.visible = Math.hypot(position.x - x, position.z - z) > LANDMARK_HIDING_METRES;
  }
}
