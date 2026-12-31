import assert from 'node:assert/strict';
import test from 'node:test';
import { pitchOf, TUNE } from '../src/audio/tune.js';

test('pitches are read as MIDI notes', () => {
  assert.deepEqual(['A4', 'C4', 'C#5'].map(pitchOf), [69, 60, 73]);
});

test('every bar of the tune is full and stays in a comfortable range', () => {
  TUNE.forEach(({ length, notes }, index) => {
    assert.equal(length, 16, `bar ${index}`);
    notes.forEach(({ pitch }) => assert.ok(pitch >= pitchOf('D4') && pitch <= pitchOf('D5')));
  });
});

test('the melody rests for whole sections', () => {
  const silentBars = TUNE.filter(({ notes }) => notes.length === 0);
  assert.ok(silentBars.length >= TUNE.length / 2);
});
