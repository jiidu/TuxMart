import { TEXTS } from '../data/texts.js';
import { element } from './dom.js';

const ADVERT_MILLISECONDS = 4600;

/** Shows the player's character posing with a product, as if it were a magazine advert. */
export class Advert {
  constructor(studio, characterId) {
    this.studio = studio;
    this.characterId = characterId;
    this.element = element('div', { className: 'advert' });
  }

  show(productId) {
    const { brand, slogan } = TEXTS.products[productId];
    clearTimeout(this.timer);
    this.element.replaceChildren(
      element(
        'div',
        { className: 'advert-card' },
        this.studio.createAdvertPicture(this.characterId, productId),
        element('strong', {}, brand),
        element('p', {}, slogan),
      ),
    );
    this.timer = setTimeout(() => this.element.replaceChildren(), ADVERT_MILLISECONDS);
  }
}
