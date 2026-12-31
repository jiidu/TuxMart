import { ball, box, cylinder, glow, group, merged, ring, turned } from './primitives.js';

// There are hundreds of these props, so each one is kept simple.
const ROUGH = [10, 6];
const SIDES = 8;
const FULL_TURN = Math.PI * 2;
const TRICOLOUR = [0x2f55a4, 0xffffff, 0xd8342c];

const small = (radius, color, position, scale) => ball(radius, color, position, scale, ROUGH);
const pole = (top, bottom, height, color, position) =>
  cylinder(top, bottom, height, color, position, SIDES);
const around = (count, build) =>
  Array.from({ length: count }, (_, index) => build((index / count) * FULL_TURN, index));

/** Leaves that hang from the top of a trunk. */
function palm(height, size = 1) {
  const leaves = around(7, (angle) => {
    const leaf = small(0.75 * size, 0x3f9a3c, [0.6 * size, -0.12, 0], [1, 0.12, 0.3]);
    leaf.rotation.z = -0.4;
    const holder = group(leaf);
    holder.rotation.y = angle;
    holder.position.y = height;
    return holder;
  });
  const nuts = around(3, (angle) =>
    small(0.12 * size, 0x7a4a26, [Math.cos(angle) * 0.16, height - 0.16, Math.sin(angle) * 0.16]),
  );
  const trunk = pole(0.09 * size, 0.15 * size, height, 0x9a6b3f, [0, height / 2, 0]);
  return group(trunk, ...leaves, ...nuts);
}

function fern() {
  return group(
    ...around(6, (angle) => {
      const leaf = turned(small(0.42, 0x2f8a3f, [0.28, 0.3, 0], [1, 0.14, 0.32]), [0, 0, 0.7]);
      const holder = group(leaf);
      holder.rotation.y = angle;
      return holder;
    }),
    small(0.12, 0xff6fa3, [0, 0.42, 0]),
  );
}

function crystals(color) {
  return group(
    ...around(4, (angle, index) => {
      const height = 0.45 + (index % 3) * 0.22;
      const place = [Math.cos(angle) * 0.24, height / 2, Math.sin(angle) * 0.24];
      const crystal = cylinder(0, 0.15, height, glow(color, 0.5), place, 5);
      return turned(crystal, [Math.sin(angle) * 0.25, 0, -Math.cos(angle) * 0.25]);
    }),
  );
}

function planet(color, ringColor) {
  return group(
    small(0.42, color, [0, 0, 0]),
    turned(ring(0.66, 0.05, ringColor, [0, 0, 0]), [Math.PI / 2 - 0.35, 0, 0]),
  );
}

function streetLamp() {
  const iron = 0x2c3a3a;
  const globe = glow(0xffedb8, 1.1);
  return group(
    pole(0.05, 0.09, 2.6, iron, [0, 1.3, 0]),
    box([0.9, 0.05, 0.05], iron, [0, 2.4, 0], 0),
    ...[-0.45, 0, 0.45].map((x) => small(0.16, globe, [x, x === 0 ? 2.8 : 2.6, 0])),
  );
}

function cafeTable() {
  return group(
    pole(0.04, 0.04, 0.5, 0x2c3a3a, [0, 0.25, 0]),
    pole(0.36, 0.36, 0.05, 0xf6f1e6, [0, 0.5, 0]),
    pole(0.07, 0.05, 0.12, 0xffffff, [0.1, 0.58, 0.05]),
    turned(small(0.17, 0xc98a45, [-0.1, 0.57, 0], [1.2, 0.45, 0.5]), [0, 0.6, 0]),
    pole(0.02, 0.02, 1.2, 0xffffff, [0, 1.1, 0]),
    cylinder(0.03, 0.6, 0.3, 0xd8342c, [0, 1.65, 0], SIDES),
  );
}

