import * as THREE from 'three';
import { PRODUCTS } from '../data/products.js';
import { TEXTS } from '../data/texts.js';
import { TILE_SIZE } from '../sim/constants.js';
import { shuffled } from '../sim/random.js';
import { ball, box, canvasTexture, cylinder, group, merged, paint, sign } from './primitives.js';

const ADVERT = { width: 4.4, height: 1.65, spacing: 14, middle: 3.4 };
const ADVERT_COLORS = [
  ['#ffd23a', '#b3201c'],
  ['#1f8f8a', '#fff6df'],
  ['#e8452f', '#fff6df'],
  ['#3b3f9e', '#ffe16a'],
];
const FLAG_COLORS = [0xff5a3c, 0xffc22e, 0x19b5a5, 0xfff8e6, 0x9a6bff];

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
