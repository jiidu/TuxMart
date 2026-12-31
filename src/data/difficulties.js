// `wits` are explained in sim/racer.js.
export const DIFFICULTIES = [
  { id: 'easy', aiPace: 0.72, wits: { hesitation: 2.5, lostChance: 0.55, lostSeconds: 6 } },
  { id: 'normal', aiPace: 0.84, wits: { hesitation: 1.6, lostChance: 0.35, lostSeconds: 5 } },
  { id: 'hard', aiPace: 0.96, wits: { hesitation: 0.6, lostChance: 0.12, lostSeconds: 3 } },
];
