import * as THREE from 'three';
import { cylinder, group, setFlatShading } from './primitives.js';
import { createCharacter } from './characters/index.js';
import { createCart, PUSHING_DISTANCE, RACER_COLORS } from './racerModel.js';

const BACKGROUND = 0x0a4f4c;
const TURN_SPEED = 0.5;
const PUSHING_ARMS = 1.25;
// Share of the window by which the stage moves right, to make room for the menu.
const SHIFT = 0.21;
const WIDE_WINDOW = 1000;

/** The chosen characters on a turntable behind the menu. */
export class CharacterStage {
  constructor(renderer) {
    this.renderer = renderer;
    this.time = 0;
    this.shown = '';
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(BACKGROUND);
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
    this.camera.position.set(0, 2, 6.3);
    this.camera.lookAt(0, 0.95, 0);
    const key = new THREE.DirectionalLight(0xfff1d6, 3.2);
    key.position.set(3, 6, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.normalBias = 0.03;
    const rim = new THREE.DirectionalLight(0xffc22e, 2.2);
    rim.position.set(-5, 3, -5);
    this.turntable = new THREE.Group();
    this.scene.add(
      new THREE.HemisphereLight(0xffffff, 0x0d6b67, 1.5),
      key,
      rim,
      cylinder(1.75, 1.82, 0.16, 0xff5a3c, [0, -0.08, 0], 64),
      cylinder(1.64, 1.64, 0.02, 0xfff8e6, [0, 0.01, 0], 64),
      this.turntable,
    );
  }

  show(characterIds) {
    if (characterIds.join() === this.shown) return;
    this.shown = characterIds.join();
    this.turntable.clear();
    this.people = characterIds.map((characterId, index) => {
      const person = createCharacter(characterId);
      const cart = createCart(RACER_COLORS[index]);
      person.object.position.z = PUSHING_DISTANCE / 2;
      cart.position.z = -PUSHING_DISTANCE / 2;
      person.arms.forEach((arm) => (arm.rotation.x = PUSHING_ARMS));
      const pair = group(person.object, cart);
      pair.position.x = characterIds.length === 1 ? 0 : index * 1.5 - 0.75;
      this.turntable.add(pair);
      return person;
    });
  }

  update(dt) {
    this.time += dt;
    this.turntable.rotation.y = Math.PI * 0.8 + Math.sin(this.time * TURN_SPEED) * 0.55;
    this.people.forEach(({ object, legs }, index) => {
      const stride = Math.sin(this.time * 5 + index * 1.5);
      object.position.y = Math.abs(stride) * 0.04;
      legs[0].rotation.x = stride * 0.3;
      legs[1].rotation.x = -stride * 0.3;
    });
  }

  render() {
    const { innerWidth: width, innerHeight: height } = window;
    const { renderer, camera } = this;
    setFlatShading(this.scene, false);
    renderer.domElement.classList.remove('pixelated');
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, width, height);
    camera.aspect = width / height;
    const shift = width > WIDE_WINDOW ? SHIFT : 0;
    camera.setViewOffset(width, height, -width * shift, 0, width, height);
    renderer.render(this.scene, camera);
  }
}
