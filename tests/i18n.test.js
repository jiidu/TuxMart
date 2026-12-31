import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTERS } from '../src/data/characters.js';
import { GRAPHICS } from '../src/data/graphics.js';
import { DIFFICULTIES, MODES } from '../src/data/modes.js';
import { POWERUP_IDS } from '../src/data/powerups.js';
import { PRODUCTS } from '../src/data/products.js';
import { STORES } from '../src/data/stores.js';
import { formatMarkka, formatTime } from '../src/i18n/format.js';
import { CATALOGUES, preferredLanguage, setLanguage, texts } from '../src/i18n/index.js';

/** Lists every text as "path: type", so that catalogues can be compared. */
function describeTexts(value, path = '') {
  if (value === null || typeof value !== 'object') return [`${path}: ${typeof value}`];
  return Object.keys(value)
    .sort()
    .flatMap((key) => describeTexts(value[key], `${path}/${key}`));
}

test('all languages have the same texts', () => {
  const [reference, ...others] = Object.values(CATALOGUES).map((texts) => describeTexts(texts));
  others.forEach((texts) => assert.deepEqual(texts, reference));
});

for (const [language, catalogue] of Object.entries(CATALOGUES)) {
  test(`${language}: everything in the game has a name`, () => {
    const ids = (things) => things.map(({ id }) => id).sort();
    const names = (section) => Object.keys(catalogue[section]).sort();
    assert.deepEqual(names('stores'), ids(STORES));
    assert.deepEqual(names('characters'), ids(CHARACTERS));
    assert.deepEqual(names('products'), ids(PRODUCTS));
    assert.deepEqual(names('modes'), ids(MODES));
    assert.deepEqual(names('difficulties'), ids(DIFFICULTIES));
    assert.deepEqual(names('graphics'), ids(GRAPHICS));
    assert.deepEqual(names('powerups'), [...POWERUP_IDS].sort());
  });
}

test('the language follows the preferences and falls back to English', () => {
  assert.equal(preferredLanguage(['fi-FI', 'en']), 'fi');
  assert.equal(preferredLanguage(['sv-SE', 'fi']), 'fi');
  assert.equal(preferredLanguage(['de']), 'en');
  setLanguage('unknown');
  assert.equal(texts(), CATALOGUES.en);
});

test('times and prices follow the language', () => {
  setLanguage('fi');
  assert.equal(formatTime(65.24), '1.05,2');
  assert.equal(formatMarkka(4.2), '4,20 mk');
  setLanguage('en');
  assert.equal(formatTime(65.24), '1:05.2');
  assert.equal(formatMarkka(4.2), '4.20 mk');
});
