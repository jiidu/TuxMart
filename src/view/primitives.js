import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const ROUGHNESS = 0.65;
const materials = new Map();
// Baked models keep plain colours in their corners, so that one material can draw all of them.
const bakedPaint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: ROUGHNESS });
const plainPaints = new Set([bakedPaint]);

/** Materials are shared by colour, so that thousands of parts stay cheap to draw. */
export function paint(color, options = {}) {
  const key = `${color}-${JSON.stringify(options)}`;
  if (!materials.has(key)) {
    const material = new THREE.MeshStandardMaterial({ color, roughness: ROUGHNESS, ...options });
    materials.set(key, material);
    if (Object.keys(options).length === 0) plainPaints.add(material);
  }
  return materials.get(key);
}

export function glow(color, intensity = 1.4) {
  return paint(color, { emissive: color, emissiveIntensity: intensity });
}

function mesh(geometry, material, [x, y, z]) {
  const result = new THREE.Mesh(geometry, material);
  result.position.set(x, y, z);
  result.castShadow = true;
  result.receiveShadow = true;
  return result;
}

const asMaterial = (material) => (typeof material === 'number' ? paint(material) : material);

/** Rounding takes some 25 times as many triangles, so large plain parts use a radius of 0. */
export function box([width, height, depth], material, position = [0, 0, 0], radius = 0.03) {
  if (radius === 0) {
    return mesh(new THREE.BoxGeometry(width, height, depth), asMaterial(material), position);
  }
  const safeRadius = Math.min(radius, width / 2.1, height / 2.1, depth / 2.1);
  const geometry = new RoundedBoxGeometry(width, height, depth, 2, safeRadius);
  return mesh(geometry, asMaterial(material), position);
}

export function cylinder(top, bottom, height, material, position = [0, 0, 0], segments = 20) {
  const geometry = new THREE.CylinderGeometry(top, bottom, height, segments);
  return mesh(geometry, asMaterial(material), position);
}

export function ball(
  radius,
  material,
  position = [0, 0, 0],
  scale = [1, 1, 1],
  [widthSegments, heightSegments] = [20, 14],
) {
  const geometry = new THREE.SphereGeometry(radius, widthSegments, heightSegments);
  const result = mesh(geometry, asMaterial(material), position);
  result.scale.set(...scale);
  return result;
}

/** A cylinder with round ends, which come on top of `length`. */
export function capsule(radius, length, material, position = [0, 0, 0]) {
  const geometry = new THREE.CapsuleGeometry(radius, length, 6, 16);
  return mesh(geometry, asMaterial(material), position);
}

export function ring(radius, tube, material, position = [0, 0, 0], arc = Math.PI * 2) {
  const geometry = new THREE.TorusGeometry(radius, tube, 10, 28, arc);
  return mesh(geometry, asMaterial(material), position);
}

export function group(...children) {
  const result = new THREE.Group();
  result.add(...children);
  return result;
}

const simpleMaterials = new WeakMap();

/** The same material with lighting that is much cheaper to work out, but has no highlights. */
function simplified(material) {
  if (!simpleMaterials.has(material)) {
    const { color, map, emissive, emissiveMap, emissiveIntensity, vertexColors } = material;
    const { transparent, opacity, depthWrite, side } = material;
    const simple = new THREE.MeshLambertMaterial({
      ...{ color, map, emissive, emissiveMap, emissiveIntensity, vertexColors },
      ...{ transparent, opacity, depthWrite, side },
    });
    simpleMaterials.set(material, simple);
  }
  return simpleMaterials.get(material);
}

/** Models and materials are shared between scenes, so every scene sets the look it needs. */
export function applyLook(object, { flatShading, simpleLighting }) {
  object.traverse((part) => {
    const detailed = part.userData.detailedMaterial ?? part.material;
    if (!detailed?.isMeshStandardMaterial) return;
    part.userData.detailedMaterial = detailed;
    part.material = simpleLighting ? simplified(detailed) : detailed;
    if (part.material.flatShading === flatShading) return;
    part.material.flatShading = flatShading;
    part.material.needsUpdate = true;
  });
}

export function turned(object, [x, y, z]) {
  object.rotation.set(x, y, z);
  return object;
}

/**
 * Bakes a static group into one mesh per material, and all plain colours into a single one. With `regionOf(position)`, the parts of every
 * region become meshes of their own, so that the ones out of sight can be skipped.
 */
export function merged(source, regionOf = () => 0) {
  source.updateMatrixWorld(true);
  const batches = new Map();
  source.traverse((part) => {
    if (!part.isMesh) return;
    const geometry = withIndex(part.geometry.clone()).applyMatrix4(part.matrixWorld);
    const region = regionOf(new THREE.Vector3().setFromMatrixPosition(part.matrixWorld));
    const isPlain = plainPaints.has(part.material);
    if (isPlain) addVertexColors(geometry, part.material.color);
    const material = isPlain ? bakedPaint : part.material;
    const key = `${region}|${material.uuid}`;
    if (!batches.has(key)) batches.set(key, { material, geometries: [] });
    batches.get(key).geometries.push(geometry);
  });
  const result = new THREE.Group();
  for (const { material, geometries } of batches.values()) {
    result.add(mesh(mergeGeometries(geometries), material, [0, 0, 0]));
  }
  return result;
}

/** What was baked before already has its colours. */
function addVertexColors(geometry, { r, g, b }) {
  if (geometry.attributes.color) return;
  const { count } = geometry.attributes.position;
  const colors = new Float32Array(count * 3);
  for (let index = 0; index < count; index += 1) colors.set([r, g, b], index * 3);
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

/** Geometries can only be merged when all of them have an index. */
function withIndex(geometry) {
  if (geometry.index) return geometry;
  return geometry.setIndex(Array.from({ length: geometry.attributes.position.count }, (_, i) => i));
}

export function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function sign(text, { width, height, background, color }) {
  const pixelsPerMetre = 128;
  const texture = canvasTexture(width * pixelsPerMetre, height * pixelsPerMetre, (pen, w, h) => {
    pen.fillStyle = background;
    pen.fillRect(0, 0, w, h);
    pen.strokeStyle = color;
    pen.lineWidth = h * 0.05;
    pen.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h - h * 0.16);
    pen.fillStyle = color;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    let size = h * 0.56;
    do {
      pen.font = `900 ${size}px "Arial Narrow", Arial, sans-serif`;
      size -= 2;
    } while (pen.measureText(text).width > w * 0.84);
    pen.fillText(text, w / 2, h * 0.53);
  });
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    emissive: 0xffffff,
    emissiveMap: texture,
    emissiveIntensity: 0.35,
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
}