function tallFlower(color, height) {
  return group(
    pole(0.05, 0.06, height, 0x3f8f3a, [0, height / 2, 0]),
    ...around(6, (angle) =>
      small(0.2, color, [Math.cos(angle) * 0.27, height + Math.sin(angle) * 0.27, 0], [1, 1, 0.5]),
    ),
    small(0.17, 0xffc22e, [0, height, 0.04]),
  );
}

function mushroom(size = 1) {
  return group(
    pole(0.11 * size, 0.15 * size, 0.45 * size, 0xfff3dc, [0, 0.22 * size, 0]),
    small(0.36 * size, 0xd8342c, [0, 0.45 * size, 0], [1, 0.65, 1]),
    ...around(4, (angle) =>
      small(0.07 * size, 0xffffff, [
        Math.cos(angle) * 0.24 * size,
        0.6 * size,
        Math.sin(angle) * 0.24 * size,
      ]),
    ),
  );
}

function coral(color) {
  return group(
    ...around(5, (angle, index) =>
      turned(pole(0.05, 0.08, 0.5 + index * 0.08, color, [Math.cos(angle) * 0.15, 0.3, 0]), [
        Math.sin(angle) * 0.5,
        0,
        -Math.cos(angle) * 0.5,
      ]),
    ),
  );
}

function bubbles() {
  const foam = glow(0xc8f6ff, 0.25);
  return group(
    small(0.3, foam, [0, 0, 0]),
    small(0.18, foam, [0.4, 0.35, 0.1]),
    small(0.12, foam, [-0.3, 0.5, 0]),
  );
}

function lifebuoy() {
  const buoy = group(
    ring(0.3, 0.09, 0xffffff),
    ...[0, 1, 2, 3].map((index) =>
      turned(ring(0.3, 0.1, 0xd8342c, [0, 0, 0], 0.7), [0, 0, (index * Math.PI) / 2]),
    ),
  );
  buoy.position.y = 0.4;
  return buoy;
}

function barrel() {
  return group(
    pole(0.26, 0.26, 0.6, 0x9a6233, [0, 0.3, 0]),
    ...[0.12, 0.48].map((y) => pole(0.28, 0.28, 0.06, 0x4b5058, [0, y, 0])),
  );
}

function harbourPost() {
  return group(
    pole(0.13, 0.16, 2.2, 0x8a6240, [0, 1.1, 0]),
    ...[0.9, 1, 1.1].map((y) => pole(0.17, 0.17, 0.06, 0xe9dcb8, [0, y, 0])),
    // A gull on the look-out.
    small(0.2, 0xffffff, [0, 2.4, 0], [0.8, 0.8, 1.4]),
    small(0.12, 0xffffff, [0, 2.6, -0.22]),
    cylinder(0, 0.04, 0.14, 0xf9a11b, [0, 2.58, -0.36], 5),
  );
}

function saguaro(height) {
  const green = 0x3f7a45;
  return group(
    pole(0.2, 0.22, height, green, [0, height / 2, 0]),
    small(0.2, green, [0, height, 0]),
    ...[-1, 1].flatMap((side) => {
      const y = height * (side === 1 ? 0.45 : 0.6);
      return [
        turned(pole(0.1, 0.1, 0.5, green, [side * 0.35, y, 0]), [0, 0, Math.PI / 2]),
        pole(0.1, 0.1, 0.5, green, [side * 0.55, y + 0.24, 0]),
        small(0.1, green, [side * 0.55, y + 0.5, 0]),
      ];
    }),
  );
}

function wagonWheel() {
  const wood = 0x8a5a34;
  const wheel = group(
    ring(0.42, 0.05, wood),
    ...[0, 1, 2].map((index) =>
      turned(box([0.05, 0.84, 0.05], wood, [0, 0, 0], 0), [0, 0, (index * Math.PI) / 3]),
    ),
  );
  wheel.position.y = 0.46;
  wheel.rotation.x = -0.15;
  return wheel;
}

