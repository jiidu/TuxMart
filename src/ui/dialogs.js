import { TEXTS } from '../data/texts.js';
import { element } from './dom.js';

const { dialogs } = TEXTS;

export function createPauseDialog({ onResume, onQuit }) {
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
export function createResultsDialog({ match, onReplay, onMenu }) {
  const standings = match.standings();
  const [winner] = standings;
  const verdict = match.rules.isDisqualified(winner)
    ? dialogs.noWinner
    : dialogs.winner(nameOf(winner));
  return receiptDialog(
    dialogs.receipt,
    [
      element(
        'ol',
        { className: 'result-lines' },
        ...standings.map((racer) => resultLine(match, racer)),
      ),
      element('p', { className: 'total' }, verdict),
      element('p', { className: 'thanks' }, dialogs.thanks),
    ],
    [
      [dialogs.again, onReplay],
      [dialogs.toMenu, onMenu],
    ],
  );
}

function nameOf(racer) {
  return TEXTS.characters[racer.characterId].name;
}

function resultLine(match, racer) {
  const result = match.rules.isDisqualified(racer)
    ? dialogs.disqualified
    : TEXTS.hud.points(racer.score);
  return element(
    'li',
    { className: racer.isHuman ? 'own' : '' },
    element('span', {}, nameOf(racer)),
    element('i'),
    element('b', {}, result),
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
