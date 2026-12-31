import * as THREE from 'three';
import { PRODUCT_BY_ID } from '../data/products.js';
import { TEXTS } from '../data/texts.js';
import { TILE_SIZE } from '../sim/constants.js';
import { createRandom, pick } from '../sim/random.js';
import { Centrepiece, DEPARTMENT_THEMES, findCentrepieceBlock } from './departmentThemes.js';
import { FountainModel } from './fountainModel.js';
import {
  ball,
  box,
  canvasTexture,
  cylinder,
  glow,
  group,
  merged,
  paint,
  sign,
} from './primitives.js';
import { EscalatorModel } from './escalatorModel.js';
import { Airship, createAdverts, createBunting } from './mallDecor.js';
import { createProduct } from './productModels.js';
import { createRideModel } from './rideModels.js';
import { createCheckoutGate, createDepartmentSigns, createSignpost, Landmark } from './signage.js';
import { Walls } from './walls.js';

const WALL_HEIGHT = 5.2;
const SHELF_HEIGHT = 1.9;
const SHELF_LEVELS = [0.42, 0.98, 1.54];
const GOODS_PER_LEVEL = 6;
const GOODS_COLORS = [
  0xe85d4a, 0xf4b942, 0x4aa8a0, 0x5b7fd1, 0xf3efe2, 0x8bbf56, 0xd980a8, 0x8a5fb0,
];
// There are hundreds of bushes, so each one is kept simple.
const BUSH_SEGMENTS = [10, 6];
// The store is baked in squares of this many tiles, so that those out of sight are not drawn.
const REGION_TILES = 8;
// Hung high enough for the camera to pass below.
const FLOATER_HEIGHT = { lowest: 5, spread: 1.6 };
// Keeps department floors above the ground floor they lie on.
const FLOOR_COVER = 0.015;
const SPECKLE_COLORS = ['#ffffff', '#8d8496', '#c9a78a'];

/** Builds everything in a store that stays in place, such as shelves, belts, fountains and rides. */
export class StoreModel {
  /** @param studio takes the pictures for the adverts on the walls */
  constructor(floor, studio) {
    this.floor = floor;
    this.studio = studio;
    this.theme = floor.store.theme;
    this.random = createRandom(floor.store.seed);
    this.object = new THREE.Group();
    this.centrepieceSpots = floor.store.departments.map(({ id }) =>
      findCentrepieceBlock(floor, id),
    );
    this.addFloor();
    this.addTiles();
    this.addGoods();
    this.addDisplays();
    this.addDecor();
    this.fountains = floor
      .findFountains()
      .map((fountain) => new FountainModel(fountain, floor.heightAt(fountain.x, fountain.z)));
    this.rideModels = floor.rides.map(createRideModel);
    this.airship = new Airship(floor, floor.store.airship);
    this.escalators = floor.store.ramps.flatMap((ramp) =>
      ramp.columns.map((column) => new EscalatorModel(floor, column, ramp)),
    );
    this.landmarks = floor.store.departments.map(
      (department) => new Landmark(floor, department, SHELF_HEIGHT),
    );
    this.moving = [
      ...this.fountains,
      ...this.rideModels,
      ...this.escalators,
      ...this.landmarks,
      this.airship,
    ];
    this.centrepieces = floor.store.departments.map(
      ({ id }) => new Centrepiece(floor, id, SHELF_HEIGHT),
    );
    const models = [...this.moving, ...this.centrepieces];
    models.forEach(({ object }) => this.object.add(object));
  }

  update(dt) {
    this.moving.forEach((model) => model.update(dt));
  }

  /** Clears the view of one camera. */
  prepareFor(camera) {
    const models = [...this.landmarks, ...this.centrepieces];
    models.forEach((model) => model.prepareFor(camera));
  }

  addFloor() {
    const { columns, rows, store } = this.floor;
    this.walls = new Walls(this.floor);
    const ground = { columns: [0, columns - 1], rows: [0, rows - 1], height: 0 };
    this.addStorey({ ...ground, tiles: this.theme.floor });
    store.platforms.forEach((platform) => this.addStorey(platform));
    store.departments.forEach((department) => this.addDepartmentFloor(department));
  }

  themeAt(column, row) {
    return DEPARTMENT_THEMES[this.floor.departmentAt(column, row)?.id];
  }

  addDepartmentFloor({ id, columns, rows, landmark }) {
    const { x, z } = this.floor.centre(...landmark);
    const { floor: tiles, speckles } = DEPARTMENT_THEMES[id];
    const height = this.floor.heightAt(x, z) + FLOOR_COVER;
    this.addFloorArea({ columns, rows, height, tiles, speckles });
  }

