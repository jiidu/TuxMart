import * as THREE from 'three';
import { PRODUCTS } from '../data/products.js';
import { TEXTS } from '../data/texts.js';
import { TILE_SIZE } from '../sim/constants.js';
import { shuffled } from '../sim/random.js';
import { ball, box, canvasTexture, cylinder, group, merged, paint, sign } from './primitives.js';

const STOREY_HEIGHT = 3;
// One picture of shop fronts covers this many metres of wall and one storey.
const SHOPS_WIDTH = 40;
const ADVERT = { width: 4.4, height: 1.65, spacing: 14, middle: 2.3 };
const ADVERT_COLORS = [
  ['#ffd23a', '#b3201c'],
  ['#1f8f8a', '#fff6df'],
  ['#e8452f', '#fff6df'],
  ['#3b3f9e', '#ffe16a'],
];
const FLAG_COLORS = [0xff5a3c, 0xffc22e, 0x19b5a5, 0xfff8e6, 0x9a6bff];

/** A wall material with a row of lit shop fronts, repeated on every storey. */
export function createShopFronts(wallColor) {
  const { shops } = TEXTS.signs;
  const texture = canvasTexture(4096, 308, (pen, width, height) => {
    const metre = height / STOREY_HEIGHT;
    const shopWidth = width / shops.length;
    pen.fillStyle = `#${new THREE.Color(wallColor).getHexString()}`;
    pen.fillRect(0, 0, width, height);
    shops.forEach((name, index) => {
      pen.save();
      pen.translate(index * shopWidth, 0);
      drawShop(pen, { name, index, width: shopWidth, height, metre });
      pen.restore();
    });
  });
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.7,
    emissive: 0xffffff,
    emissiveMap: texture,
    emissiveIntensity: 0.22,
  });
}

function drawShop(pen, { name, index, width, height, metre }) {
  const [paper, ink] = ADVERT_COLORS[index % ADVERT_COLORS.length];
  const left = 0.35 * metre;
  const right = width - left;
  const top = 0.95 * metre;
  const bottom = height - 0.3 * metre;
  // Pillars between the shops.
  pen.fillStyle = 'rgba(255, 255, 255, 0.16)';
  pen.fillRect(0, 0, 0.18 * metre, height);
  pen.fillRect(width - 0.18 * metre, 0, 0.18 * metre, height);
  const light = pen.createLinearGradient(0, top, 0, bottom);
  light.addColorStop(0, '#fff3cf');
  light.addColorStop(1, '#e0a860');
  pen.fillStyle = light;
  pen.fillRect(left, top, right - left, bottom - top);
  drawWindowDisplay(pen, { index, left, right, bottom, metre });
  // The glass is split by a frame, and the door is on one side.
  pen.strokeStyle = '#26324a';
  pen.lineWidth = 0.07 * metre;
  const door = index % 2 === 0 ? right - metre : left + metre;
  pen.strokeRect(left, top, right - left, bottom - top);
  pen.beginPath();
  pen.moveTo(door, top);
  pen.lineTo(door, bottom);
  pen.stroke();
  const stripes = 12;
  const stripeWidth = (right - left) / stripes;
  for (let stripe = 0; stripe < stripes; stripe += 1) {
    pen.fillStyle = stripe % 2 === 0 ? paper : '#fff8e6';
    pen.beginPath();
    pen.rect(left + stripe * stripeWidth, top - 0.1 * metre, stripeWidth, 0.28 * metre);
    pen.arc(left + (stripe + 0.5) * stripeWidth, top + 0.18 * metre, stripeWidth / 2, 0, Math.PI);
    pen.fill();
  }
  pen.fillStyle = paper;
  pen.fillRect(left, 0.28 * metre, right - left, 0.56 * metre);
  pen.fillStyle = ink;
  pen.font = `900 ${0.42 * metre}px "Arial Narrow", Arial, sans-serif`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText(name, width / 2, 0.57 * metre, (right - left) * 0.92);
}

