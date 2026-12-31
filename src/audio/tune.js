// The race tune, written for this game. A bar has 16 steps, and notes are written as
// pitch:steps, with "-" for a rest. Chords are the pitches of the accompaniment, root first.
const BARS = {
  verse: [
    ['C3 E4 G4', 'G4:3 C5:3 E5:2 D5:2 C5:2 E5:4'],
    ['A2 E4 A4', 'A4:3 C5:3 E5:2 D5:4 -:4'],
    ['F2 F4 A4', 'F4:3 A4:3 C5:2 D5:2 C5:2 A4:4'],
    ['G2 D4 B4', 'B4:3 D5:3 G5:2 F5:4 -:4'],
    ['C3 E4 G4', 'E5:3 G5:3 E5:2 C5:2 D5:2 E5:4'],
    ['A2 E4 A4', 'C5:3 E5:3 A5:2 G5:4 E5:4'],
    ['G2 F4 B4', 'F5:3 E5:3 D5:2 G5:3 F5:3 D5:2'],
    ['C3 E4 G4', 'C5:6 G4:2 C5:4 -:4'],
  ],
  chorus: [
    ['F2 F4 A4', 'A5:4 -:2 F5:2 A5:2 G5:2 F5:4'],
    ['G2 D4 B4', 'G5:4 -:2 D5:2 G5:2 F5:2 D5:4'],
    ['E2 E4 G4', 'E5:3 G5:3 B5:2 A5:2 G5:2 E5:4'],
    ['A2 E4 A4', 'A5:6 G5:2 E5:4 -:4'],
    ['F2 F4 A4', 'F5:2 F5:2 A5:4 G5:2 F5:2 C5:4'],
    ['G2 D4 B4', 'D5:2 D5:2 G5:4 F5:2 D5:2 B4:4'],
    ['C3 E4 G4', 'C5:3 E5:3 G5:2 E5:8'],
    ['G2 F4 B4', 'D5:4 F5:4 B4:4 -:4'],
  ],
  bridge: [
    ['G#2 D#4 G#4', 'C5:6 D#5:2 G#5:8'],
    ['A#2 F4 A#4', 'D5:6 F5:2 A#5:8'],
    ['C3 E4 G4', 'G5:3 E5:3 G5:2 E5:4 C5:4'],
    ['C3 E4 G4', '-:8 G4:2 A4:2 B4:2 C5:2'],
    ['G#2 D#4 G#4', 'D#5:6 C5:2 G#4:8'],
    ['A#2 F4 A#4', 'F5:6 D5:2 A#4:8'],
    ['G2 D4 B4', 'B4:2 D5:2 G5:4 F5:2 D5:2 B4:4'],
    ['G2 F4 B4', 'G4:2 -:2 G4:2 -:2 B4:2 D5:2 F5:4'],
  ],
};

// Long enough not to wear thin; `lead` is the instrument that carries the melody.
const FORM = [
  { section: 'verse', lead: 'marimba' },
  { section: 'verse', lead: 'brass' },
  { section: 'chorus', lead: 'brass' },
  { section: 'bridge', lead: 'marimba' },
  { section: 'verse', lead: 'whistle' },
  { section: 'chorus', lead: 'marimba' },
  { section: 'bridge', lead: 'whistle' },
  { section: 'chorus', lead: 'brass' },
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
  return { lead, bass, chord: chordPitches, notes, length: step };
}

/** All bars in playing order: { lead, bass, chord, notes: [{ step, steps, pitch }], length }. */
export const TUNE = FORM.flatMap(({ section, lead }) =>
  BARS[section].map((bar) => readBar(bar, lead)),
);
