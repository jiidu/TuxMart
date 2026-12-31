import { CHARACTERS } from '../data/characters.js';
import { GRAPHICS } from '../data/graphics.js';
import { DIFFICULTIES } from '../data/difficulties.js';
import { TEXTS } from '../data/texts.js';
import { RACER_COLORS } from '../view/racerModel.js';
import { cssColor, element } from './dom.js';
import { load, save } from './storage.js';

const PLAYER_COUNTS = [{ id: '1' }, { id: '2' }];
const DEFAULT_CHOICES = {
  players: '1',
  difficulty: 'easy',
  graphics: 'retro',
  character0: 'tux',
  character1: 'ricky',
};

/**
 * `onPreview` is called with the chosen characters and graphics at first and after every change.
 */
export function createMenu(images, { onStart, onPreview }) {
  const { menu, difficulties, graphics } = TEXTS;
  const choices = { ...DEFAULT_CHOICES, ...load('choices', {}) };
  repairCharacters(choices);
  const bios = [0, 1].map(() => element('p', { className: 'bio' }));
  const nameOnly = (names) => (option) => [element('span', {}, names[option.id])];

  const form = element(
    'form',
    { className: 'menu' },
    element(
      'div',
      { className: 'flyer' },
      element('div', { className: 'awning' }),
      element('h1', {}, 'TuxMart'),
      element('p', { className: 'tagline' }, menu.tagline),
      element(
        'div',
        { className: 'menu-row' },
        choiceGroup(menu.players, 'players', PLAYER_COUNTS, choices, nameOnly(menu.playerCounts)),
        choiceGroup(menu.difficulty, 'difficulty', DIFFICULTIES, choices, nameOnly(difficulties)),
      ),
      ...[0, 1].map((player) => characterPicker(player, choices, images, bios[player])),
      element('button', { type: 'submit', className: 'primary' }, menu.start),
      element(
        'footer',
        { className: 'menu-footer' },
        controls(),
        choiceGroup(menu.graphics, 'graphics', GRAPHICS, choices, nameOnly(graphics)),
      ),
    ),
  );

  const chosenCharacters = () =>
    [choices.character0, choices.character1].slice(0, Number(choices.players));
  const update = () => {
    Object.assign(choices, Object.fromEntries(new FormData(form)));
    form.dataset.players = choices.players;
    bios.forEach((bio, player) => {
      const { name, bio: story } = TEXTS.characters[choices[`character${player}`]];
      bio.replaceChildren(element('strong', {}, name), ` ${story}`);
    });
    onPreview({ characterIds: chosenCharacters(), graphics: choices.graphics });
  };
  form.addEventListener('change', () => {
    update();
    save('choices', choices);
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    update();
    onStart({
      difficulty: choices.difficulty,
      graphics: choices.graphics,
      characterIds: chosenCharacters(),
    });
  });
  update();
  return form;
}

/** Saved choices can name characters that are no longer in the game. */
function repairCharacters(choices) {
  for (const name of ['character0', 'character1']) {
    if (!(choices[name] in TEXTS.characters)) choices[name] = DEFAULT_CHOICES[name];
  }
}

function characterPicker(player, choices, images, bio) {
  const { menu, characters } = TEXTS;
  return element(
    'div',
    {
      className: `character-picker player-${player}`,
      style: { '--player': cssColor(RACER_COLORS[player]) },
    },
    choiceGroup(menu.player(player + 1), `character${player}`, CHARACTERS, choices, ({ id }) => [
      element('img', { src: images.characters[id], alt: '' }),
      element('span', {}, characters[id].name.split(' ')[0]),
    ]),
    bio,
  );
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

/** The game teaches its keys as it goes, so the full list stays folded. */
function controls() {
  const { menu, keys, actions } = TEXTS;
  const cells = (tag, values) => values.map((value) => element(tag, {}, value));
  const rows = Object.entries(actions).map(([action, name]) =>
    element('tr', {}, ...cells('td', [name, keys[0][action], keys[1][action]])),
  );
  const headings = [menu.controls, menu.player(1), menu.player(2)];
  return element(
    'details',
    { className: 'controls' },
    element('summary', {}, menu.controls),
    element(
      'div',
      { className: 'controls-sheet' },
      element(
        'table',
        {},
        element('thead', {}, element('tr', {}, ...cells('th', headings))),
        element('tbody', {}, ...rows),
      ),
      element('p', {}, menu.help),
    ),
  );
}
