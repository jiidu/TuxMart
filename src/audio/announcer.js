import { ANNOUNCEMENTS } from '../data/announcements.js';
import { shuffled } from '../sim/random.js';

const FIRST_DELAY_SECONDS = 9;
const INTERVAL_SECONDS = 24;

/** Decides when the store loudspeaker says something, without repeating itself. */
export class Announcer {
  constructor(random = Math.random) {
    this.random = random;
    this.queue = [];
    this.delay = FIRST_DELAY_SECONDS;
  }

  /** Returns the next line when it is time for one, otherwise null. */
  update(dt) {
    this.delay -= dt;
    if (this.delay > 0) return null;
    this.delay = INTERVAL_SECONDS;
    if (this.queue.length === 0) this.queue = shuffled(this.random, ANNOUNCEMENTS);
    return this.queue.pop();
  }
}
