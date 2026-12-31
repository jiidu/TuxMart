import { DEPARTMENT_BY_ID } from '../data/departments.js';
import { RACER_COLORS } from '../view/racerModel.js';
import { cssColor, element } from './dom.js';

const TILE_PIXELS = 12;
const TILE_COLORS = {
  '#': '#1d2433',
  S: '#7b88a3',
  I: '#7b88a3',
  C: '#1f8f55',
  X: '#3ecf7a',
  R: '#79b356',
  F: '#4fb8e0',
};
const FLOOR_COLOR = '#f7f0dc';
const BELT_COLOR = '#c9c2b0';
const RIDE_COLORS = { vacuum: '#e0453a', catapult: '#9a5bd6' };

/** A small map with the departments in their colours, the racers and whatever lies on the floor. */
export class Minimap {
  constructor(match, racer) {
    this.match = match;
    this.racer = racer;
    const { columns, rows, width } = match.floor;
    const size = { width: columns * TILE_PIXELS, height: rows * TILE_PIXELS };
    this.canvas = element('canvas', { className: 'minimap', ...size });
    this.pen = this.canvas.getContext('2d');
    this.background = element('canvas', size);
    this.pixelsPerMetre = size.width / width;
    this.drawBackground();
  }

  drawBackground() {
    const pen = this.background.getContext('2d');
    this.match.floor.forEachTile((tile, column, row) => {
      const isBelt = '^v'.includes(tile);
      const department = tile === 'S' && this.match.floor.departmentAt(column, row);
      const shelfColor = department && cssColor(DEPARTMENT_BY_ID[department.id].color);
      pen.fillStyle = shelfColor || (TILE_COLORS[tile] ?? (isBelt ? BELT_COLOR : FLOOR_COLOR));
      pen.fillRect(column * TILE_PIXELS, row * TILE_PIXELS, TILE_PIXELS, TILE_PIXELS);
    });
    this.match.floor.rides.forEach((ride) => this.drawRide(pen, ride));
  }

  /** A dashed line from a square, where the ride starts, to a ring, where it ends. */
  drawRide(pen, { kind, start, end }) {
    const scale = this.pixelsPerMetre;
    const [startX, startY, endX, endY] = [start.x, start.z, end.x, end.z].map((v) => v * scale);
    pen.strokeStyle = RIDE_COLORS[kind];
    pen.fillStyle = RIDE_COLORS[kind];
    pen.lineWidth = 3;
    pen.setLineDash([7, 5]);
    pen.beginPath();
    pen.moveTo(startX, startY);
    pen.lineTo(endX, endY);
    pen.stroke();
    pen.setLineDash([]);
    pen.fillRect(startX - 7, startY - 7, 14, 14);
    pen.beginPath();
    pen.arc(endX, endY, 6, 0, Math.PI * 2);
    pen.stroke();
  }

  draw() {
    const { match, racer, pen } = this;
    pen.drawImage(this.background, 0, 0);
    match.floorItems.forEach((item) => this.dot(item, 5, '#ff5a3c'));
    match.robots.forEach((robot) => this.dot(robot, 5, '#6b7280'));
    if (racer.parkedCart) this.dot(racer.parkedCart, 7, '#ffffff');
    for (const other of match.racers) {
      this.dot(other, other === racer ? 9 : 6, cssColor(RACER_COLORS[other.id]));
    }
  }

  dot({ x, z }, radius, color) {
    const { pen, pixelsPerMetre } = this;
    pen.beginPath();
    pen.arc(x * pixelsPerMetre, z * pixelsPerMetre, radius, 0, Math.PI * 2);
    pen.fillStyle = color;
    pen.fill();
    pen.lineWidth = 2.5;
    pen.strokeStyle = '#1d2433';
    pen.stroke();
  }
}
