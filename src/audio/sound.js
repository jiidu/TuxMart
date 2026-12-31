import { Music } from './music.js';
import { createNoise } from './noise.js';

const LANGUAGE = 'en';
const VOLUME = { effects: 0.5, music: 0.2 };

/** All sound is synthesised, so the game needs no audio files. */
export class Sound {
  constructor() {
    this.context = null;
    this.isMuted = false;
    this.enabled = { music: true, effects: true };
  }

  /** Browsers only allow audio after a click or key press, so this is called from one. */
  unlock() {
    if (this.context) {
      this.context.resume();
      return;
    }
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.connect(this.context.destination);
    this.effects = this.createBus();
    this.noise = createNoise(this.context);
    this.musicBus = this.createBus();
    this.music = new Music(this.context, this.musicBus, this.noise);
    this.setEnabled(this.enabled);
    this.setMuted(this.isMuted);
  }

  createBus() {
    const bus = this.context.createGain();
    bus.connect(this.master);
    return bus;
  }

  /** Turns the music and the effects, including the announcements, on or off for good. */
  setEnabled(enabled) {
    this.enabled = enabled;
    if (!this.context) return;
    this.musicBus.gain.value = enabled.music ? VOLUME.music : 0;
    this.effects.gain.value = enabled.effects ? VOLUME.effects : 0;
  }

  setMuted(isMuted) {
    this.isMuted = isMuted;
    if (isMuted) this.stopSpeech();
    if (this.context) this.master.gain.value = isMuted ? 0 : 1;
  }

  playMusic(options) {
    this.music?.start(options);
  }

  /** Reads a line over the store loudspeaker, if the system has an English voice. */
  announce(text) {
    if (this.isMuted || !this.enabled.effects) return;
    const chimeSeconds = 0.9;
    this.melody([659, 523, 784], 0.25, { length: 0.6, type: 'sine', volume: 0.2 });
    const voice = window.speechSynthesis
      ?.getVoices()
      .find(({ lang }) => lang.toLowerCase().startsWith(LANGUAGE));
    if (!voice) return;
    this.speechTimer = setTimeout(() => {
      const speech = new SpeechSynthesisUtterance(text);
      Object.assign(speech, { voice, lang: voice.lang, volume: 0.7 });
      window.speechSynthesis.speak(speech);
    }, chimeSeconds * 1000);
  }

  stopSpeech() {
    clearTimeout(this.speechTimer);
    window.speechSynthesis?.cancel();
  }

  stopMusic() {
    this.stopSpeech();
    this.music?.stop();
  }

  tone(frequency, { delay = 0, length = 0.15, volume = 0.3, type = 'triangle', slideTo } = {}) {
    if (!this.context) return;
    const start = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + length);
    oscillator.connect(this.envelope(start, length, volume));
    oscillator.start(start);
    oscillator.stop(start + length);
  }

  thud({ frequency = 500, length = 0.2, volume = 0.4 } = {}) {
    if (!this.context) return;
    const start = this.context.currentTime;
    const source = this.context.createBufferSource();
    source.buffer = this.noise;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = frequency;
    source.connect(filter).connect(this.envelope(start, length, volume));
    source.start(start);
    source.stop(start + length);
  }

  envelope(start, length, volume) {
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + length);
    gain.connect(this.effects);
    return gain;
  }

  melody(frequencies, spacing, options) {
    frequencies.forEach((frequency, index) =>
      this.tone(frequency, { delay: index * spacing, ...options }),
    );
  }

  handleEvent(event) {
    // Things that only happen to computer racers stay silent, otherwise the store gets noisy.
    if (!this.context) return;
    const isOwn = !event.racer || event.racer.isHuman;
    const reactions = {
      countdown: () => this.tone(440, { length: 0.25 }),
      go: () => this.tone(880, { length: 0.6 }),
      bump: () => this.thud({ frequency: 700, volume: Math.min(0.5, event.impact / 14) }),
      checkoutOpen: () => this.music.hurry(),
      over: () => this.melody([523, 659, 784, 1047], 0.13, { length: 0.35 }),
      offerTaken: () => this.melody([784, 988], 0.1, { length: 0.2, type: 'sine' }),
    };
    const ownReactions = {
      wallHit: () => this.thud({ frequency: 260, volume: Math.min(0.5, event.impact / 14) }),
      pickup: () => this.melody([1319, 1760], 0.07, { length: 0.14, type: 'square', volume: 0.12 }),
      throw: () => this.tone(400, { slideTo: 800, length: 0.25, type: 'sine', volume: 0.2 }),
      miss: () => this.tone(240, { slideTo: 140, length: 0.3 }),
      deposit: () => this.tone(988, { length: 0.12 }),
      finish: () => this.melody([523, 523, 784, 1047], 0.12, { length: 0.4, type: 'square' }),
      spill: () => this.tone(500, { slideTo: 110, length: 0.45, type: 'sawtooth', volume: 0.2 }),
      slip: () => this.tone(300, { slideTo: 1200, length: 0.35, type: 'sine' }),
      robotHit: () => this.melody([220, 180], 0.1, { type: 'square', length: 0.12 }),
      powerup: () => this.melody([587, 740, 880, 1175], 0.05, { length: 0.12 }),
      rideStart: () => this.playRide(event.route.kind),
      rideEnd: () => this.thud({ frequency: 320, length: 0.25 }),
      cartLeft: () => this.tone(330, { slideTo: 220 }),
      cartTaken: () => this.tone(220, { slideTo: 330 }),
    };
    reactions[event.type]?.();
    if (isOwn) ownReactions[event.type]?.();
    if (event.type === 'usePowerup') this.playPowerup(event.powerupId);
  }

  playRide(kind) {
    const reactions = {
      vacuum: () => {
        this.thud({ frequency: 1800, length: 1.6, volume: 0.3 });
        this.tone(140, { slideTo: 900, length: 1.4, type: 'sawtooth', volume: 0.1 });
      },
      trapdoor: () => {
        this.thud({ frequency: 400, length: 0.3 });
        this.tone(180, { slideTo: 1100, length: 0.7, type: 'sine' });
      },
    };
    reactions[kind]();
  }

  playPowerup(powerupId) {
    const reactions = {
      horn: () =>
        [233, 294].forEach((note) =>
          this.tone(note, { length: 0.8, type: 'sawtooth', volume: 0.2 }),
        ),
      soap: () => this.tone(700, { slideTo: 250, length: 0.3, type: 'sine' }),
      espresso: () => this.tone(200, { slideTo: 900, length: 0.5, type: 'sawtooth', volume: 0.15 }),
      magnet: () => this.melody([440, 660], 0.08, { length: 0.1, type: 'square', volume: 0.12 }),
    };
    reactions[powerupId]();
  }
}
