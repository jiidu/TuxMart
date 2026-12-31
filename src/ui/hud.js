import { formatTime } from '../i18n/format.js';
import { texts } from '../i18n/index.js';
import { collectedCount } from '../sim/rules.js';
import { RACER_COLORS } from '../view/racerModel.js';
import { cssColor, element } from './dom.js';
import { Minimap } from './minimap.js';

const MESSAGE_MILLISECONDS = 1900;

/** The overlay of a match: one panel per human player plus the shared clock. */
export class Hud {
  constructor(match, images) {
    this.match = match;
    this.clock = element('div', { className: 'clock' });
    this.countdown = element('div', { className: 'countdown' });
    this.loudspeaker = element('div', { className: 'loudspeaker' });
    const humans = match.racers.filter((racer) => racer.isHuman);
    this.panels = humans.map((racer) => new PlayerPanel(match, racer, images));
    this.element = element(
      'div',
      { className: 'hud' },
      ...this.panels.map((panel) => panel.element),
      this.clock,
      this.loudspeaker,
      this.countdown,
    );
  }

  handleEvent(event) {
    if (event.type === 'countdown') this.showCountdown(event.number);
    if (event.type === 'go') this.showCountdown(texts().hud.go);
    this.panels.forEach((panel) => panel.handleEvent(event));
  }

  announce(text) {
    // A fresh element restarts the CSS animation, which also hides the line again.
    this.loudspeaker.replaceChildren(element('span', {}, texts().hud.announcement(text)));
  }

  showCountdown(text) {
    // A fresh element restarts the CSS animation.
    this.countdown.replaceChildren(element('span', {}, String(text)));
  }

  update() {
    const { match } = this;
    const secondsLeft = match.rules.secondsLeft();
    this.clock.textContent = formatTime(secondsLeft ?? match.time);
    this.clock.classList.toggle('urgent', secondsLeft !== null && secondsLeft < 10);
    this.panels.forEach((panel) => panel.update());
  }
}

class PlayerPanel {
  constructor(match, racer, images) {
    this.match = match;
    this.racer = racer;
    this.images = images;
    this.minimap = new Minimap(match, racer);
    this.goal = match.mode === 'offers' ? this.createOffer() : this.createList();
    this.standings = element('ol', { className: 'standings' });
    this.stamina = element('div', { className: 'stamina-fill' });
    this.powerup = element('div', { className: 'powerup' });
    this.message = element('div', { className: 'message', role: 'status' });
    this.element = element(
      'section',
      { className: 'panel', style: { '--player': cssColor(RACER_COLORS[racer.id]) } },
      element('div', { className: 'panel-left' }, this.goal),
      element('div', { className: 'panel-right' }, this.standings, this.minimap.canvas),
      element(
        'div',
        { className: 'panel-bottom' },
        this.powerup,
        element('div', { className: 'stamina', title: texts().hud.sprint }, this.stamina),
      ),
      this.message,
    );
    this.shownPowerup = undefined;
  }

  createList() {
    this.listItems = this.racer.list.map(({ productId }) =>
      element(
        'li',
        { dataset: { product: productId } },
        element('img', { src: this.images.products[productId], alt: '' }),
        element(
          'span',
          {},
          texts().products[productId].name,
          element('small', {}, texts().products[productId].brand),
        ),
      ),
    );
    return element(
      'div',
      { className: 'receipt list' },
      element('h2', {}, texts().hud.list),
      element('ul', {}, ...this.listItems),
    );
  }

  createOffer() {
    this.offerImage = element('img', { alt: '' });
    this.offerName = element('strong');
    this.offerValue = element('span', { className: 'price' });
    return element(
      'div',
      { className: 'receipt offer' },
      element('h2', {}, texts().hud.offer),
      this.offerImage,
      this.offerName,
      this.offerValue,
    );
  }

  handleEvent(event) {
    const { hud, products, characters, powerups } = texts();
    const product = products[event.productId];
    if (event.type === 'offer') this.show(hud.offerStarted(product.name));
    if (event.type === 'offerTaken' && event.racer !== this.racer) {
      this.show(hud.offerLost(characters[event.racer.characterId].name));
    }
    if (event.racer !== this.racer) return;
    const messages = {
      pickup: () => this.pickupMessage(product),
      listDone: () => hud.listDone,
      finish: () => hud.finished(event.place),
      deposit: () => hud.inCart(product.name),
      miss: () => hud.missed,
      spill: () => hud.spilled(product.name),
      powerup: () => `${powerups[event.powerupId].name}: ${powerups[event.powerupId].hint}`,
      slip: () => hud.slipped,
      robotHit: () => hud.robotHit,
      cartLeft: () => hud.cartLeft,
      rideStart: () => hud.rides[event.route.kind],
      offerTaken: () => hud.offerTaken(event.value),
    };
    const text = messages[event.type]?.();
    if (text) this.show(text);
  }

  pickupMessage({ name, brand }) {
    if (this.match.mode === 'offers') return null;
    return texts().hud.pickedUp(name, brand);
  }

  show(text) {
    clearTimeout(this.messageTimer);
    this.message.replaceChildren(element('span', {}, text));
    this.messageTimer = setTimeout(() => this.message.replaceChildren(), MESSAGE_MILLISECONDS);
  }

  update() {
    const { racer } = this;
    this.minimap.draw();
    this.stamina.style.transform = `scaleX(${racer.stamina})`;
    this.updatePowerup();
    this.updateStandings();
    if (this.match.mode === 'offers') this.updateOffer();
    else this.updateList();
  }

  updateList() {
    this.racer.list.forEach(({ collected, productId }, index) => {
      this.listItems[index].classList.toggle('collected', collected);
      this.listItems[index].classList.toggle('carried', this.racer.carrying === productId);
    });
  }

  updateOffer() {
    const { offer } = this.match.rules;
    this.goal.classList.toggle('waiting', !offer);
    this.offerValue.textContent = offer ? `−${Math.round(offer.value)}` : '…';
    if (!offer || offer.productId === this.shownOffer) return;
    this.shownOffer = offer.productId;
    this.offerImage.src = this.images.products[offer.productId];
    this.offerName.textContent = texts().products[offer.productId].name;
  }

  updatePowerup() {
    const { powerup } = this.racer;
    if (powerup === this.shownPowerup) return;
    this.shownPowerup = powerup;
    const image = powerup ? [element('img', { src: this.images.powerups[powerup], alt: '' })] : [];
    this.powerup.replaceChildren(...image);
    this.powerup.title = powerup ? texts().powerups[powerup].name : texts().hud.noPowerup;
  }

  updateStandings() {
    const { match, racer } = this;
    if (match.racers.length === 1) return;
    const score = (other) => {
      if (match.mode === 'offers') return other.score;
      return other.finishTime === null
        ? `${collectedCount(other)}/${other.list.length}`
        : texts().hud.atCheckout;
    };
    const signature = match.standings().map((other) => `${other.id}:${score(other)}`);
    if (signature.join() === this.shownStandings) return;
    this.shownStandings = signature.join();
    this.standings.replaceChildren(
      ...match.standings().map((other) =>
        element(
          'li',
          {
            className: other === racer ? 'own' : '',
            style: { '--racer': cssColor(RACER_COLORS[other.id]) },
          },
          element('span', {}, texts().characters[other.characterId].name),
          element('b', {}, String(score(other))),
        ),
      ),
    );
  }
}
