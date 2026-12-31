import { formatTime } from './format.js';
import { DEPARTMENT_BY_ID } from '../data/departments.js';
import { PRODUCT_BY_ID } from '../data/products.js';
import { TEXTS } from '../data/texts.js';
import { RACER_COLORS } from '../view/racerModel.js';
import { cssColor, element } from './dom.js';
import { Advert } from './advert.js';
import { Minimap } from './minimap.js';
import { TIP_ACTIONS, TipPicker } from './tips.js';

const MESSAGE_MILLISECONDS = 1900;

/** The overlay of a match: one panel per human player plus the shared clock. */
export class Hud {
  constructor(match, images, studio) {
    this.match = match;
    this.images = images;
    this.banner = element('div', { className: 'banner', role: 'status' });
    this.clock = element('div', { className: 'clock' });
    this.countdown = element('div', { className: 'countdown' });
    const humans = match.racers.filter((racer) => racer.isHuman);
    this.panels = humans.map(
      (racer, player) => new PlayerPanel({ match, racer, images, studio, player }),
    );
    this.element = element(
      'div',
      { className: 'hud' },
      ...this.panels.map((panel) => panel.element),
      this.clock,
      this.banner,
      this.countdown,
    );
  }

  handleEvent(event) {
    if (event.type === 'countdown') this.showCountdown(event.number);
    if (event.type === 'go') this.showCountdown(TEXTS.hud.go);
    this.showBannerFor(event);
    this.panels.forEach((panel) => panel.handleEvent(event));
  }

  /** The big news that concern everybody: what is on offer and who got it. */
  showBannerFor({ type, productId, racer, value, seconds }) {
    const { hud, products, characters, departments } = TEXTS;
    const departmentId = PRODUCT_BY_ID[productId]?.department;
    const product = products[productId]?.name;
    const banners = {
      offer: () => ({
        text: hud.offerStarted(product, value, departments[departmentId]),
        color: cssColor(DEPARTMENT_BY_ID[departmentId].color),
      }),
      offerTaken: () => ({
        text: hud.offerTaken(characters[racer.characterId].name, product, value),
        color: cssColor(RACER_COLORS[racer.id]),
      }),
      offerExpired: () => ({ text: hud.offerExpired }),
      checkoutOpen: () => ({ text: hud.checkoutOpen(seconds) }),
    };
    const banner = banners[type]?.();
    if (!banner) return;
    const picture = productId
      ? [element('img', { src: this.images.products[productId], alt: '' })]
      : [];
    // A fresh element restarts the CSS animation, which also hides the banner again.
    this.banner.replaceChildren(
      element(
        'div',
        { className: 'banner-card', style: { '--accent': banner.color ?? 'var(--mustard)' } },
        ...picture,
        element('strong', {}, banner.text),
      ),
    );
  }

  showCountdown(text) {
    // A fresh element restarts the CSS animation.
    this.countdown.replaceChildren(element('span', {}, String(text)));
  }

  update(dt) {
    const { match } = this;
    const secondsLeft = match.rules.secondsLeft();
    this.clock.textContent = formatTime(secondsLeft ?? match.time);
    this.clock.classList.toggle('urgent', secondsLeft !== null && secondsLeft < 10);
    this.panels.forEach((panel) => panel.update(dt));
  }
}

class PlayerPanel {
  constructor({ match, racer, images, studio, player }) {
    this.match = match;
    this.racer = racer;
    this.player = player;
    this.tips = new TipPicker(match, racer);
    this.tip = element('div', { className: 'tip' });
    this.images = images;
    this.minimap = new Minimap(match, racer);
    this.goal = this.createOffer();
    this.advert = new Advert(studio, racer.characterId);
    this.standings = element('ol', { className: 'standings' });
    this.stamina = element('div', { className: 'stamina-fill' });
    this.powerup = element('div', { className: 'powerup' });
    this.message = element('div', { className: 'message', role: 'status' });
    this.element = element(
      'section',
      { className: 'panel', style: { '--player': cssColor(RACER_COLORS[racer.id]) } },
      element('div', { className: 'panel-left' }, this.goal, this.advert.element),
      element('div', { className: 'panel-right' }, this.standings, this.minimap.canvas),
      element(
        'div',
        { className: 'panel-bottom' },
        this.powerup,
        element('div', { className: 'stamina', title: TEXTS.hud.sprint }, this.stamina),
      ),
      this.message,
      this.tip,
    );
    this.shownPowerup = undefined;
  }

