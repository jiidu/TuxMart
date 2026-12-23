import assert from 'node:assert/strict';
import test from 'node:test';
import { Announcer } from '../src/audio/announcer.js';
import { ANNOUNCEMENTS } from '../src/data/announcements.js';

test('the loudspeaker pauses between lines and says each one before repeating', () => {
  const announcer = new Announcer();
  assert.equal(announcer.update(1), null);
  const lines = ANNOUNCEMENTS.map(() => announcer.update(60));
  assert.deepEqual([...lines].sort(), [...ANNOUNCEMENTS].sort());
});
