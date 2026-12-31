import * as THREE from 'three';
import { CHARACTERS } from '../data/characters.js';
import { POWERUP_IDS } from '../data/powerups.js';
import { PRODUCTS } from '../data/products.js';
import { createProduct } from './productModels.js';
import { createPowerupIcon } from './propModels.js';
import { turned } from './primitives.js';
import { createCharacter } from './characters/index.js';

// Leaning towards the camera shows the tops of flat products such as eggs and cheese.
const PRODUCT_TILT = [0.35, 0.35, 0];

/** Renders the 3D models into images, so that menus and lists match what is in the store. */
export function renderThumbnails() {
  const size = 192;
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setSize(size, size);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20);

  const photograph = (object, target, distance) => {
    const scene = new THREE.Scene();
    const sun = new THREE.DirectionalLight(0xffffff, 3);
    sun.position.set(2, 3, 4);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xb0a090, 2), sun, object);
    camera.position.set(distance * 0.28, target + distance * 0.3, distance * 0.92);
    camera.lookAt(0, target, 0);
    renderer.render(scene, camera);
    return renderer.domElement.toDataURL();
  };

  const images = { products: {}, characters: {}, powerups: {} };
  for (const { id } of PRODUCTS)
    images.products[id] = photograph(turned(createProduct(id), PRODUCT_TILT), 0, 2.5);
  for (const id of POWERUP_IDS) images.powerups[id] = photograph(createPowerupIcon(id), 0, 2.5);
  for (const { id } of CHARACTERS) {
    const { object, arms } = createCharacter(id);
    object.rotation.y = Math.PI;
    arms.forEach((arm, index) => (arm.rotation.z = index === 0 ? -0.35 : 0.35));
    images.characters[id] = photograph(object, 1.5, 3);
  }
  renderer.dispose();
  renderer.forceContextLoss();
  return images;
}
