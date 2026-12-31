import * as THREE from 'three';
import './styles.css';
import { Sound } from './audio/sound.js';
import { CHARACTERS } from './data/characters.js';
import { GRAPHICS } from './data/graphics.js';
import { DIFFICULTIES } from './data/difficulties.js';
import { MALL } from './data/mall.js';
import { TEXTS } from './data/texts.js';
import { InputReader } from './input/input.js';
import { MatchSession } from './matchSession.js';
import { Floor } from './sim/floor.js';
import { Match } from './sim/match.js';
import { shuffled } from './sim/random.js';
import { navigateWithArrows } from './ui/arrowKeys.js';
import { createPauseDialog, createResultsDialog } from './ui/dialogs.js';
import { element } from './ui/dom.js';
import { createMenu } from './ui/menu.js';
import { CharacterStage } from './view/characterStage.js';
import { createRenderer } from './view/renderer.js';
import { StoreModel } from './view/storeModel.js';
import { Studio } from './view/studio.js';

const RACERS_PER_MATCH = 4;
// Leaves time to see the finish before the results cover it.
const RESULTS_DELAY_MILLISECONDS = 1600;

class Game {
  constructor(canvas, ui) {
    const parameters = new URLSearchParams(window.location.search);
    this.isDemo = parameters.has('demo');
    this.speed = Number(parameters.get('speed')) || 1;
    this.ui = ui;
    this.renderer = createScreenRenderer(canvas);
    this.studio = new Studio();
    this.storeModel = new StoreModel(new Floor(MALL), this.studio);
    this.stage = null;
    this.images = this.studio.createThumbnails();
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
    if (!this.session) {
      this.stage.update(elapsed);
      this.stage.render();
      return;
    }
    this.session.frame(elapsed);
    if (this.session.match.isOver && !this.isFinishing) this.finishMatch();
  }

  showMenu() {
    this.closeSession();
    this.sound.stopMusic();
    this.menu = createMenu(this.images, {
      onStart: (config) => this.startGame(config),
      onPreview: (choices) => this.showStage(choices),
    });
    this.ui.replaceChildren(this.menu);
    // The keyboard works right away, without a click first.
    this.menu.querySelector('[type=submit]').focus();
  }

  /** The mall behind the menu, drawn with the graphics that are being chosen. */
  showStage({ characterIds, graphics: graphicsId, hasMusic, hasEffects }) {
    this.sound.setEnabled({ music: hasMusic, effects: hasEffects });
    const graphics = GRAPHICS.find(({ id }) => id === graphicsId);
    if (this.stage?.graphics !== graphics) {
      this.closeStage();
      this.stage = new CharacterStage(this.renderer, this.storeModel, graphics);
    }
    this.stage.show(characterIds);
  }

  closeStage() {
    this.stage?.dispose();
    this.stage = null;
  }

  startGame(config) {
    this.sound.unlock();
    this.config = { ...config, entrants: this.createEntrants(config) };
    this.startMatch();
  }

  createEntrants({ characterIds, difficulty }) {
    const humans = characterIds.map((characterId) => ({ characterId, isHuman: true, pace: 1 }));
    const { aiPace: pace, wits } = DIFFICULTIES.find(({ id }) => id === difficulty);
    const free = CHARACTERS.filter(({ id }) => !characterIds.includes(id));
    const rivals = shuffled(Math.random, free)
      .slice(0, RACERS_PER_MATCH - humans.length)
      .map(({ id }) => ({ characterId: id, isHuman: false, pace, wits }));
    return [...humans, ...rivals];
  }

  startMatch() {
    this.closeSession();
    this.closeStage();
    const { entrants } = this.config;
    const match = new Match({
      store: MALL,
      entrants,
      seed: Math.floor(Math.random() * 2 ** 32),
    });
    const graphics = GRAPHICS.find(({ id }) => id === this.config.graphics);
    const { renderer, storeModel, studio, input, sound, images, isDemo, speed } = this;
    this.session = new MatchSession({
      match,
      renderer,
      storeModel,
      studio,
      input,
      sound,
      images,
      graphics,
      isDemo,
      speed,
    });
    this.isFinishing = false;
    this.ui.replaceChildren(this.session.hud.element);
    input.start(this.config.characterIds.length);
    sound.playMusic(MALL.music);
  }

  finishMatch() {
    this.isFinishing = true;
    this.input.stop();
    const { session } = this;
    setTimeout(() => {
      // The player may already have left for the menu.
      if (this.session !== session) return;
      this.openDialog(
        createResultsDialog({
          match: session.match,
          onReplay: () => this.startMatch(),
          onMenu: () => this.showMenu(),
        }),
      );
    }, RESULTS_DELAY_MILLISECONDS);
  }

  handleKey(event) {
    const overlay = this.dialog ?? (this.session ? null : this.menu);
    if (overlay) navigateWithArrows(overlay, event);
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
    this.closeDialog();
    this.session.isPaused = false;
    this.input.start(this.config.characterIds.length);
    this.sound.playMusic(MALL.music);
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

function createScreenRenderer(canvas) {
  const renderer = createRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  return renderer;
}

const ui = document.getElementById('ui');
try {
  new Game(document.getElementById('stage'), ui);
} catch (error) {
  console.error(error);
  ui.replaceChildren(element('p', { className: 'fatal' }, TEXTS.startFailed));
}
