import { CART_RADIUS } from './constants.js';

const LOOK_AHEAD_TILES = 7;

/** Returns the target group (a list of tiles) that is closest on foot, or null. */
export function nearestTargets(floor, position, targetGroups) {
  let best = null;
  let bestDistance = Infinity;
  for (const targets of targetGroups) {
    const distance = floor.walkingDistance(position.x, position.z, targets);
    if (distance >= bestDistance) continue;
    best = targets;
    bestDistance = distance;
  }
  return best;
}

/** The farthest point on the shortest route that can be reached in a straight line. */
export function nextWaypoint(floor, position, targets, options) {
  const distances = floor.distancesTo(targets, options);
  let { column, row } = floor.toTile(position.x, position.z);
  let waypoint = floor.centre(column, row);
  for (let step = 0; step < LOOK_AHEAD_TILES; step += 1) {
    // The route continues in the air from here.
    if (step > 0 && floor.rideFrom(column, row)) break;
    const next = downhillNeighbour(floor, distances, column, row);
    if (!next) break;
    const point = floor.centre(next.column, next.row);
    // The first tile is always accepted: a cart hugging a shelf has no clear line anywhere.
    if (step > 0 && !floor.isPathClear(position, point, CART_RADIUS)) break;
    ({ column, row } = next);
    waypoint = point;
  }
  // Loose products can lie anywhere on their tile, out of reach from its centre.
  const goal = targets.find((target) => target.column === column && target.row === row);
  return goal?.x === undefined ? waypoint : { x: goal.x, z: goal.z };
}

/** The next tile on the shortest route, or null at its end. */
export function downhillNeighbour(floor, distances, column, row) {
  let best = null;
  let bestDistance = Infinity;
  for (const [dx, dz] of floor.openSides(column, row)) {
    const next = { column: column + dx, row: row + dz };
    const left = distances[next.row * floor.columns + next.column];
    const distance = left + floor.stepCost(column, row, dz);
    if (left >= distances[row * floor.columns + column] || distance >= bestDistance) continue;
    best = next;
    bestDistance = distance;
  }
  return best;
}

export function headingTowards(from, to) {
  return Math.atan2(-(to.x - from.x), -(to.z - from.z));
}

/** Signed shortest turn between two headings, from -PI to PI. */
export function turnBetween(from, to) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}
