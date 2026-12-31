import { CHARACTER_BY_ID, CHARACTERS } from '../data/characters.js';
import { GRAPHICS } from '../data/graphics.js';
import { DIFFICULTIES, MODES } from '../data/modes.js';
import { STORES } from '../data/stores.js';
import { formatTime } from '../i18n/format.js';
import { currentLanguage, LANGUAGES, texts } from '../i18n/index.js';
import { RACER_COLORS } from '../view/racerModel.js';
import { cssColor, element } from './dom.js';
import { load, save } from './storage.js';

const PLAYER_COUNTS = [{ id: '1' }, { id: '2' }];
const DEFAULT_CHOICES = {
  mode: 'list',
  store: 'corner',
  players: '1',
  difficulty: 'normal',
  graphics: 'retro',
  character0: 'tux',
  character1: 'pipsa',
};
/** The language chosen on an earlier visit, if any. */
export function savedLanguage() {
  return load('choices', {}).language;
}

/** `onLanguage` is called with a new language, after which the menu has to be created again. */
export function createMenu(images, { onStart, onLanguage }) {
  const { menu, modes, stores, difficulties, graphics, characters } = texts();
  const choices = { ...DEFAULT_CHOICES, ...load('choices', {}), language: currentLanguage() };
  const form = element('form', { className: 'menu' });

  const update = () => {
    Object.assign(choices, Object.fromEntries(new FormData(form)));
    const isTrial = choices.mode === 'trial';
    form.dataset.mode = choices.mode;
    form.dataset.players = isTrial ? '1' : choices.players;
    detail0.replaceChildren(characterDetails(choices.character0));
    detail1.replaceChildren(characterDetails(choices.character1));
  };

  const detail0 = element('div', { className: 'character-detail' });
  const detail1 = element('div', { className: 'character-detail' });
  const characterPicker = (player, detail) =>
    element(
      'div',
      {
        className: `character-picker player-${player}`,
        style: { '--player': cssColor(RACER_COLORS[player]) },
      },
      choiceGroup(
        menu.player(player + 1),
        `character${player}`,
        CHARACTERS,
        choices,
        (character) => [
          element('img', { src: images.characters[character.id], alt: '' }),
          element('span', {}, characters[character.id].name.split(' ')[0]),
        ],
      ),
      detail,
    );

  form.append(
    element(
      'header',
      { className: 'masthead' },
      element('h1', {}, 'TuxMart'),
      element('p', {}, menu.tagline),
      choiceGroup(menu.language, 'language', LANGUAGES, choices, ({ name }) => [
        element('strong', {}, name),
      ]),
    ),
    element(
      'div',
      { className: 'menu-columns' },
      element(
        'div',
        { className: 'menu-column' },
        choiceGroup(menu.mode, 'mode', MODES, choices, ({ id }) => describe(modes[id])),
        choiceGroup(menu.store, 'store', STORES, choices, ({ id }) =>
          describeStore(id, stores[id]),
        ),
      ),
      element(
        'div',
        { className: 'menu-column' },
        element(
          'div',
          { className: 'menu-row' },
          choiceGroup(menu.players, 'players', PLAYER_COUNTS, choices, ({ id }) => [
            element('strong', {}, menu.playerCounts[id]),
          ]),
          choiceGroup(menu.difficulty, 'difficulty', DIFFICULTIES, choices, ({ id }) => [
            element('strong', {}, difficulties[id]),
          ]),
        ),
        characterPicker(0, detail0),
        characterPicker(1, detail1),
        choiceGroup(menu.graphics, 'graphics', GRAPHICS, choices, ({ id }) => [
          element('strong', {}, graphics[id]),
        ]),
        element('button', { type: 'submit', className: 'primary' }, menu.start),
      ),
    ),
    controlsTable(),
  );
  form.addEventListener('change', ({ target }) => {
    update();
    if (target.name !== 'language') return;
    save('choices', choices);
    onLanguage(choices.language);
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    update();
    save('choices', choices);
    const playerCount = Number(form.dataset.players);
    onStart({
      mode: choices.mode,
      storeId: choices.store,
      difficulty: choices.difficulty,
      graphics: choices.graphics,
      characterIds: [choices.character0, choices.character1].slice(0, playerCount),
    });
  });
  update();
  return form;
}

function choiceGroup(title, name, options, choices, render) {
  const labels = options.map((option) =>
    element(
      'label',
      { className: 'choice' },
      element('input', {
        type: 'radio',
        name,
        value: option.id,
        checked: choices[name] === option.id,
      }),
      element('span', { className: 'choice-body' }, ...render(option)),
    ),
  );
  return element(
    'fieldset',
    { className: `choices choices-${name.replace(/\d/, '')}` },
    element('legend', {}, title),
    ...labels,
  );
}

function describe({ name, description }) {
  return [element('strong', {}, name), element('span', {}, description)];
}

function describeStore(storeId, store) {
  const best = load('bestTimes', {})[storeId];
  const record = best ? [element('em', {}, texts().menu.record(formatTime(best)))] : [];
  return [...describe(store), ...record];
}

function characterDetails(characterId) {
  const { stats: values } = CHARACTER_BY_ID[characterId];
  const { name, bio } = texts().characters[characterId];
  const stats = Object.entries(texts().menu.stats).map(([stat, label]) =>
    element(
      'li',
      {},
      element('span', {}, label),
      element('meter', { min: 0, max: 5, value: values[stat], title: label }),
    ),
  );
  return element(
    'div',
    {},
    element('strong', {}, name),
    element('p', {}, bio),
    element('ul', { className: 'stats' }, ...stats),
  );
}

function controlsTable() {
  const { menu } = texts();
  const headings = [menu.controlsTitle, menu.player(1), menu.player(2)];
  const cells = (tag, values) => values.map((value) => element(tag, {}, value));
  return element(
    'section',
    { className: 'controls' },
    element(
      'table',
      {},
      element('thead', {}, element('tr', {}, ...cells('th', headings))),
      element('tbody', {}, ...menu.controls.map((row) => element('tr', {}, ...cells('td', row)))),
    ),
    element('p', {}, menu.help),
  );
}