  createOffer() {
    this.offerImage = element('img', { alt: '' });
    this.offerTitle = element('h2');
    this.offerName = element('strong');
    this.offerValue = element('span', { className: 'price' });
    this.offerPlace = element('span', { className: 'department' });
    return element(
      'div',
      { className: 'receipt offer' },
      this.offerTitle,
      this.offerImage,
      this.offerName,
      this.offerValue,
      this.offerPlace,
    );
  }

  handleEvent(event) {
    const { hud, products, powerups } = TEXTS;
    const product = products[event.productId];
    if (event.racer !== this.racer) return;
    if (event.type === 'offerTaken') this.advert.show(event.productId);
    const messages = {
      pickup: () => this.pickupMessage(product),
      finish: () => this.finishMessage(event.place),
      deposit: () => hud.inCart(product.name),
      miss: () => hud.missed,
      spill: () => hud.spilled(product.name),
      powerup: () => `${powerups[event.powerupId].name}: ${powerups[event.powerupId].hint}`,
      slip: () => hud.slipped,
      robotHit: () => hud.robotHit,
      cartLeft: () => hud.cartLeft,
      rideStart: () => hud.rides[event.route.kind],
      queueing: () => hud.queueing,
    };
    const text = messages[event.type]?.();
    if (text) this.show(text);
  }

  finishMessage(place) {
    const { rules } = this.match;
    const isEarly = !rules.isCheckoutOpen;
    return isEarly ? TEXTS.hud.fastForward : TEXTS.hud.finished(place);
  }

  pickupMessage({ name, brand }) {
    // In a cart already, and the banner tells the rest.
    if (!this.racer.parkedCart) return null;
    return TEXTS.hud.pickedUp(name, brand);
  }

  show(text) {
    clearTimeout(this.messageTimer);
    this.message.replaceChildren(element('span', {}, text));
    this.messageTimer = setTimeout(() => this.message.replaceChildren(), MESSAGE_MILLISECONDS);
  }

  update(dt) {
    const { racer } = this;
    this.updateTip(this.tips.update(dt));
    this.minimap.draw();
    this.stamina.style.transform = `scaleX(${racer.stamina})`;
    this.updatePowerup();
    this.updateStandings();
    this.updateOffer();
  }

  updateTip(tipId) {
    if (tipId === this.shownTip) return;
    this.shownTip = tipId;
    const { tips, keys } = TEXTS;
    const key = keys[this.player][TIP_ACTIONS[tipId]];
    this.tip.replaceChildren(
      ...(key ? [element('kbd', {}, key)] : []),
      ...(tipId ? [element('span', {}, tips[tipId])] : []),
    );
  }

  updateOffer() {
    const { hud, products } = TEXTS;
    const { offer, round, rounds, isCheckoutOpen } = this.match.rules;
    const state = isCheckoutOpen ? 'checkout' : (offer?.productId ?? 'waiting');
    if (state === this.shownOffer) return;
    this.shownOffer = state;
    this.goal.classList.toggle('waiting', !offer);
    this.offerTitle.textContent = isCheckoutOpen ? hud.checkout : hud.round(round, rounds);
    this.offerName.textContent = offer ? products[offer.productId].name : '';
    this.offerValue.textContent = offer ? hud.points(offer.value) : '';
    const department = offer && PRODUCT_BY_ID[offer.productId].department;
    this.offerPlace.textContent = department ? TEXTS.departments[department] : '';
    if (department) {
      const color = cssColor(DEPARTMENT_BY_ID[department].color);
      this.offerPlace.style.setProperty('--department', color);
    }
    if (offer) this.offerImage.src = this.images.products[offer.productId];
    else if (!isCheckoutOpen) this.offerName.textContent = hud.nextOffer;
  }

  updatePowerup() {
    const { powerup } = this.racer;
    if (powerup === this.shownPowerup) return;
    this.shownPowerup = powerup;
    const image = powerup ? [element('img', { src: this.images.powerups[powerup], alt: '' })] : [];
    this.powerup.replaceChildren(...image);
    this.powerup.title = powerup ? TEXTS.powerups[powerup].name : TEXTS.hud.noPowerup;
  }

  updateStandings() {
    const { match, racer } = this;
    if (match.racers.length === 1) return;
    const score = ({ finishTime, score: points }) =>
      `${TEXTS.hud.points(points)}${finishTime === null ? '' : ' ✓'}`;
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
          element('span', {}, TEXTS.characters[other.characterId].name),
          element('b', {}, String(score(other))),
        ),
      ),
    );
  }
}
