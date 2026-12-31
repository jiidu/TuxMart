import { PRODUCT_BY_ID } from '../data/products.js';
import { formatMarkka, formatTime } from '../i18n/format.js';
import { texts } from '../i18n/index.js';
import { collectedCount } from '../sim/rules.js';
import { element } from './dom.js';

export function createPauseDialog({ onResume, onQuit }) {
  const { dialogs } = texts();
  return receiptDialog(
    dialogs.pause,
    [element('p', {}, dialogs.pauseText)],
    [
      [dialogs.resume, onResume],
      [dialogs.quit, onQuit],
    ],
  );
}

/** Results are printed as a till receipt. */
export function createResultsDialog({ match, isRecord, cup, actions }) {
  const { dialogs, stores } = texts();
  const standings = match.standings();
  const winner = standings[0];
  const content = [element('p', { className: 'store-name' }, stores[match.floor.store.id].name)];
  if (match.mode === 'trial') {
    content.push(...trialLines(match, isRecord));
  } else {
    content.push(
      resultLines(standings.map((racer) => racerLine(racer, resultOf(match, racer)))),
      element('p', { className: 'total' }, dialogs.winner(nameOf(winner))),
    );
  }
  if (match.mode !== 'offers') content.push(shoppingTotal(winner));
  if (cup) {
    const title = cup.isLast ? dialogs.cupResult : dialogs.cupRound(cup.round, cup.rounds);
    content.push(
      element('h3', {}, title),
      resultLines(
        cup.standings.map(({ racer, points }) => racerLine(racer, dialogs.points(points))),
      ),
    );
  }
  content.push(element('p', { className: 'thanks' }, dialogs.thanks));
  return receiptDialog(dialogs.receipt, content, actions);
}

function shoppingTotal(racer) {
  const total = racer.list.reduce((sum, { productId }) => sum + PRODUCT_BY_ID[productId].price, 0);
  return element('p', {}, texts().dialogs.total(formatMarkka(total)));
}

function trialLines(match, isRecord) {
  const { dialogs } = texts();
  const [racer] = match.racers;
  const medal = match.floor.store.medals.findIndex((limit) => racer.finishTime <= limit);
  const verdict = medal === -1 ? dialogs.noMedal : `${dialogs.medals[medal]}!`;
  const limits = match.floor.store.medals.map((limit, index) => ({
    label: dialogs.medals[index],
    result: dialogs.medalLimit(formatTime(limit)),
  }));
  return [
    element('p', { className: 'total' }, `${formatTime(racer.finishTime)} · ${verdict}`),
    ...(isRecord ? [element('p', {}, dialogs.newRecord)] : []),
    resultLines(limits),
  ];
}

function resultOf(match, racer) {
  const { dialogs } = texts();
  if (match.mode === 'offers') return dialogs.points(racer.score);
  if (racer.finishTime !== null) return formatTime(racer.finishTime);
  return dialogs.products(collectedCount(racer), racer.list.length);
}

function nameOf(racer) {
  return texts().characters[racer.characterId].name;
}

function racerLine(racer, result) {
  return { label: nameOf(racer), result, isOwn: racer.isHuman };
}

function resultLines(rows) {
  return element(
    'ol',
    { className: 'result-lines' },
    ...rows.map(({ label, result, isOwn }) =>
      element(
        'li',
        { className: isOwn ? 'own' : '' },
        element('span', {}, label),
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
