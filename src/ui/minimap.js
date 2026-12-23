import { RACER_COLORS } from '../view/racerModel.js';
import { cssColor, element } from './dom.js';

const TILE_PIXELS = 12;
const TILE_COLORS = {
  '#': '#1d2433',
  S: '#7b88a3',
  C: '#1f8f55',
  X: '#3ecf7a',
  '~': '#a9ecff',
  R: '#79b356',
  s: '#ffc22e',
};
const FLOOR_COLOR = '#f7f0dc';
const BELT_COLOR = '#c9c2b0';

/** A small map that shows the store, the racers and the products one player still needs. */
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
      const isBelt = '<>^v'.includes(tile);
      pen.fillStyle = TILE_COLORS[tile] ?? (isBelt ? BELT_COLOR : FLOOR_COLOR);
      pen.fillRect(column * TILE_PIXELS, row * TILE_PIXELS, TILE_PIXELS, TILE_PIXELS);
    });
  }

  draw() {
    const { match, racer, pen } = this;
    pen.drawImage(this.background, 0, 0);
    for (const display of match.floor.displays) {
      if (match.rules.needs(racer, display.productId)) this.dot(display, 7, '#ff9d00');
    }
    match.robots.forEach((robot) => this.dot(robot, 5, '#6b7280'));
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
