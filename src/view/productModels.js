import * as THREE from 'three';
import { HOUSEHOLD_BUILDERS } from './householdModels.js';
import { ball, box, cylinder, group, merged, paint, ring, turned } from './primitives.js';

function tape([width, height, depth], shell, label, reelRadius) {
  const front = depth / 2;
  const reels = [-1, 1].map((side) =>
    turned(cylinder(reelRadius, reelRadius, 0.04, 0xf2efe6, [side * width * 0.22, 0, front]), [
      Math.PI / 2,
      0,
      0,
    ]),
  );
  return group(
    box([width, height, depth], shell),
    box([width * 0.86, height * 0.24, 0.03], label, [0, height * 0.32, front]),
    ...reels,
    box([width * 0.5, height * 0.12, 0.05], 0x8a8f99, [0, -height * 0.4, front]),
  );
}

// Each model is roughly one metre tall and centred on the origin; callers scale it.
const BUILDERS = {
  milk: () =>
    group(
      box([0.5, 0.65, 0.5], 0xf7f9fc, [0, -0.12, 0]),
      box([0.52, 0.2, 0.52], 0x3f8fd8, [0, -0.2, 0]),
      turned(cylinder(0.02, 0.36, 0.26, 0xf7f9fc, [0, 0.33, 0], 4), [0, Math.PI / 4, 0]),
      box([0.5, 0.1, 0.04], 0x3f8fd8, [0, 0.46, 0]),
    ),
  bread: () =>
    group(
      cylinder(0.48, 0.5, 0.2, 0x7a4a28),
      ...[-0.24, 0, 0.24].map((x) => box([0.05, 0.03, 0.6], 0xd8b48a, [x, 0.11, 0])),
      cylinder(0.12, 0.12, 0.22, 0x3e2413),
    ),
  cheese: () => {
    const wedge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.75, 0.42, 20, 1, false, 0, 0.9),
      paint(0xf7c531, { side: THREE.DoubleSide }),
    );
    wedge.position.set(-0.25, 0, -0.4);
    // Flat faces close the cut sides of the wedge.
    const cutFace = (angle) => {
      const face = box([0.02, 0.42, 0.75], 0xffdc6b);
      face.position.set(Math.sin(angle) * 0.375 - 0.25, 0, Math.cos(angle) * 0.375 - 0.4);
      face.rotation.y = angle;
      return face;
    };
    return group(
      wedge,
      cutFace(0),
      cutFace(0.9),
      ball(0.07, 0xd99a12, [-0.25, 0.05, 0.02]),
      ball(0.05, 0xd99a12, [-0.25, -0.08, -0.15]),
      ball(0.06, 0xd99a12, [0.08, 0.08, -0.13]),
    );
  },
  banana: () =>
    group(
      ...[-0.13, 0, 0.13].map((z, index) =>
        turned(ring(0.42, 0.1, 0xffd83a, [0, 0.28, z], 2.2), [z, 0, Math.PI + 0.45 + index * 0.05]),
      ),
      box([0.12, 0.16, 0.34], 0x6b5421, [-0.38, 0.12, 0]),
    ),
  apple: () =>
    group(
      ball(0.42, 0xd8323a, [0, -0.04, 0], [1, 0.92, 1]),
      cylinder(0.025, 0.035, 0.24, 0x5b3a1e, [0, 0.42, 0]),
      turned(ball(0.14, 0x5aa845, [0.14, 0.45, 0], [1, 0.3, 0.55]), [0, 0, 0.4]),
    ),
  melon: () => {
    const stripes = [0, 1, 2, 3].map((index) =>
      turned(ring(0.44, 0.035, 0x1f5a2c), [0, (index * Math.PI) / 4, 0]),
    );
    return group(ball(0.45, 0x55a84a), ...stripes);
  },
  fish: () =>
    group(
      ball(0.42, 0x7fa8c9, [0.05, 0, 0], [1.05, 0.55, 0.32]),
      turned(cylinder(0.02, 0.26, 0.32, 0x4f7ea6, [-0.48, 0, 0], 4), [0, 0, -Math.PI / 2]),
      turned(cylinder(0.01, 0.16, 0.2, 0x4f7ea6, [0.02, 0.26, 0], 4), [0, 0, 0.3]),
      ball(0.06, 0xffffff, [0.33, 0.06, 0.1]),
      ball(0.03, 0x111111, [0.36, 0.06, 0.15]),
    ),
  carrot: () =>
    turned(
      group(
        cylinder(0.2, 0.03, 0.8, 0xf07f23, [0, -0.1, 0]),
        ...[-0.25, 0, 0.25].map((lean) =>
          turned(cylinder(0.02, 0.05, 0.32, 0x4b9b3f, [-lean * 0.4, 0.42, 0]), [0, 0, lean]),
        ),
      ),
      [0, 0, 0.5],
    ),
  coffee: () =>
    group(
      box([0.52, 0.72, 0.34], 0x6a2f1c, [0, -0.06, 0], 0.06),
      box([0.54, 0.26, 0.36], 0xf0d9a8, [0, -0.08, 0]),
      ball(0.09, 0x3b1a0d, [0, -0.08, 0.17], [0.8, 1.1, 0.4]),
      box([0.5, 0.1, 0.1], 0x3b1a0d, [0, 0.36, 0]),
    ),
  eggs: () => {
    const eggs = [-0.28, 0, 0.28].flatMap((x) =>
      [-0.14, 0.14].map((z) => ball(0.14, 0xf6e6d2, [x, 0.1, z], [0.9, 1.25, 0.9])),
    );
    return group(box([0.95, 0.24, 0.62], 0x9aa7a0, [0, -0.08, 0], 0.06), ...eggs);
  },
  icecream: () =>
    group(
      cylinder(0.24, 0.02, 0.55, 0xd9a05b, [0, -0.22, 0]),
      ball(0.25, 0xf7a8c0, [0, 0.13, 0]),
      ball(0.2, 0xfff3d6, [0, 0.38, 0]),
      ball(0.07, 0xc9252d, [0, 0.6, 0]),
    ),
  soda: () =>
    group(
      cylinder(0.2, 0.2, 0.56, 0x2fae7a, [0, -0.16, 0]),
      cylinder(0.205, 0.205, 0.2, 0xfff2c4, [0, -0.14, 0]),
      cylinder(0.07, 0.2, 0.24, 0x2fae7a, [0, 0.24, 0]),
      cylinder(0.08, 0.08, 0.1, 0xe8553a, [0, 0.4, 0]),
    ),
  cake: () =>
    group(
      cylinder(0.46, 0.46, 0.18, 0x7a4526, [0, -0.2, 0]),
      cylinder(0.46, 0.46, 0.12, 0xfff1df, [0, -0.05, 0]),
      cylinder(0.46, 0.46, 0.14, 0xf08bab, [0, 0.08, 0]),
      ...[0, 1, 2, 3, 4, 5].map((index) => {
        const angle = (index / 6) * Math.PI * 2;
        return ball(0.08, 0xd3202f, [Math.cos(angle) * 0.32, 0.2, Math.sin(angle) * 0.32]);
      }),
    ),
  pizza: () =>
    turned(
      group(
        cylinder(0.5, 0.5, 0.08, 0xd99a4e),
        cylinder(0.43, 0.43, 0.1, 0xf6cf5a),
        ...[0, 1, 2, 3, 4].map((index) => {
          const angle = (index / 5) * Math.PI * 2;
          const position = [Math.cos(angle) * 0.26, 0.03, Math.sin(angle) * 0.26];
          return cylinder(0.09, 0.09, 0.08, 0xb93226, position);
        }),
        cylinder(0.07, 0.07, 0.09, 0x4b8f3a, [0, 0.03, 0]),
      ),
      [0.9, 0, 0],
    ),
  paper: () =>
    group(
      cylinder(0.32, 0.32, 0.5, 0xfafafa),
      cylinder(0.12, 0.12, 0.52, 0xb08d63),
      box([0.3, 0.46, 0.02], 0xfafafa, [0.18, -0.12, 0.3]),
    ),
  sausage: () =>
    group(
      turned(ring(0.36, 0.12, 0xa8432f, [0, -0.12, 0], Math.PI * 1.25), [0, 0, -0.4]),
      box([0.2, 0.2, 0.28], 0xf5e3b5, [0, 0.24, 0]),
    ),
  soup: () =>
    group(
      cylinder(0.34, 0.34, 0.72, 0xc9d2da),
      cylinder(0.35, 0.35, 0.52, 0x4f8f3a),
      cylinder(0.355, 0.355, 0.16, 0xffe9a8),
      ...[-0.12, 0, 0.12].map((x) => ball(0.06, 0x8fc25a, [x, 0, 0.35])),
    ),
  candy: () =>
    group(
      box([0.6, 0.62, 0.3], 0xfff0f4, [0, -0.12, 0], 0.1),
      box([0.62, 0.1, 0.32], 0xe8407a, [0, 0.18, 0]),
      ...[0xff5a3c, 0xffd52e, 0x4fb35a, 0x7a5bd6, 0x2a2326].map((color, index) =>
        ball(0.1, color, [(index - 2) * 0.12, 0.27 + (index % 2) * 0.08, 0]),
      ),
      ball(0.13, 0xe8407a, [0, -0.14, 0.13], [1, 1, 0.4]),
    ),
  ketchup: () =>
    group(
      cylinder(0.2, 0.22, 0.52, 0xc8201f, [0, -0.2, 0]),
      cylinder(0.225, 0.225, 0.24, 0xfff6e0, [0, -0.2, 0]),
      ball(0.09, 0xe0403a, [0, -0.2, 0.2], [1, 0.9, 0.4]),
      cylinder(0.07, 0.2, 0.24, 0xc8201f, [0, 0.18, 0]),
      cylinder(0.09, 0.09, 0.14, 0xfafafa, [0, 0.36, 0]),
    ),
  cereal: () =>
    group(
      box([0.62, 0.86, 0.24], 0xff9a1f),
      box([0.5, 0.2, 0.26], 0x7a2fa0, [0, 0.27, 0]),
      ball(0.2, 0xfafafa, [0, -0.2, 0.12], [1.1, 0.7, 0.35]),
      ...[-0.12, 0, 0.12].map((x, index) =>
        ring(0.045, 0.02, 0xd98a3d, [x, -0.06 + (index % 2) * 0.09, 0.15]),
      ),
    ),
  honey: () =>
    group(
      cylinder(0.28, 0.3, 0.5, 0xf2a01c, [0, -0.14, 0]),
      cylinder(0.31, 0.31, 0.2, 0xfff3cf, [0, -0.14, 0]),
      cylinder(0.3, 0.3, 0.12, 0x7a4a28, [0, 0.18, 0]),
      ball(0.1, 0xffcf2e, [0.12, 0.36, 0], [1.3, 0.9, 0.9]),
      cylinder(0.092, 0.092, 0.04, 0x23262b, [0.12, 0.36, 0]),
      ...[-1, 1].map((z) => ball(0.08, 0xeaf6ff, [0.1, 0.46, z * 0.07], [0.7, 0.3, 1.1])),
    ),
  donut: () =>
    turned(
      group(
        turned(ring(0.3, 0.155, 0xd99a4e), [Math.PI / 2, 0, 0]),
        turned(ring(0.3, 0.15, 0xf27ba8, [0, 0.035, 0]), [Math.PI / 2, 0, 0]),
        ...Array.from({ length: 14 }, (_, index) => {
          const angle = index * 2.4;
          const radius = 0.24 + (index % 3) * 0.06;
          const color = [0xffffff, 0xffd52e, 0x5de0d0, 0x7a5bd6][index % 4];
          return ball(0.026, color, [Math.cos(angle) * radius, 0.18, Math.sin(angle) * radius]);
        }),
      ),
      [0.8, 0, 0],
    ),
  pineapple: () =>
    group(
      ball(0.3, 0xe5a52a, [0, -0.16, 0], [1, 1.25, 1]),
      ...[-0.36, -0.2, -0.04, 0.1].flatMap((y, row) =>
        Array.from({ length: 8 }, (_, index) => {
          const angle = ((index + (row % 2) / 2) / 8) * Math.PI * 2;
          const radius = 0.3 * Math.sqrt(Math.max(0, 1 - ((y + 0.16) / 0.375) ** 2));
          return ball(0.04, 0xb87a18, [Math.cos(angle) * radius, y, Math.sin(angle) * radius]);
        }),
      ),
      ...Array.from({ length: 9 }, (_, index) => {
        const angle = index * 2.4;
        const lean = 0.15 + (index % 3) * 0.3;
        const leaf = cylinder(0.005, 0.07, 0.36, 0x4f9a3f, [0, 0.18, 0], 5);
        const stalk = group(leaf);
        stalk.position.set(0, 0.17, 0);
        return turned(stalk, [Math.cos(angle) * lean, 0, Math.sin(angle) * lean]);
      }),
    ),
  sardines: () =>
    turned(
      group(
        box([0.86, 0.2, 0.56], 0xd23b2f, [0, -0.08, 0], 0.09),
        box([0.78, 0.04, 0.48], 0xe8c86a, [0, 0.02, 0], 0.01),
        ...[-0.15, 0, 0.15].flatMap((z) => [
          ball(0.3, 0x9fb6c8, [0, 0.05, z], [1.1, 0.24, 0.24]),
          ball(0.02, 0x17171c, [0.26, 0.08, z + 0.05]),
        ]),
        turned(cylinder(0.09, 0.09, 0.5, 0xc3ccd4, [-0.44, 0.1, 0]), [Math.PI / 2, 0, 0]),
      ),
      [0.5, 0, 0],
    ),
  cassette: () => tape([0.95, 0.6, 0.16], 0x35383f, 0xff8a3c, 0.13),
  video: () => tape([1.05, 0.62, 0.26], 0x17181c, 0x4f9be0, 0.15),
  ...HOUSEHOLD_BUILDERS,
};

const cache = new Map();

export function createProduct(productId, scale = 1) {
  if (!cache.has(productId)) cache.set(productId, merged(BUILDERS[productId]()));
  const model = cache.get(productId).clone();
  model.scale.setScalar(scale);
  return model;
}
