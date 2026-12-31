import { RIDES, TILE_SIZE } from './constants.js';
import { headingTowards } from './navigation.js';

/**
 * A one-way shortcut through the air. Both kinds share an interface: start, end, seconds and
 * positionAt(share), where share runs from 0 at the start to 1 at the end.
 */
export function createRide(floor, { kind, from, to, tubeHeight }, index) {
  const start = describeTile(floor, from);
  const end = describeTile(floor, to);
  const path = kind === 'vacuum' ? tubePath(start, end, tubeHeight) : arcPath(start, end);
  const seconds = path.length / RIDES[kind].speed;
  return {
    index,
    kind,
    // Known to those who have found it, but not marked anywhere.
    isSecret: kind === 'trapdoor',
    start,
    end,
    seconds,
    heading: headingTowards(start, end),
    // What the ride costs in route planning, as the number of tiles walked in the same time.
    costInTiles: (seconds * RIDES.walkingSpeed) / TILE_SIZE,
    ...path,
  };
}

function describeTile(floor, [column, row]) {
  const { x, z } = floor.centre(column, row);
  return { column, row, x, z, height: floor.heightAt(x, z) };
}

/** Straight up, across at the height of the tube and straight down again. */
function tubePath(start, end, tubeHeight) {
  const corners = [start, { ...start, height: tubeHeight }, { ...end, height: tubeHeight }, end];
  const legs = corners.slice(1).map((corner, index) => distance3d(corners[index], corner));
  const length = legs.reduce((sum, leg) => sum + leg, 0);
  const positionAt = (share) => {
    let travelled = share * length;
    let leg = 0;
    while (leg < legs.length - 1 && travelled > legs[leg]) {
      travelled -= legs[leg];
      leg += 1;
    }
    return between(corners[leg], corners[leg + 1], Math.min(1, travelled / legs[leg]));
  };
  return { corners, length, positionAt };
}

function arcPath(start, end) {
  const { apex } = RIDES.trapdoor;
  const positionAt = (share) => {
    const position = between(start, end, share);
    // A parabola that is zero at both ends and reaches `apex` halfway.
    return { ...position, height: position.height + 4 * apex * share * (1 - share) };
  };
  return { length: distance3d(start, end), positionAt };
}

function between(a, b, share) {
  return {
    x: a.x + (b.x - a.x) * share,
    z: a.z + (b.z - a.z) * share,
    height: a.height + (b.height - a.height) * share,
  };
}

function distance3d(a, b) {
  return Math.hypot(b.x - a.x, b.z - a.z, b.height - a.height);
}
