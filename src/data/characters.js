// Stats run from 1 (weak) to 5 (strong); every character's stats add up to 12.
export const CHARACTERS = [
  {
    id: 'raija',
    name: 'Raija Rivakka',
    bio: 'Eläköitynyt liikunnanopettaja. Vihellys kuuluu parkkipaikalle asti.',
    stats: { speed: 4, acceleration: 3, handling: 3, weight: 2 },
    look: { skin: 0xf0c3a0, top: 0x2f7dd1, legs: 0x1f2d50, hair: 0xd9d9e0, accessory: 'headband' },
  },
  {
    id: 'tuure',
    name: 'Tuure Törähdys',
    bio: 'Puhallinorkesterin tuubisti, joka ei väistä ketään.',
    stats: { speed: 3, acceleration: 2, handling: 2, weight: 5 },
    look: { skin: 0xe2a77f, top: 0x9c2f3f, legs: 0x2b2b33, hair: 0x5a3420, accessory: 'bandHat' },
  },
  {
    id: 'unto',
    name: 'Unto Unikeko',
    bio: 'Yövuorolainen, joka ostaa iltapalaa aamukuudelta yöpuvussa.',
    stats: { speed: 5, acceleration: 1, handling: 3, weight: 3 },
    look: { skin: 0xf3d0b5, top: 0x8fb8e8, legs: 0x8fb8e8, hair: 0x3a3a3a, accessory: 'nightCap' },
  },
  {
    id: 'pipsa',
    name: 'Pipsa Puuska',
    bio: 'Lumilautailija. Pitää jokaista käytävää laskettelurinteenä.',
    stats: { speed: 3, acceleration: 3, handling: 5, weight: 1 },
    look: { skin: 0x9a6243, top: 0xf28c28, legs: 0x3f6b4f, hair: 0x22160f, accessory: 'beanie' },
  },
  {
    id: 'hilla',
    name: 'Hilla Hyrrä',
    bio: 'Polkupyöräkorjaaja. Hänen kärrynsä pyörät eivät koskaan vingu.',
    stats: { speed: 3, acceleration: 5, handling: 3, weight: 1 },
    look: { skin: 0xd99a6c, top: 0x3a9d7c, legs: 0x35506b, hair: 0xb5441f, accessory: 'goggles' },
  },
  {
    id: 'kuitti',
    name: 'KU-1T-T1',
    bio: 'Kassakone, joka sai jalat ja päätti tehdä omat ostoksensa.',
    stats: { speed: 3, acceleration: 3, handling: 2, weight: 4 },
    look: { skin: 0xc7d0d6, top: 0x7f8c97, legs: 0x4b5660, hair: 0x7f8c97, accessory: 'robot' },
  },
];

export const CHARACTER_BY_ID = Object.fromEntries(
  CHARACTERS.map((character) => [character.id, character]),
);
