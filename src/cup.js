import { CUP_POINTS } from './data/modes.js';
import { STORES } from './data/stores.js';

/** Keeps score over one race in every store. */
export class Cup {
  constructor() {
    this.round = 0;
    this.points = new Map();
  }

  get storeId() {
    return STORES[this.round].id;
  }

  /** Records a finished match and returns a summary for the results dialog. */
  record(match) {
    match.standings().forEach((racer, place) => {
      this.points.set(racer.id, (this.points.get(racer.id) ?? 0) + CUP_POINTS[place]);
    });
    this.round += 1;
    const standings = match.racers
      .map((racer) => ({ racer, points: this.points.get(racer.id) }))
      .sort((a, b) => b.points - a.points);
    return {
      standings,
      round: this.round,
      rounds: STORES.length,
      isLast: this.round === STORES.length,
    };
  }
}
