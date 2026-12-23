const KEY = 'kassalle';

function readAll() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch (error) {
    console.warn('Saved data could not be read, starting fresh.', error);
    return {};
  }
}

export function load(name, fallback) {
  return readAll()[name] ?? fallback;
}

export function save(name, value) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [name]: value }));
  } catch (error) {
    // The game stays playable without storage, for example in a private window.
    console.warn('Data could not be saved.', error);
  }
}

/** Stores the time if it beats the old record. Returns whether it did. */
export function saveBestTime(storeId, seconds) {
  const times = load('bestTimes', {});
  if (times[storeId] <= seconds) return false;
  save('bestTimes', { ...times, [storeId]: seconds });
  return true;
}
