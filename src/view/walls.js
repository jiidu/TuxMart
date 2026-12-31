import * as THREE from 'three';
import { DEPARTMENT_BY_ID } from '../data/departments.js';
import { TEXTS } from '../data/texts.js';
import { TILE_SIZE } from '../sim/constants.js';
import { MURAL, MURALS } from './murals.js';
import { canvasTexture, paint } from './primitives.js';
import { CHECKOUT_COLOR, cssColorOf } from './signage.js';

const STOREY_HEIGHT = 3;
const PANEL_WIDTH = 5;
const PIXELS_PER_METRE = 100;
// What stands along the walls, one after another.
const FIXTURES = ['fridge', 'fridge', 'plain', 'door', 'plain', 'fridge', 'notices', 'plain'];
const BAND = { height: 0.62, middle: 2.55, repeat: 10 };
const BAND_ABOVE_MURAL = MURAL.height - BAND.height / 2;
// Above 1 the walls look lit even where the sun does not reach.
const BRIGHTNESS = 1.15;
const PLASTER = '#f1ebdc';
const FRAME = '#8b949c';
const GOODS = ['#d9483b', '#f0b93c', '#3f9a8f', '#4f77c4', '#ece5d2', '#87b551'];

/**
 * The inside of a supermarket. The outer walls are painted with the world of each department, and
 * the lower ones between the storeys have fridges, notice boards and staff doors. A band carries
 * the colour and the name of the department.
 */
export class Walls {
  constructor(floor) {
    this.floor = floor;
    this.plaster = wallMaterial(PANEL_WIDTH, drawPlaster);
    this.fixtures = wallMaterial(PANEL_WIDTH * FIXTURES.length, (pen) =>
      FIXTURES.forEach((fixture, index) => {
        pen.save();
        pen.translate(index * PANEL_WIDTH, 0);
        drawPanel(pen);
        FIXTURE_PAINTERS[fixture]?.(pen);
        pen.restore();
      }),
    );
    this.bands = new Map();
    this.murals = new Map();
  }

  /** Everything between the floor and `top` around the whole store, seen from inside. */
  createOuterWalls(top) {
    const { columns, rows } = this.floor;
    const across = range(1, columns - 2);
    const along = range(1, rows - 2);
    return [
      ...this.createSide({ tiles: across.map((c) => [c, 1]), face: [0, -1], top, isOuter: true }),
      ...this.createSide({
        tiles: across.map((c) => [c, rows - 2]),
        face: [0, 1],
        top,
        isOuter: true,
      }),
      ...this.createSide({ tiles: along.map((r) => [1, r]), face: [-1, 0], top, isOuter: true }),
      ...this.createSide({
        tiles: along.map((r) => [columns - 2, r]),
        face: [1, 0],
        top,
        isOuter: true,
      }),
    ];
  }

  /** The sides of a raised storey, as seen from the lower storeys next to it. */
  createStoreySides({ columns, rows, height }) {
    const across = range(...columns);
    const along = range(...rows);
    const sides = [
      { tiles: across.map((c) => [c, rows[0] - 1]), face: [0, 1] },
      { tiles: across.map((c) => [c, rows[1] + 1]), face: [0, -1] },
      { tiles: along.map((r) => [columns[0] - 1, r]), face: [1, 0] },
      { tiles: along.map((r) => [columns[1] + 1, r]), face: [-1, 0] },
    ];
    return sides.flatMap((side) => this.createSide({ ...side, top: height }));
  }

  /** `tiles` run along the wall on the side it is seen from; `face` points at the wall. */
  createSide({ tiles, face: [dx, dz], top, isOuter = false }) {
    const runs = this.findRuns(tiles, top);
    return runs.flatMap(({ from, to, base, departmentId, hasFixtures }) => {
      const [start, end] = [from, to].map(([column, row]) => this.floor.centre(column, row));
      const width = Math.abs(end.x - start.x) + Math.abs(end.z - start.z) + TILE_SIZE;
      const turn = Math.atan2(-dx, -dz);
      const at = (offset) => ({
        x: (start.x + end.x) / 2 + dx * (TILE_SIZE / 2 - offset),
        z: (start.z + end.z) / 2 + dz * (TILE_SIZE / 2 - offset),
        turn,
        width,
      });
      if (isOuter && departmentId) return this.createMural({ at, base, top, departmentId });
      const plasterFrom = hasFixtures ? base + STOREY_HEIGHT : base;
      const faces = [];
      if (plasterFrom < top) {
        const size = { bottom: plasterFrom, height: top - plasterFrom };
        faces.push(wallFace(this.plaster, { ...at(0.01), ...size }));
      }
      if (!hasFixtures) return faces;
      faces.push(wallFace(this.fixtures, { ...at(0.04), bottom: base, height: STOREY_HEIGHT }));
      if (departmentId || isOuter) {
        const bottom = base + BAND.middle - BAND.height / 2;
        const size = { bottom, height: BAND.height };
        faces.push(wallFace(this.bandOf(departmentId), { ...at(0.07), ...size }));
      }
      return faces;
    });
  }

