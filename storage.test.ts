import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTasks, parseBookmarks } from './src/utils/storage.ts';
import { DEFAULT_DURATION, MAX_SECONDS } from './src/utils/timerUtils.ts';

const DEFAULT_TASK = { label: 'Enter Task', duration: DEFAULT_DURATION };

test('parseTasks falls back to a default task for malformed or empty input', () => {
  assert.deepEqual(parseTasks(null), [DEFAULT_TASK]);
  assert.deepEqual(parseTasks('not json'), [DEFAULT_TASK]);
  assert.deepEqual(parseTasks('{"a":1}'), [DEFAULT_TASK]);
  assert.deepEqual(parseTasks('[]'), [DEFAULT_TASK]);
});

test('parseTasks clamps out-of-range durations to the timer cap', () => {
  const parsed = parseTasks(JSON.stringify([{ label: 'Big', duration: 999999 }]));
  assert.equal(parsed[0].duration, MAX_SECONDS);

  const zero = parseTasks(JSON.stringify([{ label: 'Zero', duration: 0 }]));
  assert.equal(zero[0].duration, DEFAULT_DURATION);
});

test('parseTasks preserves completion state and valid data', () => {
  const parsed = parseTasks(JSON.stringify([{ label: 'Run', duration: 300, completed: true, startTimestamp: 123 }]));
  assert.equal(parsed[0].label, 'Run');
  assert.equal(parsed[0].duration, 300);
  assert.equal(parsed[0].completed, true);
  assert.equal(parsed[0].startTimestamp, 123);
});

test('parseBookmarks drops malformed and non-finite hours', () => {
  assert.deepEqual(parseBookmarks(null), []);
  assert.deepEqual(parseBookmarks('not json'), []);
  assert.deepEqual(parseBookmarks('[]'), []);
  assert.deepEqual(parseBookmarks(JSON.stringify([{ type: 'coffee', hour: 'abc' }])), []);
});

test('parseBookmarks rejects hours outside 0-24 and keeps valid ones', () => {
  const input = JSON.stringify([
    { type: 'coffee', hour: 99 },
    { type: 'gym', hour: -1 },
    { type: 'sleep', hour: 24 },
    { type: 'wake', hour: 12.5 },
    { type: 'coffee', hour: 8, label: 'Break' },
  ]);
  const parsed = parseBookmarks(input);
  assert.equal(parsed.length, 3);
  assert.equal(parsed[0].hour, 24);
  assert.equal(parsed[1].hour, 12.5);
  assert.equal(parsed[2].hour, 8);
  assert.equal(parsed[2].label, 'Break');
});
