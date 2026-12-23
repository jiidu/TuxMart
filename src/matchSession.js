import { Announcer } from './audio/announcer.js';
import { AiDriver } from './sim/aiDriver.js';
import { STEP_SECONDS } from './sim/constants.js';
import { Hud } from './ui/hud.js';
import { MatchView } from './view/matchView.js';

// After a long pause (for example a hidden tab) the lost time is dropped instead of replayed.
const MAX_FRAME_SECONDS = 0.1;

/** Connects one running match to its inputs, view, sounds and overlay. */
export class MatchSession {
  /** @param options.isDemo lets computer drivers play for the humans too */
  constructor({ match, renderer, input, sound, images, graphics, isDemo, speed }) {
    Object.assign(this, { match, input, sound, isDemo, speed });
    this.view = new MatchView(renderer, match, graphics);
    this.hud = new Hud(match, images);
    this.announcer = new Announcer();
    this.unusedSeconds = 0;
    this.isPaused = false;
    this.controls = this.createControls();
  }

  createControls() {
    let playerIndex = 0;
    return this.match.racers.map((racer) => {
      if (racer.isHuman && !this.isDemo) {
        const player = playerIndex;
        playerIndex += 1;
        return () => this.input.read(player);
      }
      const driver = new AiDriver(this.match, racer);
      return () => driver.think(STEP_SECONDS);
    });
  }

  frame(elapsedSeconds) {
    const dt = Math.min(elapsedSeconds, MAX_FRAME_SECONDS);
    if (!this.isPaused) {
      this.simulate(dt * this.speed);
      this.view.update(dt);
      this.hud.update();
      this.announce(dt);
    }
    this.view.render();
  }

  announce(dt) {
    if (this.match.isOver) return;
    const line = this.announcer.update(dt);
    if (!line) return;
    this.sound.announce(line);
    this.hud.announce(line);
  }

  simulate(seconds) {
    this.unusedSeconds += seconds;
    while (this.unusedSeconds >= STEP_SECONDS) {
      this.unusedSeconds -= STEP_SECONDS;
      this.match.step(
        this.controls.map((read) => read()),
        STEP_SECONDS,
      );
    }
    for (const event of this.match.takeEvents()) {
      this.view.handleEvent(event);
      this.sound.handleEvent(event);
      this.hud.handleEvent(event);
    }
  }

  dispose() {
    this.view.dispose();
    this.hud.element.remove();
  }
}
