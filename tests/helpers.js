import { AiDriver } from '../src/sim/aiDriver.js';
import { STEP_SECONDS } from '../src/sim/constants.js';
import { Match } from '../src/sim/match.js';
import { NO_INPUT } from '../src/sim/racer.js';

export function createMatch({ store, mode = 'list', racers = 4, seed = 1 }) {
  const characters = ['raija', 'tuure', 'unto', 'pipsa'];
  const entrants = characters
    .slice(0, racers)
    .map((characterId) => ({ characterId, isHuman: false, pace: 1 }));
  return new Match({ store, mode, entrants, seed });
}

export function skipCountdown(match) {
  while (match.countdown > 0) advance(match, 1);
  match.takeEvents();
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
