import { createBirgitta } from './birgitta.js';
import { createMax } from './max.js';
import { createRicky } from './ricky.js';
import { createTux } from './tux.js';

const BUILDERS = {
  tux: createTux,
  ricky: createRicky,
  max: createMax,
  birgitta: createBirgitta,
};

/**
 * Builds a character that looks towards negative z. Returns { object, body, legs, arms }, where
 * the limbs hang straight down until something animates them.
 */
export function createCharacter(characterId) {
  return BUILDERS[characterId]();
}
