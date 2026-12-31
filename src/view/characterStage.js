import * as THREE from 'three';
import { createCharacter } from './characters/index.js';
import { cylinder, group } from './primitives.js';
import { createCart, PUSHING_DISTANCE, RACER_COLORS } from './racerModel.js';
import { StoreScene } from './storeScene.js';

// Next to the dairy shelves, with the fountain and the upper storeys in the background.
const PLACE = { x: 54, z: 68.5, heading: 0 };
const CAMERA = { distance: 5.6, height: 1.9, lookHeight: 1.45, fieldOfView: 40, sway: 0.35 };
const TURN_SPEED = 0.5;
const PUSHING_ARMS = 1.25;
// Share of the window by which the stage moves right, to make room for the menu.
const SHIFT = 0.2;
const WIDE_WINDOW = 1000;

/** The chosen characters on a turntable in the middle of the mall, behind the menu. */
export class CharacterStage {
  constructor(renderer, storeModel, graphics) {
    this.graphics = graphics;
    this.storeModel = storeModel;
    this.storeScene = new StoreScene(renderer, storeModel, graphics);
    this.time = 0;
    this.shown = '';
    this.camera = new THREE.PerspectiveCamera(CAMERA.fieldOfView, 1, 0.1, 160);
    this.turntable = new THREE.Group();
    const stage = group(
      cylinder(1.75, 1.82, 0.16, 0xff5a3c, [0, 0.08, 0], 48),
      cylinder(1.64, 1.64, 0.02, 0xfff8e6, [0, 0.17, 0], 48),
      this.turntable,
    );
    this.turntable.position.y = 0.18;
    stage.position.set(PLACE.x, 0, PLACE.z);
    this.stage = stage;
    this.storeScene.add(stage);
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
    this.storeScene.add(this.stage);
  }

  update(dt) {
    this.time += dt;
    this.storeModel.update(dt);
    this.turntable.rotation.y = Math.PI * 0.8 + Math.sin(this.time * TURN_SPEED) * 0.55;
    this.people.forEach(({ object, legs }, index) => {
      const stride = Math.sin(this.time * 5 + index * 1.5);
      object.position.y = Math.abs(stride) * 0.04;
      legs[0].rotation.x = stride * 0.3;
      legs[1].rotation.x = -stride * 0.3;
    });
  }

  render() {
    const { camera } = this;
    const { distance, height, lookHeight, sway } = CAMERA;
    camera.position.set(PLACE.x + Math.sin(this.time * 0.2) * sway, height, PLACE.z + distance);
    camera.lookAt(PLACE.x, lookHeight, PLACE.z);
    const shift = window.innerWidth > WIDE_WINDOW ? SHIFT : 0;
    camera.setViewOffset(1, 1, -shift, 0, 1, 1);
    this.storeScene.render([{ camera, place: PLACE }]);
  }

  dispose() {
    this.storeScene.dispose();
  }
}