  /** The painting, with the band along its top, and plain colour from there on. */
  createMural({ at, base, top, departmentId }) {
    const band = { bottom: base + BAND_ABOVE_MURAL - BAND.height / 2, height: BAND.height };
    const faces = [
      wallFace(this.muralOf(departmentId), { ...at(0.01), bottom: base, height: MURAL.height }),
      wallFace(this.bandOf(departmentId), { ...at(0.04), ...band }),
    ];
    const bottom = base + MURAL.height;
    if (bottom < top) {
      const size = { bottom, height: top - bottom };
      faces.push(wallFace(paint(MURALS[departmentId].above), { ...at(0.01), ...size }));
    }
    return faces;
  }

  muralOf(departmentId) {
    if (!this.murals.has(departmentId)) {
      const material = wallMaterial(MURAL.width, MURALS[departmentId].paint, MURAL.height);
      this.murals.set(departmentId, material);
    }
    return this.murals.get(departmentId);
  }

  /** Splits a wall where the floor in front of it or its department changes. */
  findRuns(tiles, top) {
    const { floor } = this;
    const runs = [];
    for (const [column, row] of tiles) {
      const { x, z } = floor.centre(column, row);
      const isOutside = column < 1 || row < 1 || column > floor.columns - 2 || row > floor.rows - 2;
      const base = Math.floor(floor.heightAt(x, z) / STOREY_HEIGHT + 0.01) * STOREY_HEIGHT;
      if (isOutside || base >= top) continue;
      const departmentId = floor.departmentAt(column, row)?.id;
      const hasFixtures = floor.escalatorSpeedAt(x, z) === 0;
      const key = `${base}|${departmentId}|${hasFixtures}`;
      const last = runs.at(-1);
      const isNext = last && Math.abs(column - last.to[0]) + Math.abs(row - last.to[1]) === 1;
      if (isNext && last.key === key) last.to = [column, row];
      else
        runs.push({ key, from: [column, row], to: [column, row], base, departmentId, hasFixtures });
    }
    return runs;
  }

  /** The hall of the checkouts is the only place at the outer walls without a department. */
  bandOf(departmentId) {
    if (!this.bands.has(departmentId)) {
      const color = DEPARTMENT_BY_ID[departmentId]?.color ?? CHECKOUT_COLOR;
      const name = TEXTS.departments[departmentId]?.toUpperCase() ?? TEXTS.signs.checkout;
      this.bands.set(
        departmentId,
        wallMaterial(
          BAND.repeat,
          (pen) => {
            pen.fillStyle = cssColorOf(color);
            pen.fillRect(0, 0, BAND.repeat, BAND.height);
            pen.fillStyle = '#ffffff';
            pen.font = '900 0.46px "Arial Narrow", Arial, sans-serif';
            pen.textAlign = 'center';
            pen.textBaseline = 'middle';
            pen.fillText(name, BAND.repeat / 2, BAND.height * 0.54);
          },
          BAND.height,
        ),
      );
    }
    return this.bands.get(departmentId);
  }
}

function range(first, last) {
  return Array.from({ length: last - first + 1 }, (_, index) => first + index);
}

/** A repeating picture; `draw` works in metres from the top left corner. */
function wallMaterial(width, draw, height = STOREY_HEIGHT) {
  const size = [width * PIXELS_PER_METRE, height * PIXELS_PER_METRE];
  const texture = canvasTexture(...size, (pen) => {
    pen.scale(PIXELS_PER_METRE, PIXELS_PER_METRE);
    draw(pen);
  });
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  // How many metres one repeat covers; read by wallFace.
  texture.userData = { width, height };
  // Walls fill much of the picture, so each pixel of them has to be cheap.
  texture.anisotropy = 2;
  const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.8 });
  material.color.setScalar(BRIGHTNESS);
  return material;
}

/** An upright stretch of wall. With `turn` 0 it faces south. */
function wallFace(material, { x, z, turn, width, bottom, height }) {
  const face = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  const { uv } = face.geometry.attributes;
  const repeat = material.map?.userData ?? { width, height };
  for (let index = 0; index < uv.count; index += 1) {
    uv.setXY(
      index,
      (uv.getX(index) * width) / repeat.width,
      (uv.getY(index) * height) / repeat.height,
    );
  }
  face.position.set(x, bottom + height / 2, z);
  face.rotation.y = turn;
  face.receiveShadow = true;
  return face;
}

function drawPlaster(pen) {
  pen.fillStyle = PLASTER;
  pen.fillRect(0, 0, PANEL_WIDTH, STOREY_HEIGHT);
  pen.fillStyle = 'rgba(60, 50, 30, 0.13)';
  for (const seam of [0, PANEL_WIDTH / 2]) pen.fillRect(seam, 0, 0.03, STOREY_HEIGHT);
}

