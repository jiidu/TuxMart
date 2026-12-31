import { TUNE } from './tune.js';

const STEPS_PER_BAR = 16;
const SCHEDULE_AHEAD_SECONDS = 0.2;
const TIMER_MILLISECONDS = 60;
const HURRY = 1.16;
// Takes the edge off everything, as if it came from small speakers in the ceiling.
const CEILING_SPEAKER_HERTZ = 3200;
const ECHO = { seconds: 1.4, volume: 0.25 };

// `harmonics` are [multiple of the pitch, share of the volume].
const INSTRUMENTS = {
  electricPiano: { harmonics: [[1, 1], [2, 0.2], [3, 0.05]], cutoff: 1400, volume: 0.13, attack: 0.012, ring: 1.6 }, // prettier-ignore
  vibraphone: { harmonics: [[1, 1], [4, 0.06]], cutoff: 2600, volume: 0.24, attack: 0.01, ring: 1.5 }, // prettier-ignore
  flute: { harmonics: [[1, 1], [2, 0.1]], cutoff: 1800, volume: 0.2, attack: 0.07, ring: 1.2 }, // prettier-ignore
  bass: {
    harmonics: [
      [1, 1],
      [2, 0.3],
    ],
    cutoff: 500,
    volume: 0.42,
    attack: 0.015,
    ring: 1,
  },
};
// Bossa nova. Bass notes are [step, semitones above the root, length in steps].
const BASS_LINE = [
  [0, 0, 6],
  [6, 7, 2],
  [8, 7, 6],
  [14, 0, 2],
];
// The chords fall on different steps in every other bar.
const CHORD_STEPS = [
  [0, 6, 12],
  [4, 10],
];
const CHORD_LENGTH = 3;
const RIM_STEPS = [
  [0, 6, 12],
  [4, 10],
];
const KICKS = [0, 8];

/** Plays the tune of the mall in a loop with simple oscillators. */
export class Music {
  constructor(context, output, noise) {
    Object.assign(this, { context, noise });
    this.output = context.createBiquadFilter();
    this.output.frequency.value = CEILING_SPEAKER_HERTZ;
    this.output.connect(output);
    this.addEcho(output);
  }

  /** The echo of a large hall is noise that dies away. */
  addEcho(output) {
    const { sampleRate } = this.context;
    const buffer = this.context.createBuffer(1, sampleRate * ECHO.seconds, sampleRate);
    const samples = buffer.getChannelData(0);
    const noise = this.noise.getChannelData(0);
    for (let index = 0; index < samples.length; index += 1) {
      samples[index] = noise[index % noise.length] * (1 - index / samples.length) ** 3;
    }
    const echo = this.context.createConvolver();
    echo.buffer = buffer;
    const volume = this.context.createGain();
    volume.gain.value = ECHO.volume;
    this.output.connect(echo).connect(volume).connect(output);
  }

  start({ tempo }) {
    this.stop();
    this.stepSeconds = 60 / tempo / 4;
    this.position = 0;
    this.nextStepTime = this.context.currentTime + 0.05;
    this.timer = setInterval(() => this.schedule(), TIMER_MILLISECONDS);
  }

  stop() {
    clearInterval(this.timer);
  }

  /** For the final rush. */
  hurry() {
    this.stepSeconds /= HURRY;
  }

  schedule() {
    const horizon = this.context.currentTime + SCHEDULE_AHEAD_SECONDS;
    // A background tab pauses the timer; skip what was missed instead of playing it all at once.
    this.nextStepTime = Math.max(this.nextStepTime, this.context.currentTime);
    while (this.nextStepTime < horizon) {
      this.playStep(this.position, this.nextStepTime);
      this.position = (this.position + 1) % (TUNE.length * STEPS_PER_BAR);
      this.nextStepTime += this.stepSeconds;
    }
  }

  playStep(position, time) {
    const step = position % STEPS_PER_BAR;
    const barIndex = Math.floor(position / STEPS_PER_BAR);
    const bar = TUNE[barIndex];
    const note = bar.notes.find((candidate) => candidate.step === step);
    if (note) this.play(bar.lead, note.pitch, time, note.steps);
    const bass = BASS_LINE.find(([bassStep]) => bassStep === step);
    if (bass) this.play('bass', bar.bass + bass[1], time, bass[2]);
    if (CHORD_STEPS[barIndex % 2].includes(step)) {
      bar.chord.forEach((pitch) => this.play('electricPiano', pitch, time, CHORD_LENGTH));
    }
    this.playDrums(step, barIndex, time);
  }

  playDrums(step, barIndex, time) {
    if (KICKS.includes(step)) this.kick(time);
    if (RIM_STEPS[barIndex % 2].includes(step)) this.click(time, 1800, 0.04, 0.07);
    if (step % 2 === 0) this.click(time, 6000, 0.05, step % 4 === 2 ? 0.05 : 0.025);
  }

  play(instrument, pitch, time, steps) {
    const { harmonics, cutoff, volume, attack, ring } = INSTRUMENTS[instrument];
    const frequency = 440 * 2 ** ((pitch - 69) / 12);
    const seconds = steps * this.stepSeconds * ring;
    const filter = this.context.createBiquadFilter();
    filter.frequency.value = cutoff;
    filter.connect(this.fadeOut(time, seconds, volume, attack));
    for (const [multiple, share] of harmonics) {
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.frequency.value = frequency * multiple;
      gain.gain.value = share;
      oscillator.connect(gain).connect(filter);
      oscillator.start(time);
      oscillator.stop(time + seconds);
    }
  }

  kick(time) {
    const oscillator = this.context.createOscillator();
    oscillator.frequency.setValueAtTime(90, time);
    oscillator.frequency.exponentialRampToValueAtTime(45, time + 0.12);
    oscillator.connect(this.fadeOut(time, 0.18, 0.3));
    oscillator.start(time);
    oscillator.stop(time + 0.18);
  }

  click(time, frequency, seconds, volume) {
    const source = this.context.createBufferSource();
    source.buffer = this.noise;
    const filter = this.context.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = frequency;
    source.connect(filter).connect(this.fadeOut(time, seconds, volume));
    source.start(time);
    source.stop(time + seconds);
  }

  /** A short attack avoids clicks at the start of a note. */
  fadeOut(time, seconds, volume, attack = 0.006) {
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(volume, time + attack);
    gain.gain.exponentialRampToValueAtTime(0.001, time + seconds);
    gain.connect(this.output);
    return gain;
  }
}