/** Simple silhouettes of whatever the shop sells. */
function drawWindowDisplay(pen, { index, left, right, bottom, metre }) {
  const colors = ['#7a4a5e', '#3f6f7d', '#8a5a2e', '#4d5a8f'];
  const items = 7;
  for (let item = 0; item < items; item += 1) {
    const x = left + ((item + 0.5) * (right - left)) / items;
    const size = (0.22 + ((item * 3 + index) % 4) * 0.07) * metre;
    pen.fillStyle = colors[(item + index) % colors.length];
    pen.beginPath();
    if ((item + index) % 3 === 0) pen.arc(x, bottom - size, size * 0.8, 0, Math.PI * 2);
    else pen.rect(x - size / 2, bottom - size * 2, size, size * 2);
    pen.fill();
  }
  pen.fillStyle = '#6b4a30';
  pen.fillRect(left, bottom - 0.14 * metre, right - left, 0.14 * metre);
}

/** An upright stretch of wall. `turn` 0 faces south; storeys line up with the picture. */
export function wallFace(material, { x, z, turn, width, height }) {
  const face = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  const { uv } = face.geometry.attributes;
  for (let index = 0; index < uv.count; index += 1) {
    uv.setXY(index, (uv.getX(index) * width) / SHOPS_WIDTH, (uv.getY(index) * height) / 3);
  }
  face.position.set(x, height / 2, z);
  face.rotation.y = turn;
  face.receiveShadow = true;
  return face;
}

/** Adverts for real products along the four outer walls. */
export function createAdverts(floor, random, studio) {
  const products = shuffled(random, PRODUCTS);
  const inside = TILE_SIZE + 0.06;
  const { width, depth } = floor;
  const walls = [
    { length: width, turn: 0, at: (along) => [along, inside] },
    { length: width, turn: Math.PI, at: (along) => [along, depth - inside] },
    { length: depth, turn: Math.PI / 2, at: (along) => [inside, along] },
    { length: depth, turn: -Math.PI / 2, at: (along) => [width - inside, along] },
  ];
  const adverts = walls.flatMap(({ length, turn, at }) => {
    const count = Math.floor((length - TILE_SIZE * 2) / ADVERT.spacing);
    return Array.from({ length: count }, (_, index) => {
      const [x, z] = at(((index + 0.5) * length) / count);
      return { x, z, turn };
    });
  });
  return adverts.map(({ x, z, turn }, index) => {
    const product = products[index % products.length];
    const advert = createAdvert(product.id, ADVERT_COLORS[index % ADVERT_COLORS.length], studio);
    advert.position.set(x, floor.heightAt(x, z) + ADVERT.middle, z);
    advert.rotation.y = turn;
    return advert;
  });
}

function createAdvert(productId, [paper, ink], studio) {
  const { brand, slogan } = TEXTS.products[productId];
  const texture = canvasTexture(640, 240, (pen, width, height) => {
    pen.fillStyle = paper;
    pen.fillRect(0, 0, width, height);
    pen.fillStyle = 'rgba(255, 255, 255, 0.22)';
    pen.beginPath();
    pen.arc(height / 2, height / 2, height * 0.46, 0, Math.PI * 2);
    pen.fill();
    pen.drawImage(studio.photographProduct(productId), 10, 10, height - 20, height - 20);
    pen.fillStyle = ink;
    pen.textBaseline = 'middle';
    pen.font = 'italic 900 62px "Arial Narrow", Arial, sans-serif';
    pen.fillText(brand, height + 6, height * 0.4, width - height - 26);
    pen.font = '700 30px "Arial Narrow", Arial, sans-serif';
    pen.fillText(slogan, height + 6, height * 0.68, width - height - 26);
    pen.strokeStyle = ink;
    pen.lineWidth = 8;
    pen.strokeRect(4, 4, width - 8, height - 8);
  });
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    emissive: 0xffffff,
    emissiveMap: texture,
    emissiveIntensity: 0.35,
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(ADVERT.width, ADVERT.height), material);
}

/** Names the departments above the larger blocks of shelves. */
export function createDepartmentSigns(floor, shelfHeight) {
  const { departments } = TEXTS.signs;
  const smallestBlock = 3;
  const clearance = TILE_SIZE;
  const isClear = ({ x, z }) =>
    floor.displays.every((display) => Math.hypot(display.x - x, display.z - z) > clearance);
  const spots = shelfBlocks(floor)
    .filter(({ columns }) => columns >= smallestBlock)
    .filter(isClear);
  return spots.map(({ x, z }, index) => {
    const base = floor.heightAt(x, z) + shelfHeight;
    const options = { width: 2.6, height: 0.55, background: '#fff8e6', color: '#1d5f5b' };
    const front = sign(departments[index % departments.length], options);
    front.position.z = 0.04;
    const back = front.clone();
    back.position.z = -0.04;
    back.rotation.y = Math.PI;
    const posts = merged(
      group(
        ...[-1, 1].map((side) => cylinder(0.03, 0.03, 0.9, 0x8a939c, [side * 1.1, -0.45, 0], 6)),
        box([2.66, 0.61, 0.06], 0x1d5f5b, [0, 0, 0], 0),
      ),
    );
    const result = group(front, back, posts);
    result.position.set(x, base + 1.05, z);
    return result;
  });
}