function snowyTree() {
  return group(
    pole(0.1, 0.12, 0.8, 0x7a5638, [0, 0.8, 0]),
    ...[0, 1, 2].flatMap((tier) => {
      const radius = 0.75 - tier * 0.2;
      const y = 1.4 + tier * 0.5;
      return [
        cylinder(0.05, radius, 0.7, 0x3d7a63, [0, y, 0], SIDES),
        cylinder(0.02, radius * 0.72, 0.45, 0xffffff, [0, y + 0.16, 0], SIDES),
      ];
    }),
  );
}

function iceBlock() {
  const ice = glow(0xa8e2fa, 0.2);
  return group(
    turned(box([0.6, 0.45, 0.5], ice, [0, 0.22, 0], 0), [0, 0.4, 0]),
    turned(box([0.35, 0.35, 0.35], ice, [0.12, 0.6, 0], 0), [0, 0.9, 0.1]),
  );
}

function snowflake() {
  return group(
    ...[0, 1, 2].map((index) =>
      turned(box([0.09, 1, 0.09], glow(0xeafaff, 0.4), [0, 0, 0], 0), [
        0,
        0,
        (index * Math.PI) / 3,
      ]),
    ),
  );
}

function butterfly(color) {
  return group(
    ...[-1, 1].map((side) =>
      turned(small(0.24, color, [side * 0.2, 0, 0], [1, 0.1, 1.3]), [0, 0, side * 0.5]),
    ),
    small(0.07, 0x33261c, [0, 0, 0], [1, 1, 3.6]),
  );
}

// --- Centrepieces: one large scene for every department ---------------------------------------

function createJungle() {
  return group(
    palm(3.6, 1.7),
    turned(palm(2.3, 1.2), [0, 1, 0.3]),
    ...around(5, (angle) => {
      const plant = fern();
      plant.position.set(Math.cos(angle) * 0.7, 0, Math.sin(angle) * 0.7);
      return plant;
    }),
  );
}

function createRocket() {
  const flame = glow(0xff9a2e, 1.6);
  return group(
    pole(0.95, 1.05, 0.2, 0x4b5160, [0, 0.1, 0]),
    cylinder(0.3, 0.02, 0.7, flame, [0, 0.55, 0], 10),
    cylinder(0.42, 0.52, 2.2, 0xf4f4fa, [0, 2, 0], 16),
    cylinder(0.02, 0.42, 1, 0xe8392f, [0, 3.6, 0], 16),
    cylinder(0.53, 0.53, 0.18, 0xe8392f, [0, 1, 0], 16),
    turned(ring(0.2, 0.05, 0xe8392f, [0, 2.5, 0.42]), [0, 0, 0]),
    small(0.18, glow(0x5de8ff, 0.9), [0, 2.5, 0.38], [1, 1, 0.4]),
    ...around(4, (angle) => {
      const fin = turned(box([0.6, 0.8, 0.08], 0xe8392f, [0.65, 1, 0], 0), [0, 0, 0.35]);
      const holder = group(fin);
      holder.rotation.y = angle + Math.PI / 4;
      return holder;
    }),
  );
}

