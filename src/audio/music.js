import { TUNE } from './tune.js';

const STEPS_PER_BAR = 16;
const SCHEDULE_AHEAD_SECONDS = 0.2;
const TIMER_MILLISECONDS = 60;
// Every second sixteenth comes a little late, which makes the rhythm bounce.
const SWING = 0.18;
const HURRY = 1.16;
const BARS_PER_SECTION = 8;

// `harmonics` are [multiple of the pitch, share of the volume].
const INSTRUMENTS = {
  marimba: { type: 'sine', harmonics: [[1, 1], [4, 0.22]], cutoff: 5000, volume: 0.42, ring: 1.3 }, // prettier-ignore
  brass: { type: 'sawtooth', harmonics: [[1, 1], [1.006, 0.7]], cutoff: 1500, volume: 0.15, ring: 1 }, // prettier-ignore
  whistle: {
    type: 'triangle',
    harmonics: [
      [1, 1],
      [2, 0.12],
    ],
    cutoff: 3200,
    volume: 0.3,
    ring: 1,
  },
  organ: { type: 'triangle', harmonics: [[1, 1], [2, 0.3]], cutoff: 1800, volume: 0.11, ring: 0.8 }, // prettier-ignore
  bass: {
    type: 'triangle',
    harmonics: [
      [1, 1],
      [2, 0.25],
    ],
    cutoff: 700,
    volume: 0.5,
    ring: 0.9,
  },
};
// Bass notes as [step, semitones above the root].
const BASS_LINE = [
  [0, 0],
  [3, 0],
  [4, 12],
  [6, 7],
  [8, 0],
  [11, 0],
  [12, 12],
  [14, 7],
];
const KICKS = [0, 6, 8];
const SNARES = [4, 12];
const FILL = [10, 12, 13, 14, 15];

/** Plays the race tune in a loop with simple oscillators. */
export class Music {
  constructor(context, output, noise) {
    Object.assign(this, { context, output, noise });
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
      const delay = this.position % 2 === 1 ? this.stepSeconds * SWING : 0;
      this.playStep(this.position, this.nextStepTime + delay);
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
    if (bass) this.play('bass', bar.bass + bass[1], time, 2);
    if (step % 4 === 2) bar.chord.forEach((pitch) => this.play('organ', pitch, time, 1.4));
    this.playDrums(step, barIndex % BARS_PER_SECTION === BARS_PER_SECTION - 1, time);
  }

  playDrums(step, isLastBar, time) {
    if (KICKS.includes(step)) this.kick(time);
    const isFill = isLastBar && FILL.includes(step);
    if (SNARES.includes(step) || isFill) this.click(time, 1600, 0.11, 0.26);
    if (step % 2 === 0) this.click(time, 8000, step % 4 === 2 ? 0.06 : 0.025, 0.07);
  }

  play(instrument, pitch, time, steps) {
    const { type, harmonics, cutoff, volume, ring } = INSTRUMENTS[instrument];
    const frequency = 440 * 2 ** ((pitch - 69) / 12);
    const seconds = steps * this.stepSeconds * ring;
    const filter = this.context.createBiquadFilter();
    filter.frequency.value = cutoff;
    filter.connect(this.fadeOut(time, seconds, volume));
    for (const [multiple, share] of harmonics) {
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency * multiple;
      gain.gain.value = share;
      oscillator.connect(gain).connect(filter);
      oscillator.start(time);
      oscillator.stop(time + seconds);
    }
  }

  kick(time) {
    const oscillator = this.context.createOscillator();
    oscillator.frequency.setValueAtTime(130, time);
    oscillator.frequency.exponentialRampToValueAtTime(45, time + 0.12);
    oscillator.connect(this.fadeOut(time, 0.18, 0.7));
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
  fadeOut(time, seconds, volume) {
    const attack = 0.006;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(volume, time + attack);
    gain.gain.exponentialRampToValueAtTime(0.001, time + seconds);
    gain.connect(this.output);
    return gain;
  }
}
