import { texts } from './index.js';

export function formatTime(seconds) {
  const { decimalPoint, minuteSeparator } = texts().numbers;
  const minutes = Math.floor(seconds / 60);
  const rest = (seconds - minutes * 60).toFixed(1).padStart(4, '0');
  return `${minutes}${minuteSeparator}${rest.replace('.', decimalPoint)}`;
}

/** Prices stay in Finnish markka in every language: the stores are Finnish and it is 1999. */
export function formatMarkka(price) {
  return `${price.toFixed(2).replace('.', texts().numbers.decimalPoint)} mk`;
}
