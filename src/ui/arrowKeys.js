const ROW_STEPS = { ArrowUp: -1, ArrowDown: 1 };
const OPTION_STEPS = { ArrowLeft: -1, ArrowRight: 1 };

/**
 * Lets the arrow keys walk through a menu or a dialog: up and down between the rows, left and right
 * between the options of a row. Works even when nothing has the focus yet.
 */
export function navigateWithArrows(container, event) {
  const rowStep = ROW_STEPS[event.code];
  const optionStep = OPTION_STEPS[event.code];
  if (!rowStep && !optionStep) return;
  event.preventDefault();
  const rows = findRows(container);
  const current = rows.findIndex((row) => row.includes(document.activeElement));
  if (current === -1) {
    focusRow(rows.find((row) => row[0].type === 'submit') ?? rows[0]);
  } else if (rowStep) {
    focusRow(neighbour(rows, current, rowStep));
  } else {
    const row = rows[current];
    const option = neighbour(row, row.indexOf(document.activeElement), optionStep);
    option.focus();
    // Radio buttons are chosen by moving to them, as browsers do on their own.
    if (option.type === 'radio') option.click();
  }
}

/** The options of a radio group form a row, and so do the buttons of a dialog. */
function findRows(container) {
  const rows = new Map();
  for (const control of container.querySelectorAll('input, button, summary')) {
    if (!control.checkVisibility()) continue;
    const key = control.name || control.closest('.dialog-actions') || control;
    rows.set(key, [...(rows.get(key) ?? []), control]);
  }
  return [...rows.values()];
}

function focusRow(row) {
  (row.find((control) => control.checked) ?? row[0]).focus();
}

function neighbour(list, index, step) {
  return list[(index + step + list.length) % list.length];
}
