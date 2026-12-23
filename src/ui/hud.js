import { POWERUPS } from '../data/powerups.js';
import { PRODUCT_BY_ID } from '../data/products.js';
import { collectedCount } from '../sim/rules.js';
import { RACER_COLORS } from '../view/racerModel.js';
import { cssColor, element, formatTime } from './dom.js';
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
    if (event.type === 'go') this.showCountdown('Kauppaan!');
    this.panels.forEach((panel) => panel.handleEvent(event));
  }

  announce(text) {
    // A fresh element restarts the CSS animation, which also hides the line again.
    this.loudspeaker.replaceChildren(element('span', {}, `Kuulutus: ${text}`));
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
        element('div', { className: 'stamina', title: 'Spurtti' }, this.stamina),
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
          PRODUCT_BY_ID[productId].name,
          element('small', {}, PRODUCT_BY_ID[productId].brand),
        ),
      ),
    );
    return element(
      'div',
      { className: 'receipt list' },
      element('h2', {}, 'Ostoslista'),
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
      element('h2', {}, 'Tarjous nyt'),
      this.offerImage,
      this.offerName,
      this.offerValue,
    );
  }

  handleEvent(event) {
    if (event.type === 'offer') {
      this.show(`Tarjouksessa ${PRODUCT_BY_ID[event.productId].name.toLowerCase()}!`);
    }
    if (event.type === 'offerTaken' && event.racer !== this.racer) {
      this.show(`${event.racer.name} ehti ensin`);
    }
    if (event.racer !== this.racer) return;
    const messages = {
      pickup: () => this.pickupMessage(event.productId),
      listDone: () => 'Lista valmis! Kassalle!',
      finish: () => `Kassalla sijalla ${event.place}!`,
      deposit: () => `${PRODUCT_BY_ID[event.productId].name} kärryssä!`,
      miss: () => 'Ohi meni! Poimi lattialta.',
      spill: () => `${PRODUCT_BY_ID[event.productId].name} putosi kärrystä!`,
      powerup: () => `${POWERUPS[event.powerupId].name}: ${POWERUPS[event.powerupId].hint}`,
      slip: () => 'Saippuaa!',
      robotHit: () => 'Varo robotteja!',
      cartLeft: () => 'Kärry jäi tähän. Muista minne!',
      offerTaken: () => `Säästit ${event.value} pistettä!`,
    };
    const text = messages[event.type]?.();
    if (text) this.show(text);
  }

  pickupMessage(productId) {
    if (this.match.mode === 'offers') return null;
    const { name, brand } = PRODUCT_BY_ID[productId];
    return `${name} ”${brand}” mukana. Heitä kärryyn!`;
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
    this.offerName.textContent = PRODUCT_BY_ID[offer.productId].name;
  }

  updatePowerup() {
    const { powerup } = this.racer;
    if (powerup === this.shownPowerup) return;
    this.shownPowerup = powerup;
    const image = powerup ? [element('img', { src: this.images.powerups[powerup], alt: '' })] : [];
    this.powerup.replaceChildren(...image);
    this.powerup.title = powerup ? POWERUPS[powerup].name : 'Ei esinettä';
  }

  updateStandings() {
    const { match, racer } = this;
    if (match.racers.length === 1) return;
    const score = (other) => {
      if (match.mode === 'offers') return other.score;
      return other.finishTime === null
        ? `${collectedCount(other)}/${other.list.length}`
        : 'Kassalla';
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
          element('span', {}, other.name),
          element('b', {}, String(score(other))),
        ),
      ),
    );
  }
}
