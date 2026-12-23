export const MODES = [
  {
    id: 'list',
    name: 'Ostoskisa',
    description: 'Hae listan tuotteet jalan, heitä ne kärryyn ja ehdi ensimmäisenä kassalle.',
  },
  {
    id: 'offers',
    name: 'Tarjousryntäys',
    description: 'Yksi tarjous kerrallaan. Mitä nopeammin nappaat sen, sitä enemmän säästät.',
  },
  {
    id: 'trial',
    name: 'Aikakoe',
    description: 'Sinä, lista ja kello. Joka kaupassa on kolme mitalia.',
  },
  {
    id: 'cup',
    name: 'Kärrycup',
    description: 'Ostoskisa kaikissa kaupoissa. Pisteet lasketaan yhteen.',
  },
];

export const DIFFICULTIES = [
  { id: 'easy', name: 'Rauhallinen', aiPace: 0.8 },
  { id: 'normal', name: 'Reipas', aiPace: 0.93 },
  { id: 'hard', name: 'Hurja', aiPace: 1.04 },
];

export const CUP_POINTS = [10, 6, 4, 2];
