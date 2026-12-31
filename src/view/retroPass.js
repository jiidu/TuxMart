import * as THREE from 'three';

const VERTICAL_PIXELS = 400;

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// Ordered dithering hides the steps of 16-bit colour (5 + 6 + 5 bits).
const fragmentShader = `
  uniform sampler2D picture;
  varying vec2 vUv;

  float bayer2(vec2 cell) {
    cell = floor(cell);
    return fract(cell.x / 2.0 + cell.y * cell.y * 0.75);
  }

  float bayer4(vec2 cell) {
    return bayer2(cell * 0.5) * 0.25 + bayer2(cell);
  }

  void main() {
    gl_FragColor = texture2D(picture, vUv);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    vec3 levels = vec3(31.0, 63.0, 31.0);
    float threshold = bayer4(gl_FragCoord.xy);
    gl_FragColor = vec4(floor(gl_FragColor.rgb * levels + threshold) / levels, 1.0);
  }
`;

/** Draws the scene with few pixels and few colours; CSS then enlarges the canvas sharply. */
export class RetroPass {
  constructor() {
    this.target = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
    });
    this.target.scissorTest = true;
    this.material = new THREE.ShaderMaterial({
      uniforms: { picture: { value: this.target.texture } },
      vertexShader,
      fragmentShader,
      depthTest: false,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    this.quad.frustumCulled = false;
    this.camera = new THREE.Camera();
  }

  /** `prepare` is called with the index of each camera right before it draws. */
  render(renderer, scene, cameras, prepare) {
    const height = VERTICAL_PIXELS;
    const width = Math.round((height * window.innerWidth) / window.innerHeight);
    renderer.setPixelRatio(1);
    renderer.setSize(width, height, false);
    this.target.setSize(width, height);
    const share = width / cameras.length;
    cameras.forEach((camera, index) => {
      this.target.viewport.set(index * share, 0, share, height);
      this.target.scissor.set(index * share, 0, share, height);
      prepare(index);
      renderer.setRenderTarget(this.target);
      renderer.render(scene, camera);
    });
    renderer.setRenderTarget(null);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, width, height);
    renderer.render(this.quad, this.camera);
  }

  dispose() {
    this.target.dispose();
    this.material.dispose();
    this.quad.geometry.dispose();
  }
}