function createEiffelTower() {
  const iron = 0x7a655c;
  const legs = [-1, 1].flatMap((x) =>
    [-1, 1].map((z) =>
      turned(box([0.17, 1.6, 0.17], iron, [x * 0.62, 0.75, z * 0.62], 0), [-z * 0.3, 0, x * 0.3]),
    ),
  );
  const braces = [1.75, 2.15, 2.55, 2.95].map((y, index) => {
    const size = 0.72 - index * 0.13;
    return box([size, 0.05, size], iron, [0, y, 0], 0);
  });
  return group(
    ...legs,
    ...around(4, (angle) => {
      const arch = group(ring(0.55, 0.05, iron, [0, 0.55, 0.72], Math.PI));
      arch.rotation.y = angle;
      return arch;
    }),
    box([1.25, 0.12, 1.25], iron, [0, 1.42, 0], 0),
    turned(cylinder(0.12, 0.5, 2, iron, [0, 2.45, 0], 4), [0, Math.PI / 4, 0]),
    ...braces,
    box([0.42, 0.1, 0.42], iron, [0, 3.45, 0], 0),
    turned(cylinder(0.03, 0.13, 0.9, iron, [0, 3.95, 0], 4), [0, Math.PI / 4, 0]),
    small(0.09, glow(0xffedb8, 1.6), [0, 4.45, 0]),
    ...TRICOLOUR.map((color, index) =>
      box([0.24, 0.5, 0.03], color, [0.16 + index * 0.24, 4.15, 0], 0),
    ),
  );
}

function createGiantGarden() {
  const flowers = [
    [-0.65, 0xff5f8f, 2.6],
    [0.1, 0xff8a3c, 3.4],
    [0.75, 0x9a6bff, 2.2],
  ].map(([x, color, height]) => {
    const flower = tallFlower(color, height / 1.6);
    flower.scale.setScalar(1.6);
    flower.position.x = x;
    return flower;
  });
  const [large, little] = [mushroom(1.9), mushroom(1.2)];
  large.position.set(-0.3, 0, 0.6);
  little.position.set(0.6, 0, 0.6);
  return group(...flowers, large, little);
}

function createBathtub() {
  const steel = 0xc9d2da;
  const foam = 0xf4fdff;
  return group(
    ball(1, 0xffffff, [0, 0.75, 0], [1.15, 0.7, 0.8], [18, 10]),
    ...[-1, 1].flatMap((x) => [-1, 1].map((z) => small(0.14, 0xf0b93c, [x * 0.7, 0.1, z * 0.4]))),
    ...around(9, (angle, index) =>
      small(0.32 + (index % 3) * 0.08, foam, [
        Math.cos(angle) * 0.75,
        1.35,
        Math.sin(angle) * 0.45,
      ]),
    ),
    small(0.5, foam, [0, 1.5, 0]),
    pole(0.05, 0.05, 2.9, steel, [-1.1, 1.9, 0]),
    box([0.8, 0.07, 0.07], steel, [-0.72, 3.35, 0], 0),
    pole(0.08, 0.34, 0.2, steel, [-0.3, 3.25, 0]),
    ...around(6, (angle, index) =>
      small(0.05, glow(0x7fdcff, 0.5), [
        -0.3 + Math.cos(angle) * 0.2,
        2 + (index % 3) * 0.4,
        Math.sin(angle) * 0.2,
      ]),
    ),
  );
}

function createLighthouse() {
  const bands = [0xffffff, 0xd8342c, 0xffffff, 0xd8342c, 0xffffff].map((color, index) => {
    const [bottom, top] = [0.62 - index * 0.06, 0.56 - index * 0.06];
    return cylinder(top, bottom, 0.6, color, [0, 0.55 + index * 0.6, 0], 16);
  });
  const rocks = around(7, (angle, index) =>
    small(0.3 + (index % 3) * 0.08, 0x6d6f78, [
      Math.cos(angle) * 0.75,
      0.12,
      Math.sin(angle) * 0.75,
    ]),
  );
  return group(
    ...rocks,
    ...bands,
    pole(0.5, 0.5, 0.08, 0x33383f, [0, 3.3, 0]),
    pole(0.26, 0.26, 0.45, glow(0xffe88a, 1.8), [0, 3.55, 0]),
    cylinder(0.02, 0.42, 0.4, 0xd8342c, [0, 3.95, 0], 16),
  );
}