  /** Polished terrazzo in two colours; every storey has its own pair. */
  createFloorMaterial([light, dark], speckleColors) {
    const texture = canvasTexture(512, 512, (pen, size) => {
      const half = size / 2;
      pen.fillStyle = light;
      pen.fillRect(0, 0, size, size);
      pen.fillStyle = dark;
      pen.fillRect(0, 0, half, half);
      pen.fillRect(half, half, half, half);
      const speckles = 900;
      pen.globalAlpha = 0.35;
      for (let index = 0; index < speckles; index += 1) {
        pen.fillStyle = pick(this.random, speckleColors);
        const chip = 2 + this.random() * 4;
        pen.fillRect(this.random() * size, this.random() * size, chip, chip * 0.7);
      }
      pen.globalAlpha = 1;
      pen.strokeStyle = 'rgba(0, 0, 0, 0.1)';
      pen.lineWidth = 4;
      pen.strokeRect(0, 0, half, half);
      pen.strokeRect(half, half, half, half);
    });
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    return new THREE.MeshStandardMaterial({ map: texture, roughness: 0.4 });
  }

  /** A tiled plane; one repeat of the picture covers two by two tiles. */
  addFloorArea({ columns, rows, height, tiles, speckles = SPECKLE_COLORS }) {
    const { x, z, width, depth, across, along } = measureArea(columns, rows);
    const material = this.createFloorMaterial(tiles, speckles);
    const plane = flatPlane(width, depth, material, x, height, z);
    const { uv } = plane.geometry.attributes;
    for (let index = 0; index < uv.count; index += 1) {
      uv.setXY(index, uv.getX(index) * across, uv.getY(index) * along);
    }
    this.object.add(plane);
  }

  /** A block of floor. The departments on it lay the tiles of a raised one. */
  addStorey(storey) {
    const { height, columns, rows } = storey;
    if (height === 0) {
      this.addFloorArea(storey);
      return;
    }
    const { x, z, width, depth } = measureArea(columns, rows);
    this.object.add(
      bakeWalls(this.walls.createStoreySides(storey)),
      box([width + 0.1, 0.25, depth + 0.1], this.theme.trim, [x, height - 0.15, z], 0),
    );
  }

  /** Moves whatever `build` adds onto the storey the tile belongs to. */
  buildOnStorey(parts, x, z, build) {
    const tileParts = new THREE.Group();
    build(tileParts);
    tileParts.position.y = this.floor.heightAt(x, z);
    parts.add(tileParts);
  }

  addTiles() {
    const parts = new THREE.Group();
    const checkoutLane = glow(0x3ecf7a, 0.3);
    const builders = {
      S: (target, x, z, theme) => {
        this.addShelf(target, x, z, theme);
        this.addShelfDecor(target, x, z, theme);
      },
      C: (target, x, z) => this.addCheckout(target, x, z),
      R: (target, x, z, theme) => this.addPlanter(target, x, z, theme),
    };
    this.floor.forEachTile((tile, column, row) => {
      const { x, z } = this.floor.centre(column, row);
      if (tile in builders) {
        const theme = this.themeAt(column, row);
        this.buildOnStorey(parts, x, z, (target) => builders[tile](target, x, z, theme));
      }
      if (tile === 'X') {
        const lift = this.floor.heightAt(x, z) + 0.03;
        this.object.add(flatPlane(TILE_SIZE, TILE_SIZE, checkoutLane, x, lift, z));
      }
    });
    this.addOuterWalls(parts);
    this.object.add(merged(parts, regionOf));
  }

  /** Railings are planters, now and then with whatever grows tall in the department. */
  addPlanter(parts, x, z, { leaves, trees }) {
    parts.add(box([TILE_SIZE, 0.6, TILE_SIZE], this.theme.trim, [x, 0.3, z], 0));
    const bushes = [-0.6, 0.6].flatMap((dx) =>
      [-0.6, 0.6].map((dz) => {
        const size = 0.42 + this.random() * 0.14;
        return ball(
          size,
          pick(this.random, leaves),
          [x + dx, 0.68, z + dz],
          [1, 0.7, 1],
          BUSH_SEGMENTS,
        );
      }),
    );
    parts.add(...bushes);
    const treeChance = 0.22;
    if (this.random() > treeChance) return;
    const tree = pick(this.random, trees)();
    const top = 0.55;
    tree.position.set(x, top, z);
    tree.rotation.y = this.random() * Math.PI * 2;
    parts.add(tree);
  }

