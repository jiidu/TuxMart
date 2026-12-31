import { CHARACTERS } from '../src/data/characters.js';
import { AiDriver } from '../src/sim/aiDriver.js';
import { STEP_SECONDS } from '../src/sim/constants.js';
import { Match } from '../src/sim/match.js';
import { NO_INPUT } from '../src/sim/racer.js';
import { TEST_STORE } from './testStore.js';

export function createMatch({ store = TEST_STORE, racers = 4, seed = 1, ...entrant } = {}) {
  const entrants = CHARACTERS.slice(0, racers).map(({ id }) => ({
    characterId: id,
    isHuman: false,
    pace: 1,
    ...entrant,
  }));
  return new Match({ store, entrants, seed });
}

export function startedMatch(options) {
  const match = createMatch(options);
  while (match.countdown > 0) advance(match, 1);
  match.takeEvents();
  return match;
}

export function advance(match, steps, inputs = []) {
  for (let step = 0; step < steps; step += 1) {
    match.step(
      match.racers.map((_, index) => ({ ...NO_INPUT, ...inputs[index] })),
      STEP_SECONDS,
    );
  }
}

/** Lets computer drivers play the match; returns all events. */
export function autoplay(match, maxSeconds) {
  const drivers = match.racers.map((racer) => new AiDriver(match, racer));
  const events = [];
  for (let step = 0; step < maxSeconds / STEP_SECONDS && !match.isOver; step += 1) {
    match.step(
      drivers.map((driver) => driver.think(STEP_SECONDS)),
      STEP_SECONDS,
    );
    events.push(...match.takeEvents());
  }
  return events;
}
