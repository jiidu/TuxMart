import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { CHARACTERS } from '../src/data/characters.js';
import { PRODUCTS } from '../src/data/products.js';
import { createCharacter } from '../src/view/characters/index.js';
import { createProduct } from '../src/view/productModels.js';

test('every product has a model that fits on a shelf', () => {
  for (const { id } of PRODUCTS) {
    const size = new THREE.Box3().setFromObject(createProduct(id)).getSize(new THREE.Vector3());
    const longest = Math.max(size.x, size.y, size.z);
    assert.ok(longest > 0.6 && longest < 1.45, `${id} is ${longest.toFixed(2)} m`);
  }
});

test('every character has a body with two arms and two legs', () => {
  for (const { id } of CHARACTERS) {
    const { legs, arms, body } = createCharacter(id);
    assert.deepEqual([legs.length, arms.length], [2, 2], id);
    assert.ok(body.children.length > 0, id);
  }
});
