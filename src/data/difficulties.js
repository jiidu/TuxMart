// `wits` are explained in sim/racer.js.
// The first one is meant for small children and for those who do not know the mall yet.
export const DIFFICULTIES = [
  { id: 'easy', aiPace: 0.62, wits: { strays: [30, 75], blunderChance: 0.4 } },
  { id: 'normal', aiPace: 0.82, wits: { strays: [5, 20], blunderChance: 0.2 } },
  { id: 'hard', aiPace: 0.96, wits: { strays: [0, 3], blunderChance: 0 } },
];
