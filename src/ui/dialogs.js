import { formatMarkka, PRODUCT_BY_ID } from '../data/products.js';
import { collectedCount } from '../sim/rules.js';
import { element, formatTime } from './dom.js';

const MEDALS = ['Kultaa', 'Hopeaa', 'Pronssia'];

export function createPauseDialog({ onResume, onQuit }) {
  return receiptDialog(
    'Tauko',
    [element('p', {}, 'Kylmäketju katkeaa. Jatketaanko?')],
    [
      ['Jatka', onResume],
      ['Lopeta peli', onQuit],
    ],
  );
}

/** Results are printed as a till receipt. */
export function createResultsDialog({ match, isRecord, cup, actions }) {
  const { store } = match.floor;
  const standings = match.standings();
  const winner = standings[0];
  const content = [element('p', { className: 'store-name' }, store.name)];
  if (match.mode === 'trial') {
    content.push(...trialLines(match, isRecord));
  } else {
    content.push(
      resultLines(standings.map((racer) => [racer, resultOf(match, racer)])),
      element('p', { className: 'total' }, `Voittaja: ${winner.name}`),
    );
  }
  if (match.mode !== 'offers') content.push(shoppingTotal(winner));
  if (cup) {
    const title = cup.isLast
      ? 'Kärrycupin lopputulos'
      : `Cup, osakilpailu ${cup.round}/${cup.rounds}`;
    content.push(
      element('h3', {}, title),
      resultLines(cup.standings.map(({ racer, points }) => [racer, `${points} p`])),
    );
  }
  content.push(element('p', { className: 'thanks' }, 'Kiitos käynnistä!'));
  return receiptDialog('Kuitti', content, actions);
}

function shoppingTotal(racer) {
  const total = racer.list.reduce((sum, { productId }) => sum + PRODUCT_BY_ID[productId].price, 0);
  return element('p', {}, `Ostokset yhteensä ${formatMarkka(total)}`);
}

function trialLines(match, isRecord) {
  const [racer] = match.racers;
  const medal = match.floor.store.medals.findIndex((limit) => racer.finishTime <= limit);
  const verdict = medal === -1 ? 'Ei mitalia vielä' : `${MEDALS[medal]}!`;
  const limits = match.floor.store.medals.map((limit, index) => [
    { name: MEDALS[index] },
    `alle ${formatTime(limit)}`,
  ]);
  return [
    element('p', { className: 'total' }, `${formatTime(racer.finishTime)} · ${verdict}`),
    ...(isRecord ? [element('p', {}, 'Uusi ennätys!')] : []),
    resultLines(limits),
  ];
}

function resultOf(match, racer) {
  if (match.mode === 'offers') return `${racer.score} p`;
  if (racer.finishTime !== null) return formatTime(racer.finishTime);
  return `${collectedCount(racer)}/${racer.list.length} tuotetta`;
}

function resultLines(rows) {
  return element(
    'ol',
    { className: 'result-lines' },
    ...rows.map(([racer, result]) =>
      element(
        'li',
        { className: racer.isHuman ? 'own' : '' },
        element('span', {}, racer.name),
        element('i'),
        element('b', {}, result),
      ),
    ),
  );
}

function receiptDialog(title, content, actions) {
  const buttons = actions.map(([label, onClick], index) => {
    const button = element('button', { type: 'button', className: index === 0 ? 'primary' : '' });
    button.textContent = label;
    button.addEventListener('click', onClick);
    return button;
  });
  // The first button gets the focus once the dialog is on the page.
  queueMicrotask(() => buttons[0].focus());
  return element(
    'div',
    { className: 'dialog-backdrop' },
    element(
      'div',
      { className: 'receipt dialog', role: 'dialog', ariaModal: 'true', ariaLabel: title },
      element('h2', {}, title),
      ...content,
      element('div', { className: 'dialog-actions' }, ...buttons),
    ),
  );
}
