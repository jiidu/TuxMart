import { PRODUCT_BY_ID } from './data/products.js';
import { TEXTS } from './data/texts.js';
import { AiDriver } from './sim/aiDriver.js';
import { STEP_SECONDS } from './sim/constants.js';
import { Hud } from './ui/hud.js';
import { MatchView } from './view/matchView.js';

// After a long pause (for example a hidden tab) the lost time is dropped instead of replayed.
const MAX_FRAME_SECONDS = 0.1;
// Once every human has checked out, the computer drivers finish the match in a hurry.
const FAST_FORWARD = 8;

/** Connects one running match to its inputs, view, sounds and overlay. */
export class MatchSession {
  /** @param options.isDemo lets computer drivers play for the humans too */
  constructor({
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
  }) {
    Object.assign(this, { match, input, sound, isDemo, speed });
    this.view = new MatchView(renderer, match, graphics, storeModel);
    this.hud = new Hud(match, images, studio);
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
      this.simulate(dt * this.speed * (this.isWaitingForRivals() ? FAST_FORWARD : 1));
      this.view.update(dt);
      this.hud.update(dt);
    }
    this.view.render();
  }

  isWaitingForRivals() {
    const humans = this.match.racers.filter((racer) => racer.isHuman);
    return !this.isDemo && humans.every((racer) => racer.finishTime !== null);
  }

  /** Reads the offers aloud, so that players can keep their eyes on the road. */
  announceOffer({ type, productId, value, seconds }) {
    const { hud, products, departments } = TEXTS;
    if (type === 'offer') {
      const department = departments[PRODUCT_BY_ID[productId].department];
      this.sound.announce(hud.offerStarted(products[productId].name, value, department));
    }
    if (type === 'checkoutOpen') this.sound.announce(hud.checkoutOpen(seconds));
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
      this.announceOffer(event);
    }
  }

  dispose() {
    this.view.dispose();
    this.hud.element.remove();
  }
}