/** Rectangles of shelves, found from their north-western corners. */
function shelfBlocks(floor) {
  const isShelf = (column, row) => floor.tileAt(column, row) === 'S';
  return floor
    .findTiles('S')
    .filter(({ column, row }) => !isShelf(column - 1, row) && !isShelf(column, row - 1))
    .map(({ column, row }) => {
      let [columns, rows] = [1, 1];
      while (isShelf(column + columns, row)) columns += 1;
      while (isShelf(column, row + rows)) rows += 1;
      return { columns, ...floor.centre(column + (columns - 1) / 2, row + (rows - 1) / 2) };
    });
}

/** Strings of little flags hanging between two points. */
export function createBunting(floor, strings) {
  const flagsPerString = 26;
  const sag = 1.1;
  const flags = strings.flatMap(({ from, to, height }) => {
    const [start, end] = [from, to].map(([column, row]) => floor.centre(column, row));
    const turn = Math.atan2(start.z - end.z, end.x - start.x);
    return Array.from({ length: flagsPerString }, (_, index) => {
      const share = (index + 0.5) / flagsPerString;
      const flag = cylinder(0.24, 0, 0.42, FLAG_COLORS[index % FLAG_COLORS.length], [0, 0, 0], 3);
      flag.scale.z = 0.12;
      flag.position.set(
        start.x + (end.x - start.x) * share,
        height - sag * 4 * share * (1 - share),
        start.z + (end.z - start.z) * share,
      );
      flag.rotation.y = turn;
      return flag;
    });
  });
  return merged(group(...flags));
}

/** A small airship in penguin colours that circles above the atrium. */
export class Airship {
  constructor(floor, { centre: [column, row], radius, height }) {
    Object.assign(this, { radius, height, time: 0, centre: floor.centre(column, row) });
    const skin = paint(0x23252d, { roughness: 0.4 });
    const hull = merged(
      group(
        ball(1, skin, [0, 0, 0], [1.05, 1.05, 2.3]),
        ball(0.95, 0xfbf9f1, [0, -0.17, -0.12], [1, 0.98, 2.2]),
        ball(0.3, 0xf9a11b, [0, 0, -2.25], [1, 0.6, 1.3]),
        ...[-1, 1].flatMap((side) => [
          ball(0.2, 0xffffff, [side * 0.45, 0.45, -1.72], [0.8, 1.2, 0.8]),
          ball(0.1, 0x101014, [side * 0.46, 0.46, -1.88], [0.8, 1.2, 0.8]),
          box([0.9, 0.08, 0.8], 0xf9a11b, [side * 0.75, 0, 2], 0.03),
        ]),
        box([0.08, 0.95, 0.8], 0xf9a11b, [0, 0.6, 2], 0.03),
        box([0.5, 0.36, 1], 0xf9a11b, [0, -1.22, -0.1], 0.1),
      ),
    );
    const banners = [-1, 1].map((side) => {
      const banner = sign(TEXTS.signs.airship, {
        width: 2.2,
        height: 0.6,
        background: '#e8452f',
        color: '#fff8e6',
      });
      banner.position.set(side * 1.09, 0.05, 0.1);
      banner.rotation.y = (side * Math.PI) / 2;
      return banner;
    });
    this.object = group(hull, ...banners);
    this.update(0);
  }

  update(dt) {
    const turnsPerSecond = 0.025;
    this.time += dt;
    const angle = this.time * turnsPerSecond * Math.PI * 2;
    this.object.position.set(
      this.centre.x + Math.cos(angle) * this.radius,
      this.height + Math.sin(this.time * 0.8) * 0.25,
      this.centre.z + Math.sin(angle) * this.radius,
    );
    // The nose, at negative z, points along the circle.
    this.object.rotation.y = Math.PI - angle;
  }
}
