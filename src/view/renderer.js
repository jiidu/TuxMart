import * as THREE from 'three';

/**
 * Looking for errors in the shaders makes the browser wait until each one is compiled, so that is
 * done only during development.
 */
export function createRenderer(options) {
  const renderer = new THREE.WebGLRenderer(options);
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  return renderer;
}