  addOuterWalls(parts) {
    const { width, depth, store } = this.floor;
    const top = Math.max(...store.platforms.map(({ height }) => height)) + WALL_HEIGHT;
    const room = { width: width - TILE_SIZE * 2, depth: depth - TILE_SIZE * 2 };
    const middle = { x: width / 2, z: depth / 2 };
    this.object.add(bakeWalls(this.walls.createOuterWalls(top)));
    const { trim } = this.theme;
    for (const side of [0, 1]) {
      const [x, z] = [(side - 0.5) * room.width, (side - 0.5) * room.depth];
      parts.add(
        box([room.width, 0.3, 0.3], trim, [middle.x, top, middle.z + z], 0),
        box([0.3, 0.3, room.depth], trim, [middle.x + x, top, middle.z], 0),
      );
    }
  }

  /** Things from the world of the department on top of the shelves, except next to a product. */
  addShelfDecor(parts, x, z, { props, floater }) {
    const propChance = 0.4;
    const floaterChance = 0.16;
    if (floater && this.random() < floaterChance) {
      const thing = floater(Math.floor(this.random() * 6));
      const { lowest, spread } = FLOATER_HEIGHT;
      thing.position.set(x, lowest + this.random() * spread, z);
      thing.rotation.y = this.random() * Math.PI * 2;
      parts.add(thing);
    }
    const room = TILE_SIZE * 0.6;
    const isTaken = [...this.floor.displays, ...this.centrepieceSpots].some(
      (place) => Math.hypot(place.x - x, place.z - z) < room,
    );
    if (isTaken || this.random() > propChance) return;
    const prop = pick(this.random, props)();
    prop.position.set(x, SHELF_HEIGHT + 0.05, z);
    prop.rotation.y = this.random() * Math.PI * 2;
    parts.add(prop);
  }

  addShelf(parts, x, z, { shelf }) {
    const { trim } = this.theme;
    const board = TILE_SIZE - 0.1;
    parts.add(box([TILE_SIZE, 0.22, TILE_SIZE], shelf, [x, 0.11, z], 0));
    // The solid core sits behind the goods, which fill the outer edge of the shelf.
    parts.add(box([board - 0.9, SHELF_HEIGHT, board - 0.9], shelf, [x, SHELF_HEIGHT / 2, z], 0));
    for (const level of SHELF_LEVELS) {
      parts.add(box([board, 0.06, board], trim, [x, level - 0.18, z], 0));
    }
    parts.add(box([TILE_SIZE, 0.1, TILE_SIZE], shelf, [x, SHELF_HEIGHT, z], 0));
  }

  addCheckout(parts, x, z) {
    parts.add(box([1.5, 0.9, TILE_SIZE], 0xf3efe6, [x, 0.45, z], 0.08));
    parts.add(box([1, 0.04, TILE_SIZE - 0.3], 0x2a2d33, [x, 0.92, z]));
    parts.add(box([0.5, 0.35, 0.12], 0x2a2d33, [x + 0.4, 1.2, z + 0.7]));
    const isStart = this.floor.symbolAt(x, z - TILE_SIZE) !== 'C';
    // One sign is enough for a counter that is several tiles long.
    if (!isStart) return;
    parts.add(box([0.09, 2.3, 0.09], 0x8a939c, [x, 1.15, z - 1]));
    const board = sign(TEXTS.signs.checkout, {
      width: 1.6,
      height: 0.6,
      background: '#1f8f55',
      color: '#ffffff',
    });
    board.position.set(x, 2.5, z - 0.94);
    // A second board, so that the text also reads correctly from behind.
    const back = board.clone();
    back.position.z = z - 1.06;
    back.rotation.y = Math.PI;
    this.object.add(board, back);
  }

  addGoods() {
    const places = [];
    for (const tile of this.floor.findTiles('S')) {
      for (const [dx, dz] of this.floor.openSides(tile.column, tile.row)) {
        places.push(...this.goodsOnSide(tile, dx, dz));
      }
    }
    const material = this.createPackageMaterial();
    const shapes = {
      box: new THREE.BoxGeometry(1, 1, 1),
      can: new THREE.CylinderGeometry(0.5, 0.5, 1, 9),
    };
    const batches = Map.groupBy(places, ({ shape, region }) => `${shape}|${region}`);
    for (const batch of batches.values()) {
      const goods = new THREE.InstancedMesh(shapes[batch[0].shape], material, batch.length);
      batch.forEach(({ matrix, color }, index) => {
        goods.setMatrixAt(index, matrix);
        goods.setColorAt(index, color);
      });
      goods.receiveShadow = true;
      this.object.add(goods);
    }
  }

