import { createRandom, pick } from '../sim/random.js';

const STEPS_PER_BAR = 16;
const BARS = 8;
const SCHEDULE_AHEAD_SECONDS = 0.2;
const TIMER_MILLISECONDS = 60;
const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };
// Chords as scale degrees, one per bar.
const PROGRESSIONS = {
  major: [0, 3, 1, 4, 0, 5, 3, 4],
  minor: [0, 5, 3, 4, 0, 2, 5, 4],
};
const LEAD_RHYTHMS = [
  [0, 3, 6, 8, 12],
  [0, 4, 6, 10, 12, 14],
  [2, 4, 7, 10, 12],
];

/** Composes a looping tune from a seed and plays it with simple oscillators. */
export class Music {
  constructor(context, output, noise) {
    this.context = context;
    this.noise = noise;
    this.output = output;
  }

  start({ tempo, root, minor, seed }) {
    this.stop();
    this.root = root;
    this.scaleName = minor ? 'minor' : 'major';
    this.stepSeconds = 60 / tempo / 4;
    this.lead = this.composeLead(createRandom(seed));
    this.position = 0;
    this.nextStepTime = this.context.currentTime + 0.05;
    this.timer = setInterval(() => this.schedule(), TIMER_MILLISECONDS);
  }

  stop() {
    clearInterval(this.timer);
  }

  /** The melody walks by small steps and lands on a chord note at the start of each bar. */
  composeLead(random) {
    const lead = new Map();
    const rhythms = [pick(random, LEAD_RHYTHMS), pick(random, LEAD_RHYTHMS)];
    let degree = 7;
    for (let bar = 0; bar < BARS; bar += 1) {
      const chord = PROGRESSIONS[this.scaleName][bar];
      for (const step of rhythms[bar % 2]) {
        degree += pick(random, [-2, -1, -1, 1, 1, 2]);
        if (step === rhythms[bar % 2][0]) degree = 7 + chord + pick(random, [0, 2]);
        degree = Math.min(15, Math.max(5, degree));
        lead.set(bar * STEPS_PER_BAR + step, degree);
      }
    }
    return lead;
  }

  schedule() {
    const horizon = this.context.currentTime + SCHEDULE_AHEAD_SECONDS;
    // A background tab pauses the timer; skip what was missed instead of playing it all at once.
    this.nextStepTime = Math.max(this.nextStepTime, this.context.currentTime);
    while (this.nextStepTime < horizon) {
      this.playStep(this.position, this.nextStepTime);
      this.position = (this.position + 1) % (BARS * STEPS_PER_BAR);
      this.nextStepTime += this.stepSeconds;
    }
  }

  playStep(position, time) {
    const step = position % STEPS_PER_BAR;
    const chord = PROGRESSIONS[this.scaleName][Math.floor(position / STEPS_PER_BAR)];
    if ([0, 3, 6, 8, 11, 14].includes(step)) {
      this.note(chord, -24, time, { type: 'sawtooth', length: 1.8, volume: 0.35 });
    }
    if (step % 4 === 2) {
      for (const third of [0, 2, 4]) {
        this.note(chord + third, 0, time, { type: 'triangle', length: 1.2, volume: 0.22 });
      }
    }
    const lead = this.lead.get(position);
    if (lead !== undefined) {
      this.note(lead, 0, time, { type: 'square', length: 2.4, volume: 0.16 });
    }
    if (step % 8 === 0) this.kick(time);
    if (step % 8 === 4) this.click(time, 1400, 0.12, 0.35);
    if (step % 2 === 0) this.click(time, 7000, 0.03, 0.12);
  }

  note(degree, transpose, time, { type, length, volume }) {
    const scale = SCALES[this.scaleName];
    const octave = Math.floor(degree / scale.length);
    const pitch = this.root + transpose + octave * 12 + scale[degree % scale.length];
    const oscillator = this.context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
    const filter = this.context.createBiquadFilter();
    filter.frequency.value = 1800;
    const seconds = length * this.stepSeconds;
    oscillator.connect(filter).connect(this.fadeOut(time, seconds, volume));
    oscillator.start(time);
    oscillator.stop(time + seconds);
  }

  kick(time) {
    const oscillator = this.context.createOscillator();
    oscillator.frequency.setValueAtTime(140, time);
    oscillator.frequency.exponentialRampToValueAtTime(45, time + 0.12);
    oscillator.connect(this.fadeOut(time, 0.18, 0.9));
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

  fadeOut(time, seconds, volume) {
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + seconds);
    gain.connect(this.output);
    return gain;
  }
}
