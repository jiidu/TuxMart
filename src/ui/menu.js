import { CHARACTERS } from '../data/characters.js';
import { GRAPHICS } from '../data/graphics.js';
import { DIFFICULTIES, MODES } from '../data/modes.js';
import { STORES } from '../data/stores.js';
import { RACER_COLORS } from '../view/racerModel.js';
import { cssColor, element, formatTime } from './dom.js';
import { load, save } from './storage.js';

const DEFAULT_CHOICES = {
  mode: 'list',
  store: 'corner',
  players: '1',
  difficulty: 'normal',
  graphics: 'retro',
  character0: 'raija',
  character1: 'pipsa',
};
const STAT_NAMES = {
  speed: 'Vauhti',
  acceleration: 'Kiihtyvyys',
  handling: 'Ohjaus',
  weight: 'Paino',
};
const CONTROLS = [
  ['Liiku', 'W A S D', '← ↑ ↓ →'],
  ['Spurtti ja tönäisy', 'Välilyönti', 'Enter / oikea Shift'],
  ['Heitä tuote / käytä esine', 'Q', '. (piste)'],
  ['Jätä tai ota kärry', 'E', ', (pilkku)'],
];

export function createMenu(images, onStart) {
  const choices = { ...DEFAULT_CHOICES, ...load('choices', {}) };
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
        `Pelaaja ${player + 1}`,
        `character${player}`,
        CHARACTERS,
        choices,
        (character) => [
          element('img', { src: images.characters[character.id], alt: '' }),
          element('span', {}, character.name.split(' ')[0]),
        ],
      ),
      detail,
    );

  form.append(
    element(
      'header',
      { className: 'masthead' },
      element('h1', {}, 'Kassalle!'),
      element('p', {}, 'Lista käteen, kärry liikkeelle ja muut pois tieltä.'),
    ),
    element(
      'div',
      { className: 'menu-columns' },
      element(
        'div',
        { className: 'menu-column' },
        choiceGroup('Pelimuoto', 'mode', MODES, choices, describe),
        choiceGroup('Kauppa', 'store', STORES, choices, describeStore),
      ),
      element(
        'div',
        { className: 'menu-column' },
        element(
          'div',
          { className: 'menu-row' },
          choiceGroup(
            'Pelaajia',
            'players',
            [
              { id: '1', name: 'Yksi' },
              { id: '2', name: 'Kaksi' },
            ],
            choices,
            (option) => [element('strong', {}, option.name)],
          ),
          choiceGroup('Vastustajat', 'difficulty', DIFFICULTIES, choices, (option) => [
            element('strong', {}, option.name),
          ]),
        ),
        characterPicker(0, detail0),
        characterPicker(1, detail1),
        choiceGroup('Grafiikka', 'graphics', GRAPHICS, choices, (option) => [
          element('strong', {}, option.name),
        ]),
        element('button', { type: 'submit', className: 'primary' }, 'Kauppaan!'),
      ),
    ),
    controlsTable(),
  );
  form.addEventListener('change', update);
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

function describeStore(store) {
  const best = load('bestTimes', {})[store.id];
  const record = best ? [element('em', {}, `Ennätys ${formatTime(best)}`)] : [];
  return [...describe(store), ...record];
}

function characterDetails(characterId) {
  const character = CHARACTERS.find(({ id }) => id === characterId);
  const stats = Object.entries(STAT_NAMES).map(([stat, name]) =>
    element(
      'li',
      {},
      element('span', {}, name),
      element('meter', { min: 0, max: 5, value: character.stats[stat], title: name }),
    ),
  );
  return element(
    'div',
    {},
    element('strong', {}, character.name),
    element('p', {}, character.bio),
    element('ul', { className: 'stats' }, ...stats),
  );
}

function controlsTable() {
  const cells = (tag, values) => values.map((value) => element(tag, {}, value));
  return element(
    'section',
    { className: 'controls' },
    element(
      'table',
      {},
      element('thead', {}, element('tr', {}, ...cells('th', ['Ohjaus', 'Pelaaja 1', 'Pelaaja 2']))),
      element('tbody', {}, ...CONTROLS.map((row) => element('tr', {}, ...cells('td', row)))),
    ),
    element(
      'p',
      {},
      'Jätä kärry, hae listan tuote jalan ja heitä se kärryyn. Heitto voi mennä ohi, ja kärry voi ' +
        'karata rampilla tai liukuhihnalla, joten muista mihin sen jätit. Myös kärryn viereen ' +
        'kävely riittää. Spurtilla tönäisty kilpailija pudottaa ostoksen. Yksin pelatessa ' +
        'molemmat näppäinrivit ja peliohjaimet toimivat. Esc pysäyttää pelin, M mykistää äänet.',
    ),
  );
}