  /** A printed label in shades of grey; every package tints it with its own colour. */
  createPackageMaterial() {
    const texture = canvasTexture(64, 64, (pen, size) => {
      pen.fillStyle = '#ffffff';
      pen.fillRect(0, 0, size, size);
      pen.fillStyle = '#8c8c8c';
      pen.fillRect(0, 0, size, 9);
      pen.fillRect(0, size - 6, size, 6);
      pen.fillStyle = '#5a5a5a';
      pen.beginPath();
      pen.arc(size / 2, 28, 13, 0, Math.PI * 2);
      pen.fill();
      pen.fillStyle = '#ffffff';
      pen.fillRect(12, 24, 40, 8);
      pen.fillStyle = '#6e6e6e';
      pen.fillRect(10, 46, 44, 3);
      pen.fillRect(16, 51, 32, 3);
    });
    return new THREE.MeshStandardMaterial({ map: texture, roughness: 0.6 });
  }

  goodsOnSide(tile, dx, dz) {
    const base = this.floor.heightAt(tile.x, tile.z);
    const distanceFromCentre = TILE_SIZE / 2 - 0.3;
    const spacing = (TILE_SIZE - 0.3) / GOODS_PER_LEVEL;
    return SHELF_LEVELS.flatMap((level) => {
      // One product type per level looks like a real, neatly stocked shelf.
      const color = new THREE.Color(pick(this.random, GOODS_COLORS));
      const height = 0.26 + this.random() * 0.12;
      const canChance = 0.35;
      const shape = this.random() < canChance ? 'can' : 'box';
      const region = regionOf(tile);
      return Array.from({ length: GOODS_PER_LEVEL }, (_, index) => {
        const along = (index - (GOODS_PER_LEVEL - 1) / 2) * spacing;
        const matrix = new THREE.Matrix4().makeScale(spacing * 0.8, height, spacing * 0.8);
        matrix.setPosition(
          tile.x + dx * distanceFromCentre + dz * along,
          base + level - 0.15 + height / 2,
          tile.z + dz * distanceFromCentre + dx * along,
        );
        const shade = 0.85 + this.random() * 0.25;
        return { matrix, shape, region, color: color.clone().multiplyScalar(shade) };
      });
    });
  }

  addDisplays() {
    this.displayModels = this.floor.displays.map((display) => {
      const base = this.floor.heightAt(display.x, display.z);
      const [dx, dz] = display.facing;
      const inward = 0.75;
      const model = createProduct(display.productId, 1.15);
      model.position.set(
        display.x - dx * inward,
        base + SHELF_HEIGHT + 0.68,
        display.z - dz * inward,
      );
      this.object.add(model);
      const plate = box([0.95, 0.12, 0.95], glow(0xfff1c2, 0.4), [
        model.position.x,
        base + SHELF_HEIGHT + 0.08,
        model.position.z,
      ]);
      this.object.add(plate, this.createPriceTag(display));
      return model;
    });
  }

  createPriceTag({ productId, x, z, facing: [dx, dz] }) {
    const { brand } = TEXTS.products[productId];
    const { price } = PRODUCT_BY_ID[productId];
    const tag = sign(`${brand} ${price.toFixed(2)} mk`, {
      width: 2.3,
      height: 0.5,
      background: '#ffe03a',
      color: '#c8201f',
    });
    const outward = 0.04;
    tag.position.set(
      x + dx * outward,
      this.floor.heightAt(x, z) + SHELF_HEIGHT + 0.12,
      z + dz * outward,
    );
    tag.rotation.y = Math.atan2(dx, dz);
    return tag;
  }

  addDecor() {
    const { floor, random, studio } = this;
    this.object.add(
      ...createAdverts(floor, random, studio),
      ...createDepartmentSigns(floor, SHELF_HEIGHT, this.centrepieceSpots),
      ...floor.findTiles('I').map((post) => createSignpost(floor, post)),
      createCheckoutGate(floor, floor.store.checkoutGate),
      createBunting(floor, floor.store.bunting),
    );
  }
}

/** The square of the store that a point belongs to. */
function regionOf({ x, z }) {
  const size = REGION_TILES * TILE_SIZE;
  return `${Math.floor(x / size)},${Math.floor(z / size)}`;
}

/** Walls stand behind everything else, so they catch shadows but do not cast any. */
function bakeWalls(faces) {
  const walls = merged(group(...faces), regionOf);
  walls.children.forEach((wall) => (wall.castShadow = false));
  return walls;
}

/** The middle and the size in metres of a rectangle of tiles. */
function measureArea([left, right], [first, last]) {
  const [across, along] = [right - left + 1, last - first + 1];
  const [width, depth] = [across * TILE_SIZE, along * TILE_SIZE];
  const [x, z] = [left * TILE_SIZE + width / 2, first * TILE_SIZE + depth / 2];
  return { x, z, width, depth, across, along };
}

function flatPlane(width, depth, material, x, y, z) {
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), material);
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(x, y, z);
  plane.receiveShadow = true;
  return plane;
}
