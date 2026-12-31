import * as THREE from 'three';
import './styles.css';
import { Sound } from './audio/sound.js';
import { Cup } from './cup.js';
import { CHARACTERS } from './data/characters.js';
import { GRAPHICS } from './data/graphics.js';
import { DIFFICULTIES } from './data/modes.js';
import { STORE_BY_ID } from './data/stores.js';
import { currentLanguage, preferredLanguage, setLanguage, texts } from './i18n/index.js';
import { InputReader } from './input/input.js';
import { MatchSession } from './matchSession.js';
import { Match } from './sim/match.js';
import { shuffled } from './sim/random.js';
import { createPauseDialog, createResultsDialog } from './ui/dialogs.js';
import { element } from './ui/dom.js';
import { createMenu, savedLanguage } from './ui/menu.js';
import { saveBestTime } from './ui/storage.js';
import { renderThumbnails } from './view/thumbnails.js';

const RACERS_PER_MATCH = 4;
// Leaves time to see the finish before the results cover it.
const RESULTS_DELAY_MILLISECONDS = 1600;

class Game {
  constructor(canvas, ui) {
    const parameters = new URLSearchParams(window.location.search);
    this.isDemo = parameters.has('demo');
    this.speed = Number(parameters.get('speed')) || 1;
    this.ui = ui;
    this.renderer = createRenderer(canvas);
    this.images = renderThumbnails();
    this.input = new InputReader();
    this.sound = new Sound();
    this.session = null;
    this.dialog = null;
    this.lastFrame = 0;
    window.addEventListener('keydown', (event) => this.handleKey(event));
    window.addEventListener('blur', () => this.pause());
    this.renderer.setAnimationLoop((time) => this.frame(time));
    this.showMenu();
  }

  frame(milliseconds) {
    const elapsed = (milliseconds - this.lastFrame) / 1000;
    this.lastFrame = milliseconds;
    if (!this.session) return;
    this.session.frame(elapsed);
    if (this.session.match.isOver && !this.isFinishing) this.finishMatch();
  }

  showMenu() {
    this.closeSession();
    this.sound.stopMusic();
    this.menu = createMenu(this.images, {
      onStart: (config) => this.startGame(config),
      onLanguage: (language) => this.changeLanguage(language),
    });
    this.ui.replaceChildren(this.menu);
  }

  changeLanguage(language) {
    useLanguage(language);
    this.showMenu();
    // The menu was rebuilt, so keyboard users would otherwise lose their place.
    this.menu.querySelector('[name=language]:checked').focus();
  }

  startGame(config) {
    this.sound.unlock();
    this.cup = config.mode === 'cup' ? new Cup() : null;
    this.config = { ...config, entrants: this.createEntrants(config) };
    this.startMatch();
  }

  createEntrants({ mode, characterIds, difficulty }) {
    const humans = characterIds.map((characterId) => ({ characterId, isHuman: true, pace: 1 }));
    if (mode === 'trial') return humans;
    const pace = DIFFICULTIES.find(({ id }) => id === difficulty).aiPace;
    const free = CHARACTERS.filter(({ id }) => !characterIds.includes(id));
    const rivals = shuffled(Math.random, free)
      .slice(0, RACERS_PER_MATCH - humans.length)
      .map(({ id }) => ({ characterId: id, isHuman: false, pace }));
    return [...humans, ...rivals];
  }

  startMatch() {
    this.closeSession();
    const { mode, storeId, entrants, characterIds } = this.config;
    const store = STORE_BY_ID[this.cup?.storeId ?? storeId];
    const match = new Match({
      store,
      mode: this.cup ? 'list' : mode,
      entrants,
      seed: Math.floor(Math.random() * 2 ** 32),
    });
    const graphics = GRAPHICS.find(({ id }) => id === this.config.graphics);
    const { renderer, input, sound, images, isDemo, speed } = this;
    this.session = new MatchSession({
      match,
      renderer,
      input,
      sound,
      images,
      graphics,
      isDemo,
      speed,
    });
    this.isFinishing = false;
    this.ui.replaceChildren(this.session.hud.element);
    input.start(characterIds.length);
    sound.playMusic({ ...store.music, seed: store.seed });
  }

  finishMatch() {
    this.isFinishing = true;
    this.input.stop();
    const { match } = this.session;
    const isRecord =
      match.mode === 'trial' &&
      !this.isDemo &&
      saveBestTime(match.floor.store.id, match.racers[0].finishTime);
    const cup = this.cup?.record(match);
    const isCupRunning = cup && !cup.isLast;
    const { dialogs } = texts();
    const replay = () => (this.cup ? this.startGame(this.config) : this.startMatch());
    const actions = [
      isCupRunning ? [dialogs.nextStore, () => this.startMatch()] : [dialogs.again, replay],
      [dialogs.toMenu, () => this.showMenu()],
    ];
    const { session } = this;
    setTimeout(() => {
      // The player may already have left for the menu.
      if (this.session !== session) return;
      this.openDialog(createResultsDialog({ match, isRecord, cup, actions }));
    }, RESULTS_DELAY_MILLISECONDS);
  }

  handleKey(event) {
    if (event.code === 'KeyM') this.sound.setMuted(!this.sound.isMuted);
    if (event.code !== 'Escape' || !this.session) return;
    if (this.session.isPaused) this.resume();
    else this.pause();
  }

  pause() {
    if (!this.session || this.session.isPaused || this.isFinishing || this.isDemo) return;
    this.session.isPaused = true;
    this.input.stop();
    this.sound.stopMusic();
    this.openDialog(
      createPauseDialog({ onResume: () => this.resume(), onQuit: () => this.showMenu() }),
    );
  }

  resume() {
    const { store } = this.session.match.floor;
    this.closeDialog();
    this.session.isPaused = false;
    this.input.start(this.config.characterIds.length);
    this.sound.playMusic({ ...store.music, seed: store.seed });
  }

  openDialog(dialog) {
    this.closeDialog();
    this.dialog = dialog;
    this.ui.append(dialog);
  }

  closeDialog() {
    this.dialog?.remove();
    this.dialog = null;
  }

  closeSession() {
    this.closeDialog();
    this.session?.dispose();
    this.session = null;
  }
}

function useLanguage(language) {
  setLanguage(language);
  document.documentElement.lang = currentLanguage();
  document.querySelector('meta[name=description]').content = texts().description;
}

function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  return renderer;
}

const ui = document.getElementById('ui');
useLanguage(savedLanguage() ?? preferredLanguage(navigator.languages));
try {
  new Game(document.getElementById('stage'), ui);
} catch (error) {
  console.error(error);
  ui.replaceChildren(element('p', { className: 'fatal' }, texts().startFailed));
}
