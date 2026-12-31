import { PRODUCT_BY_ID, PRODUCTS } from '../data/products.js';
import { ESCALATOR_SPEED, TILE_SIZE } from './constants.js';
import { createRandom, shuffled } from './random.js';
import { createRide } from './rides.js';

const SOLID_TILES = new Set(['#', 'S', 'C', 'R', 'F', 'I']);
// Going against an escalator is possible but so slow that even a long detour is better.
const WRONG_WAY_TILES = 12;
const ESCALATORS = { '^': -1, v: 1 };
export const NEIGHBOURS = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
];

/** The static geometry of one store: what is where, what is solid, how to get around. */
export class Floor {
  constructor(store) {
    this.store = store;
    this.rows = store.plan.length;
    this.columns = store.plan[0].length;
    this.width = this.columns * TILE_SIZE;
    this.depth = this.rows * TILE_SIZE;
    this.distanceFields = new Map();
    this.starts = ['1', '2', '3', '4'].map((symbol) => this.findTiles(symbol)[0]);
    this.finishTiles = this.findTiles('X');
    this.powerupTiles = this.findTiles('o');
    this.displays = this.placeDisplays();
    this.rides = (store.rides ?? []).map((ride, index) => createRide(this, ride, index));
  }

  tileAt(column, row) {
    return this.store.plan[row]?.[column] ?? '#';
  }

  isSolid(column, row) {
    return SOLID_TILES.has(this.tileAt(column, row));
  }

  findTiles(symbol) {
    const found = [];
    this.forEachTile((tile, column, row) => {
      if (tile === symbol) found.push({ column, row, ...this.centre(column, row) });
    });
    return found;
  }

  /** Fountains are drawn as squares of F; returns the middle and the width of each square. */
  findFountains() {
    const isFountain = (column, row) => this.tileAt(column, row) === 'F';
    return this.findTiles('F')
      .filter(({ column, row }) => !isFountain(column - 1, row) && !isFountain(column, row - 1))
      .map(({ column, row }) => {
        let tiles = 1;
        while (isFountain(column + tiles, row)) tiles += 1;
        const middle = this.centre(column + (tiles - 1) / 2, row + (tiles - 1) / 2);
        return { ...middle, tiles };
      });
  }

  forEachTile(visit) {
    for (let row = 0; row < this.rows; row += 1) {
      for (let column = 0; column < this.columns; column += 1) {
        visit(this.tileAt(column, row), column, row);
      }
    }
  }

  centre(column, row) {
    return { x: (column + 0.5) * TILE_SIZE, z: (row + 0.5) * TILE_SIZE };
  }

  toTile(x, z) {
    return { column: Math.floor(x / TILE_SIZE), row: Math.floor(z / TILE_SIZE) };
  }

  symbolAt(x, z) {
    const { column, row } = this.toTile(x, z);
    return this.tileAt(column, row);
  }

  /** How fast an escalator moves things along the z axis; zero elsewhere. */
  escalatorSpeedAt(x, z) {
    return (ESCALATORS[this.symbolAt(x, z)] ?? 0) * ESCALATOR_SPEED;
  }

  /** The floor's height in metres. Storeys lie side by side, so there is only one per point. */
  heightAt(x, z) {
    const { column, row } = this.toTile(x, z);
    const { ramps = [], platforms = [] } = this.store;
    const ramp = ramps.find((area) => contains(area, column, row));
    if (ramp) {
      const [firstRow, lastRow] = ramp.rows;
      const share = (z / TILE_SIZE - firstRow) / (lastRow + 1 - firstRow);
      return ramp.north + (ramp.south - ramp.north) * share;
    }
    return platforms.find((area) => contains(area, column, row))?.height ?? 0;
  }

  /** The height of a body that may be on a ride through the air. */
  elevationOf(body) {
    return body.ride?.height ?? this.heightAt(body.x, body.z);
  }

  /** The ride that starts on the given tile, if any. */
  rideFrom(column, row) {
    return this.rides.find(({ start }) => start.column === column && start.row === row);
  }

  /** Downhill direction multiplied by steepness; zero on level floor. */
  slopeAt(x, z) {
    const probe = 0.3;
    const { column, row } = this.toTile(x, z);
    const ramp = this.store.ramps?.find((area) => contains(area, column, row));
    if (!ramp) return 0;
    return (this.heightAt(x, z - probe) - this.heightAt(x, z + probe)) / (2 * probe);
  }

