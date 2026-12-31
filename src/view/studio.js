import * as THREE from 'three';
import { CHARACTERS } from '../data/characters.js';
import { POWERUP_IDS } from '../data/powerups.js';
import { PRODUCTS } from '../data/products.js';
import { createCharacter } from './characters/index.js';
import { turned } from './primitives.js';
import { createRenderer } from './renderer.js';
import { createProduct } from './productModels.js';
import { createPowerupIcon } from './propModels.js';

const THUMBNAIL_PIXELS = 192;
const ADVERT_PIXELS = 420;
// Leaning towards the camera shows the tops of flat products such as eggs and cheese.
const PRODUCT_TILT = [0.35, 0.35, 0];
const THING_SHOT = { target: 0, distance: 2.5 };
const PORTRAIT_SHOT = { target: 1.5, distance: 3 };
const ADVERT_SHOT = { target: 1.36, distance: 3.5 };
// Power-ups are taller than products.
const POWERUP_SCALE = 0.8;

/** Photographs the 3D models, so that menus, lists and adverts match what is in the store. */
export class Studio {
  constructor() {
    this.renderer = createRenderer({ alpha: true, antialias: true });
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
  }

  /** The canvas is reused by the next photograph, so copy or draw it right away. */
  photograph(object, { target, distance }, pixels) {
    const { renderer, camera } = this;
    const scene = new THREE.Scene();
    const sun = new THREE.DirectionalLight(0xffffff, 3);
    sun.position.set(2, 3, 4);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xb0a090, 2), sun, object);
    camera.position.set(distance * 0.28, target + distance * 0.3, distance * 0.92);
    camera.lookAt(0, target, 0);
    renderer.setSize(pixels, pixels);
    renderer.render(scene, camera);
    return renderer.domElement;
  }

  photographProduct(productId) {
    const product = turned(createProduct(productId), PRODUCT_TILT);
    return this.photograph(product, THING_SHOT, THUMBNAIL_PIXELS);
  }

  /** A character proudly showing a product to the camera, on a canvas of its own. */
  createAdvertPicture(characterId, productId) {
    const { object, arms } = createCharacter(characterId);
    const product = turned(createProduct(productId, 0.72), [0.2, Math.PI - 0.3, 0]);
    product.position.set(0, 1.12, -0.74);
    arms.forEach((arm, index) => arm.rotation.set(1.3, 0, index === 0 ? 0.35 : -0.35));
    object.add(product);
    object.rotation.y = Math.PI + 0.12;
    const canvas = document.createElement('canvas');
    canvas.width = ADVERT_PIXELS;
    canvas.height = ADVERT_PIXELS;
    const photo = this.photograph(object, ADVERT_SHOT, ADVERT_PIXELS);
    canvas.getContext('2d').drawImage(photo, 0, 0);
    return canvas;
  }

  createThumbnails() {
    const imageOf = (object, shot) => this.photograph(object, shot, THUMBNAIL_PIXELS).toDataURL();
    const byId = (ids, create) => Object.fromEntries(ids.map((id) => [id, create(id)]));
    return {
      products: byId(
        PRODUCTS.map(({ id }) => id),
        (id) => this.photographProduct(id).toDataURL(),
      ),
      powerups: byId(POWERUP_IDS, (id) =>
        imageOf(scaled(createPowerupIcon(id), POWERUP_SCALE), THING_SHOT),
      ),
      characters: byId(
        CHARACTERS.map(({ id }) => id),
        (id) => imageOf(createPortrait(id), PORTRAIT_SHOT),
      ),
    };
  }
}

function createPortrait(characterId) {
  const { object, arms } = createCharacter(characterId);
  object.rotation.y = Math.PI;
  arms.forEach((arm, index) => (arm.rotation.z = index === 0 ? -0.35 : 0.35));
  return object;
}

function scaled(object, scale) {
  object.scale.setScalar(scale);
  return object;
}