/** The lowest storey of a wall also has a steel bumper rail for the carts and a dark skirting. */
function drawPanel(pen) {
  drawPlaster(pen);
  pen.fillStyle = '#d8cfba';
  pen.fillRect(0, 1.95, PANEL_WIDTH, STOREY_HEIGHT - 1.95);
  pen.fillStyle = '#a4abb2';
  pen.fillRect(0, 2.2, PANEL_WIDTH, 0.16);
  pen.fillStyle = '#dfe4e8';
  pen.fillRect(0, 2.2, PANEL_WIDTH, 0.04);
  pen.fillStyle = '#4b5058';
  pen.fillRect(0, 2.84, PANEL_WIDTH, 0.16);
}

const FIXTURE_PAINTERS = {
  /** Glass doors with lit shelves behind them. */
  fridge(pen) {
    const [left, top, width, height] = [0.15, 0.82, 4.7, 2.1];
    pen.fillStyle = '#e9edf0';
    pen.fillRect(left, top, width, height);
    pen.fillStyle = '#5c646c';
    pen.fillRect(left, top + height - 0.22, width, 0.22);
    const doors = 4;
    const doorWidth = (width - 0.2) / doors;
    for (let door = 0; door < doors; door += 1) {
      const x = left + 0.1 + door * doorWidth;
      pen.fillStyle = '#dff4fb';
      pen.fillRect(x + 0.05, top + 0.12, doorWidth - 0.1, height - 0.42);
      drawFridgeShelves(pen, { x: x + 0.1, top: top + 0.12, width: doorWidth - 0.2, door });
      pen.fillStyle = 'rgba(255, 255, 255, 0.32)';
      pen.beginPath();
      pen.moveTo(x + 0.2, top + 0.12);
      pen.lineTo(x + 0.5, top + 0.12);
      pen.lineTo(x + 0.3, top + 1.8);
      pen.lineTo(x + 0.08, top + 1.8);
      pen.fill();
      pen.strokeStyle = FRAME;
      pen.lineWidth = 0.05;
      pen.strokeRect(x + 0.05, top + 0.12, doorWidth - 0.1, height - 0.42);
      pen.fillStyle = '#50575e';
      pen.fillRect(x + doorWidth - 0.17, top + 0.75, 0.05, 0.5);
    }
  },

  /** Swinging doors for the staff, with round windows and kick plates. */
  door(pen) {
    const [left, top, width, height] = [1.4, 0.8, 2.2, 2.2];
    pen.fillStyle = '#8b949c';
    pen.fillRect(left - 0.1, top - 0.1, width + 0.2, height + 0.1);
    for (const x of [left, left + width / 2]) {
      pen.fillStyle = '#c9d0d6';
      pen.fillRect(x + 0.02, top, width / 2 - 0.04, height);
      pen.fillStyle = '#9aa3ab';
      pen.fillRect(x + 0.02, top + height - 0.5, width / 2 - 0.04, 0.5);
      pen.fillStyle = '#3f5566';
      pen.beginPath();
      pen.arc(x + width / 4, top + 0.6, 0.24, 0, Math.PI * 2);
      pen.fill();
    }
    pen.fillStyle = '#2c5f8a';
    pen.fillRect(3.85, 1.2, 0.95, 0.42);
    pen.fillStyle = '#ffffff';
    pen.font = '700 0.2px Arial, sans-serif';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillText(TEXTS.signs.staffOnly, 4.33, 1.42, 0.85);
  },

  /** A cork board with leaflets, and a fire extinguisher next to it. */
  notices(pen) {
    pen.fillStyle = '#8a5a34';
    pen.fillRect(0.8, 0.88, 2.4, 1.05);
    pen.fillStyle = '#d2a468';
    pen.fillRect(0.87, 0.95, 2.26, 0.91);
    const leaflets = ['#ffffff', '#ffe27a', '#bfe3d0', '#f6b8a8', '#ffffff', '#c5d6f2'];
    leaflets.forEach((color, index) => {
      pen.fillStyle = color;
      pen.fillRect(0.98 + index * 0.36, 1.02 + (index % 3) * 0.13, 0.28, 0.4);
      pen.fillStyle = '#00000050';
      pen.fillRect(1.02 + index * 0.36, 1.1 + (index % 3) * 0.13, 0.2, 0.04);
      pen.fillRect(1.02 + index * 0.36, 1.18 + (index % 3) * 0.13, 0.16, 0.04);
    });
    pen.fillStyle = '#d3261f';
    pen.fillRect(4, 1.55, 0.26, 0.62);
    pen.fillStyle = '#22262b';
    pen.fillRect(4.07, 1.42, 0.12, 0.14);
  },
};

function drawFridgeShelves(pen, { x, top, width, door }) {
  const shelves = 4;
  const packs = 5;
  for (let shelf = 0; shelf < shelves; shelf += 1) {
    const bottom = top + 0.4 + shelf * 0.42;
    for (let pack = 0; pack < packs; pack += 1) {
      pen.fillStyle = GOODS[(door + shelf * 2 + (pack >> 1)) % GOODS.length];
      const height = 0.22 + ((door + shelf + pack) % 3) * 0.04;
      pen.fillRect(x + (pack * width) / packs, bottom - height, (width / packs) * 0.8, height);
    }
    pen.fillStyle = '#aab6bd';
    pen.fillRect(x - 0.03, bottom, width + 0.06, 0.04);
  }
}
