import assert from 'node:assert/strict';
import test from 'node:test';
import { Announcer } from '../src/audio/announcer.js';
import { texts } from '../src/i18n/index.js';

test('the loudspeaker pauses between lines and says each one before repeating', () => {
  const announcer = new Announcer();
  assert.equal(announcer.update(1), null);
  const { announcements } = texts();
  const lines = announcements.map(() => announcer.update(60));
  assert.deepEqual([...lines].sort(), [...announcements].sort());
});