function createCowboyCactus() {
  const cactus = saguaro(2.6);
  cactus.scale.setScalar(1.25);
  const wheel = wagonWheel();
  wheel.position.set(0.75, 0.46, 0.45);
  const keg = barrel();
  keg.position.set(-0.75, 0, 0.35);
  return group(
    cactus,
    wheel,
    keg,
    cylinder(0.62, 0.62, 0.06, 0x8a5a34, [0, 3.42, 0], 16),
    cylinder(0.24, 0.33, 0.4, 0x8a5a34, [0, 3.64, 0], 12),
    cylinder(0.34, 0.34, 0.08, 0xd8342c, [0, 3.5, 0], 12),
  );
}

function createSnowman() {
  const coal = 0x22262b;
  return group(
    ball(0.85, 0xffffff, [0, 0.7, 0], [1, 0.9, 1]),
    ball(0.6, 0xffffff, [0, 1.75, 0]),
    ball(0.43, 0xffffff, [0, 2.6, 0]),
    ...[-0.15, 0.15].map((x) => small(0.055, coal, [x, 2.72, 0.38])),
    turned(cylinder(0, 0.08, 0.45, 0xf28c28, [0, 2.58, 0.6], SIDES), [Math.PI / 2, 0, 0]),
    ...[1.55, 1.8, 2].map((y) => small(0.06, coal, [0, y, 0.58])),
    turned(ring(0.4, 0.11, 0xd8342c, [0, 2.24, 0]), [Math.PI / 2, 0, 0]),
    box([0.2, 0.65, 0.1], 0xd8342c, [0.3, 1.95, 0.45]),
    pole(0.48, 0.48, 0.06, coal, [0, 2.95, 0]),
    pole(0.3, 0.3, 0.5, coal, [0, 3.2, 0]),
    ...[-1, 1].map((side) =>
      turned(pole(0.03, 0.04, 1, 0x7a5638, [side * 0.9, 1.95, 0]), [0, 0, side * -1]),
    ),
  );
}

/**
 * What makes every department a world of its own. The builders return new objects standing on y 0:
 * `trees` grow out of the planters, `props` stand on the shelves, `floater` hangs in the air and
 * the centrepiece towers over the department.
 */
