// Stats run from 1 (weak) to 5 (strong); every character's stats add up to 12.
// Names and stories are in texts.js, models in view/characters.
export const CHARACTERS = [
  { id: 'tux', stats: { speed: 4, acceleration: 2, handling: 4, weight: 2 } },
  { id: 'ricky', stats: { speed: 5, acceleration: 3, handling: 2, weight: 2 } },
  { id: 'max', stats: { speed: 3, acceleration: 2, handling: 2, weight: 5 } },
  { id: 'birgitta', stats: { speed: 3, acceleration: 4, handling: 4, weight: 1 } },
];

export const CHARACTER_BY_ID = Object.fromEntries(
  CHARACTERS.map((character) => [character.id, character]),
);
