import { en } from './en.js';
import { fi } from './fi.js';

/** Every catalogue has the same structure. To add a language, translate one and list it here. */
export const CATALOGUES = { en, fi };
export const LANGUAGES = Object.entries(CATALOGUES).map(([id, { name }]) => ({ id, name }));

const FALLBACK = 'en';
let current = FALLBACK;

/** The texts of the current language. Call it when a text is needed: the language can change. */
export function texts() {
  return CATALOGUES[current];
}

export function currentLanguage() {
  return current;
}

/** Ignores unknown languages, which can come from old saved choices. */
export function setLanguage(id) {
  current = id in CATALOGUES ? id : FALLBACK;
}

/** Picks the first language the player prefers and the game knows, such as "fi" for "fi-FI". */
export function preferredLanguage(localeTags) {
  const ids = localeTags.map((tag) => tag.toLowerCase().split('-')[0]);
  return ids.find((id) => id in CATALOGUES) ?? FALLBACK;
}