export const DEPARTMENT_THEMES = {
  // A jungle.
  fruit: {
    floor: ['#cfe3a4', '#9fc77c'],
    speckles: ['#6f9d4a', '#e8f2c4', '#8a6a3c'],
    shelf: 0x7a5a34,
    leaves: [0x2f8a3f, 0x46a04a, 0x1f6b3a],
    trees: [() => palm(2.6), () => palm(1.9, 0.85)],
    props: [fern],
    centrepiece: createJungle,
  },
  // Outer space.
  electronics: {
    floor: ['#4a4a86', '#383870'],
    speckles: ['#ffffff', '#ffe9a0', '#8fb4ff'],
    shelf: 0x4a4390,
    leaves: [0x7a5cff, 0x5a7bf0, 0xb05ce0],
    trees: [() => lift(crystals(0x5de8ff), 0.6, 2), () => lift(crystals(0xff6fd0), 0.6, 1.7)],
    props: [() => crystals(0x5de8ff), () => crystals(0xff6fd0)],
    floater: (index) => (index % 2 ? planet(0xe8a24a, 0xffe2a8) : planet(0x4fb6e8, 0xc8b4ff)),
    centrepiece: createRocket,
  },
  // Paris.
  bakery: {
    floor: ['#f0dcc4', '#dcbfa2'],
    speckles: ['#ffffff', '#b08a6a', '#c9a78a'],
    shelf: 0x8a5a3c,
    leaves: [0x4f8f3a, 0x5fa04a, 0x3f7a35],
    trees: [streetLamp],
    props: [cafeTable],
    centrepiece: createEiffelTower,
  },
  // A garden.
  home: {
    floor: ['#d5edb8', '#b5d998'],
    speckles: ['#ff9bbd', '#ffffff', '#ffe27a'],
    shelf: 0xc2609a,
    leaves: [0x5fa04a, 0x79b356, 0x4f8f3a],
    trees: [() => tallFlower(0xff5f8f, 2.1), () => tallFlower(0x9a6bff, 1.7)],
    props: [mushroom, () => tallFlower(0xff8a3c, 0.6)],
    floater: (index) => butterfly([0xff8a3c, 0x5a7bf0, 0xff5f8f][index % 3]),
    centrepiece: createGiantGarden,
  },
  // Under the sea.
  bathroom: {
    floor: ['#c4eeee', '#93d6dc'],
    speckles: ['#ffffff', '#f2dca0', '#5fc0cc'],
    shelf: 0x2f9aa8,
    leaves: [0x2fa87a, 0x35b8a0, 0x1f8a78],
    trees: [() => lift(coral(0xff6f7d), 0.5, 2.6), () => lift(coral(0xff9b4a), 0.5, 2.2)],
    props: [() => coral(0xff6f7d), () => coral(0xb07bf0)],
    floater: bubbles,
    centrepiece: createBathtub,
  },
  // A harbour.
  fish: {
    floor: ['#d2ab7c', '#bd9263'],
    speckles: ['#8a6240', '#e6c79c', '#a87b4f'],
    shelf: 0x35638c,
    leaves: [0x6f9d78, 0x5a8f6a, 0x86ad7a],
    trees: [harbourPost],
    props: [lifebuoy, barrel],
    centrepiece: createLighthouse,
  },
  // The wild west.
  pantry: {
    floor: ['#f2d49a', '#e2b877'],
    speckles: ['#c98a50', '#fff0c8', '#b06a3a'],
    shelf: 0x9a5f34,
    leaves: [0x8a9a4a, 0xa8a85a, 0x6f8a45],
    trees: [() => saguaro(2.2)],
    props: [barrel, wagonWheel, () => saguaro(0.7)],
    centrepiece: createCowboyCactus,
  },
  // The Arctic.
  dairy: {
    floor: ['#eef8fd', '#cbe5f3'],
    speckles: ['#ffffff', '#a5d4ec', '#8fc3e0'],
    shelf: 0x5a9ccc,
    leaves: [0xffffff, 0xe6f4fa, 0xd3eaf5],
    trees: [snowyTree],
    props: [iceBlock],
    floater: snowflake,
    centrepiece: createSnowman,
  },
};

/** Grows a small prop into a tree that starts at the top of a planter. */
function lift(object, height, scale) {
  object.scale.setScalar(scale);
  object.position.y = height;
  return group(object);
}

// Centrepieces stand on the shelves; closer than this they would fill the view.
const HIDING_METRES = 5;

/** The large scene of a department, on the block of shelves that has the most room for it. */
export class Centrepiece {
  constructor(floor, departmentId, shelfHeight) {
    const block = findCentrepieceBlock(floor, departmentId);
    this.object = merged(DEPARTMENT_THEMES[departmentId].centrepiece());
    this.object.position.set(block.x, floor.heightAt(block.x, block.z) + shelfHeight, block.z);
  }

  /** Called for every camera before it draws. */
  prepareFor({ position }) {
    const { x, z } = this.object.position;
    this.object.visible = Math.hypot(position.x - x, position.z - z) > HIDING_METRES;
  }
}

/** The block without a landmark whose middle is the farthest from the products on display. */
export function findCentrepieceBlock(floor, departmentId) {
  const { landmark } = floor.store.departments.find(({ id }) => id === departmentId);
  const giant = floor.centre(...landmark);
  const taken = [giant, ...floor.displays];
  const room = ({ x, z }) =>
    Math.min(...taken.map((place) => Math.hypot(place.x - x, place.z - z)));
  const smallest = 3;
  return floor
    .findShelfBlocks()
    .filter(({ columns }) => columns >= smallest)
    .filter(({ column, row }) => floor.departmentAt(column, row)?.id === departmentId)
    .reduce((best, block) => (room(block) > room(best) ? block : best));
}
