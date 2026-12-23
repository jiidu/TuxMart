import * as THREE from 'three';

const CAPACITY = 400;
const GRAVITY = 12;

/** A fixed pool of small tumbling cubes, used for all confetti, dust and splashes. */
export class Particles {
  constructor() {
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    this.object = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial(), CAPACITY);
    this.object.frustumCulled = false;
    this.pool = Array.from({ length: CAPACITY }, () => ({
      life: 0,
      size: 0,
      ground: 0,
      position: new THREE.Vector3(),
      velocity: new THREE.Vector3(),
    }));
    this.next = 0;
    this.dummy = new THREE.Object3D();
    this.color = new THREE.Color();
    // Instance colours must exist before the first render compiles the shader.
    this.pool.forEach((_, index) => this.object.setColorAt(index, this.color));
  }

  burst({ x, y, z, ground, colors, count, speed = 4, size = 0.12, life = 0.8 }) {
    for (let index = 0; index < count; index += 1) {
      const particle = this.pool[this.next];
      const angle = Math.random() * Math.PI * 2;
      const outward = speed * (0.3 + Math.random() * 0.7);
      particle.position.set(x, y, z);
      particle.ground = ground;
      particle.velocity.set(
        Math.cos(angle) * outward,
        speed * (0.5 + Math.random()),
        Math.sin(angle) * outward,
      );
      particle.life = life * (0.6 + Math.random() * 0.4);
      particle.size = size;
      this.object.setColorAt(this.next, this.color.set(colors[index % colors.length]));
      this.next = (this.next + 1) % CAPACITY;
    }
    this.object.instanceColor.needsUpdate = true;
  }

  update(dt) {
    this.pool.forEach((particle, index) => {
      particle.life = Math.max(0, particle.life - dt);
      particle.velocity.y -= GRAVITY * dt;
      particle.position.addScaledVector(particle.velocity, dt);
      if (particle.position.y < particle.ground + 0.05) {
        particle.position.y = particle.ground + 0.05;
        particle.velocity.multiplyScalar(0.6).setY(0);
      }
      this.dummy.position.copy(particle.position);
      this.dummy.rotation.set(particle.life * 9, particle.life * 7, 0);
      this.dummy.scale.setScalar(particle.size * Math.min(1, particle.life * 4));
      this.dummy.updateMatrix();
      this.object.setMatrixAt(index, this.dummy.matrix);
    });
    this.object.instanceMatrix.needsUpdate = true;
  }
}