  openSides(column, row) {
    return NEIGHBOURS.filter(([dx, dz]) => !this.isSolid(column + dx, row + dz));
  }

  departmentAt(column, row) {
    return this.store.departments?.find((area) => contains(area, column, row));
  }

  displaysIn(departmentId) {
    return this.displays.filter(
      ({ productId }) => PRODUCT_BY_ID[productId].department === departmentId,
    );
  }

  /** Rectangles of shelves with their middle, found from their north-western corners. */
  findShelfBlocks() {
    const isShelf = (column, row) => this.tileAt(column, row) === 'S';
    return this.findTiles('S')
      .filter(({ column, row }) => !isShelf(column - 1, row) && !isShelf(column, row - 1))
      .map(({ column, row }) => {
        let [columns, rows] = [1, 1];
        while (isShelf(column + columns, row)) columns += 1;
        while (isShelf(column, row + rows)) rows += 1;
        const middle = this.centre(column + (columns - 1) / 2, row + (rows - 1) / 2);
        return { column, row, columns, rows, ...middle };
      });
  }

  /** Gives each product a shelf in its department, as far from the other products as possible. */
  placeDisplays() {
    const random = createRandom(this.store.seed);
    const candidates = shuffled(random, this.findTiles('S')).filter(
      (tile) => this.openSides(tile.column, tile.row).length > 0,
    );
    const chosen = [];
    return PRODUCTS.map((product) => {
      const free = candidates.filter((tile) => {
        const department = this.departmentAt(tile.column, tile.row);
        const isRightPlace = !department || department.id === product.department;
        return isRightPlace && !chosen.includes(tile);
      });
      const tile = chosen.length === 0 ? free[0] : farthestFrom(chosen, free);
      chosen.push(tile);
      const [dx, dz] = this.openSides(tile.column, tile.row)[0];
      return {
        productId: product.id,
        // The middle of the shelf edge that faces the aisle.
        x: tile.x + (dx * TILE_SIZE) / 2,
        z: tile.z + (dz * TILE_SIZE) / 2,
        facing: [dx, dz],
        front: { column: tile.column + dx, row: tile.row + dz },
      };
    });
  }

  displayOf(productId) {
    return this.displays.find((display) => display.productId === productId);
  }

  /**
   * Walking distance in tiles from every tile to the nearest target tile. Signs leave the secret
   * rides out of their routes.
   */
  distancesTo(targets, { useSecrets = true } = {}) {
    const places = targets.map(({ column, row }) => `${column},${row}`).join(';');
    const key = `${places}|${useSecrets}`;
    if (!this.distanceFields.has(key)) {
      this.distanceFields.set(key, this.floodFill(targets, useSecrets));
    }
    return this.distanceFields.get(key);
  }

  floodFill(targets, useSecrets) {
    const distances = new Float32Array(this.rows * this.columns).fill(Infinity);
    const queue = targets.map(({ column, row }) => ({ column, row }));
    queue.forEach(({ column, row }) => (distances[row * this.columns + column] = 0));
    const rides = this.rides.filter(({ isSecret }) => useSecrets || !isSecret);
    const reach = (column, row, distance) => {
      const index = row * this.columns + column;
      if (distances[index] <= distance) return;
      distances[index] = distance;
      queue.push({ column, row });
    };
    for (let next = 0; next < queue.length; next += 1) {
      const { column, row } = queue[next];
      const distance = distances[row * this.columns + column];
      for (const [dx, dz] of this.openSides(column, row)) {
        // Whoever steps on the start of a ride is carried off, so nobody can walk across it.
        if (this.rideFrom(column + dx, row + dz)) continue;
        reach(column + dx, row + dz, distance + this.stepCost(column + dx, row + dz, -dz));
      }
      for (const { start, end, costInTiles } of rides) {
        if (end.column !== column || end.row !== row) continue;
        reach(start.column, start.row, distance + costInTiles);
      }
    }
    return distances;
  }

  /** The cost, in tiles, of leaving a tile with a step of `dz` rows, or of none sideways. */
  stepCost(column, row, dz) {
    const direction = ESCALATORS[this.tileAt(column, row)] ?? 0;
    // Handrails keep everybody on the escalator they are on.
    if (direction !== 0 && dz === 0) return Infinity;
    return direction * dz < 0 ? 1 + WRONG_WAY_TILES : 1;
  }

