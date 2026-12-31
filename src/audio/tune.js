// Easy listening for a shopping mall, written for this game. A bar has 16 steps, and notes are
// written as pitch:steps, with "-" for a rest. Chords start with the bass note.
const BARS = {
  stroll: [
    ['F2 A3 C4 E4', '-:4 A4:4 C5:8'],
    ['D2 F3 A3 C4', '-:4 A4:4 F4:8'],
    ['G2 A#3 D4 F4', '-:4 G4:4 A#4:6 A4:2'],
    ['C2 A#3 D4 E4', 'G4:12 -:4'],
    ['A2 G3 C4 E4', '-:4 G4:4 C5:8'],
    ['D2 F#3 C4 E4', '-:4 A4:4 F#4:8'],
    ['G2 A#3 D4 F4', 'A#4:6 A4:2 G4:4 D4:4'],
    ['C2 A#3 D4 E4', 'E4:12 -:4'],
  ],
  window: [
    ['A#2 A3 D4 F4', 'D5:8 -:4 C5:4'],
    ['A#2 G#3 C#4 F4', 'C#5:8 -:8'],
    ['A2 G3 C4 E4', 'C5:8 -:4 A4:4'],
    ['D2 F#3 C4 E4', 'A4:8 -:8'],
    ['G2 A#3 D4 F4', 'A#4:6 A4:2 G4:8'],
    ['C2 A#3 D4 E4', '-:4 E4:4 G4:8'],
    ['F2 A3 C4 E4', 'F4:12 -:4'],
    ['C2 A#3 D4 F4', '-:16'],
  ],
};

// `lead` carries the melody. Every other section has none, which gives the ears a rest.
const FORM = [
  { section: 'stroll', lead: null },
  { section: 'stroll', lead: 'vibraphone' },
  { section: 'window', lead: null },
  { section: 'window', lead: 'flute' },
  { section: 'stroll', lead: null },
  { section: 'window', lead: 'vibraphone' },
];

const PITCH_CLASSES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/** Turns a name such as "C#5" into a MIDI note number. */
export function pitchOf(name) {
  const [, pitchClass, octave] = name.match(/^([A-G]#?)(\d)$/);
  return PITCH_CLASSES.indexOf(pitchClass) + (Number(octave) + 1) * 12;
}

function readBar([chord, melody], lead) {
  let step = 0;
  const notes = melody.split(' ').flatMap((text) => {
    const [name, length] = text.split(':');
    const note = { step, steps: Number(length), pitch: name === '-' ? null : pitchOf(name) };
    step += note.steps;
    return note.pitch === null ? [] : [note];
  });
  const [bass, ...chordPitches] = chord.split(' ').map(pitchOf);
  return { lead, bass, chord: chordPitches, notes: lead ? notes : [], length: step };
}

/** All bars in playing order: { lead, bass, chord, notes: [{ step, steps, pitch }], length }. */
export const TUNE = FORM.flatMap(({ section, lead }) =>
  BARS[section].map((bar) => readBar(bar, lead)),
);