  walkingDistance(x, z, targets) {
    const { column, row } = this.toTile(x, z);
    return this.distancesTo(targets)[row * this.columns + column];
  }

  /** Pushes a circular body out of solid tiles. Returns the speed at which it hit something. */
  resolveCollision(body, radius) {
    let impact = 0;
    const { column, row } = this.toTile(body.x, body.z);
    for (let r = row - 1; r <= row + 1; r += 1) {
      for (let c = column - 1; c <= column + 1; c += 1) {
        if (!this.isSolid(c, r)) continue;
        const nearestX = clamp(body.x, c * TILE_SIZE, (c + 1) * TILE_SIZE);
        const nearestZ = clamp(body.z, r * TILE_SIZE, (r + 1) * TILE_SIZE);
        const offsetX = body.x - nearestX;
        const offsetZ = body.z - nearestZ;
        const distance = Math.hypot(offsetX, offsetZ);
        if (distance >= radius) continue;
        if (distance === 0) {
          this.pushOutOfTile(body, c, r, radius);
          continue;
        }
        const normalX = offsetX / distance;
        const normalZ = offsetZ / distance;
        body.x = nearestX + normalX * radius;
        body.z = nearestZ + normalZ * radius;
        const approach = body.vx * normalX + body.vz * normalZ;
        if (approach >= 0) continue;
        body.vx -= normalX * approach;
        body.vz -= normalZ * approach;
        impact = Math.max(impact, -approach);
      }
    }
    this.keepBetweenHandrails(body, radius);
    return impact;
  }

  /** Escalators are one tile wide, and those next to each other are separated by a handrail. */
  keepBetweenHandrails(body, radius) {
    const { column, row } = this.toTile(body.x, body.z);
    if (!(this.tileAt(column, row) in ESCALATORS)) return;
    const left = column * TILE_SIZE + radius;
    const right = (column + 1) * TILE_SIZE - radius;
    const x = clamp(body.x, left, right);
    if (x === body.x) return;
    body.x = x;
    body.vx = 0;
  }

  /** Frees a body whose centre was knocked into a solid tile, through the nearest open side. */
  pushOutOfTile(body, column, row, radius) {
    const { x, z } = this.centre(column, row);
    const depthTowards = ([dx, dz]) => TILE_SIZE / 2 - (body.x - x) * dx - (body.z - z) * dz;
    const [nearest] = this.openSides(column, row).sort((a, b) => depthTowards(a) - depthTowards(b));
    if (!nearest) return;
    const [dx, dz] = nearest;
    const distance = depthTowards(nearest) + radius;
    body.x += dx * distance;
    body.z += dz * distance;
    if (dx !== 0) body.vx = 0;
    else body.vz = 0;
  }

  /** Whether a body can travel straight between two points without being caught by a ride. */
  isPathClear(from, to, radius) {
    const sampleSpacing = 0.4;
    const length = Math.hypot(to.x - from.x, to.z - from.z);
    const samples = Math.ceil(length / sampleSpacing);
    const goal = this.toTile(to.x, to.z);
    for (let sample = 1; sample <= samples; sample += 1) {
      const share = sample / samples;
      const x = from.x + (to.x - from.x) * share;
      const z = from.z + (to.z - from.z) * share;
      const blocked = [-radius, radius].some((dx) =>
        [-radius, radius].some((dz) => SOLID_TILES.has(this.symbolAt(x + dx, z + dz))),
      );
      const { column, row } = this.toTile(x, z);
      const isGoal = column === goal.column && row === goal.row;
      const isWrongWay = this.escalatorSpeedAt(x, z) * (to.z - from.z) < 0;
      if (blocked || isWrongWay || (!isGoal && this.rideFrom(column, row))) return false;
    }
    return true;
  }
}

export function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value));
}

function farthestFrom(chosen, candidates) {
  const spacing = (tile) =>
    Math.min(...chosen.map((other) => Math.hypot(other.x - tile.x, other.z - tile.z)));
  return candidates.reduce((best, tile) => (spacing(tile) > spacing(best) ? tile : best));
}

function contains({ columns, rows }, column, row) {
  return column >= columns[0] && column <= columns[1] && row >= rows[0] && row <= rows[1];
}
