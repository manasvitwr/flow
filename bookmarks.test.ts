import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_BOOKMARK_OPTIONS,
  MAX_BOOKMARK_NAME_LENGTH,
  parseBookmarkOptions,
  validateBookmarkName,
} from './src/utils/bookmarks.ts';
import type { BookmarkOption } from './src/types.ts';

const opt = (partial: Partial<BookmarkOption> & { id: string }): BookmarkOption => ({
  label: 'Label',
  icon: 'star',
  isDefault: false,
  active: true,
  ...partial,
});

test('validateBookmarkName rejects empty and whitespace-only names', () => {
  assert.equal(validateBookmarkName('', []), 'Name is required.');
  assert.equal(validateBookmarkName('   ', []), 'Name is required.');
});

test('validateBookmarkName rejects over-length names', () => {
  assert.ok(validateBookmarkName('a'.repeat(MAX_BOOKMARK_NAME_LENGTH + 1), []));
});

test('validateBookmarkName rejects case-insensitive duplicates', () => {
  const existing = [opt({ id: '1', label: 'Break' })];
  assert.ok(validateBookmarkName('break', existing));
  assert.ok(validateBookmarkName('BREAK', existing));
});

test('validateBookmarkName allows renaming a bookmark to keep its own name', () => {
  const existing = [opt({ id: '1', label: 'Break' })];
  assert.equal(validateBookmarkName('Break', existing, '1'), null);
  assert.ok(validateBookmarkName('Break', existing, '2'));
});

test('validateBookmarkName accepts a valid, trimmed name', () => {
  assert.equal(validateBookmarkName('  Reading  ', [opt({ id: '1', label: 'Break' })]), null);
});

test('parseBookmarkOptions falls back to the four defaults for missing or malformed input', () => {
  assert.deepEqual(parseBookmarkOptions(null), DEFAULT_BOOKMARK_OPTIONS);
  assert.deepEqual(parseBookmarkOptions('not json'), DEFAULT_BOOKMARK_OPTIONS);
  assert.deepEqual(parseBookmarkOptions('[]'), DEFAULT_BOOKMARK_OPTIONS);
});

test('parseBookmarkOptions restores missing default definitions', () => {
  const stored = JSON.stringify([{ id: 'custom', label: 'Reading', icon: 'book', isDefault: false, active: true }]);
  const parsed = parseBookmarkOptions(stored);
  assert.ok(parsed.some((o) => o.id === 'custom'));
  for (const d of DEFAULT_BOOKMARK_OPTIONS) {
    assert.ok(parsed.some((o) => o.id === d.id));
  }
});

test('parseBookmarkOptions guarantees at least one active option', () => {
  const stored = JSON.stringify([
    { id: 'coffee', label: 'Break', icon: 'coffee', isDefault: true, active: false },
    { id: 'gym', label: 'Gym', icon: 'gym', isDefault: true, active: false },
  ]);
  const parsed = parseBookmarkOptions(stored);
  assert.ok(parsed.some((o) => o.active));
});

test('parseBookmarkOptions dedupes ids and clamps invalid icon keys', () => {
  const stored = JSON.stringify([
    { id: 'x', label: 'One', icon: 'nope', active: true },
    { id: 'x', label: 'Two', icon: 'star', active: true },
  ]);
  const parsed = parseBookmarkOptions(stored);
  assert.equal(parsed.filter((o) => o.id === 'x').length, 1);
  assert.equal(parsed.find((o) => o.id === 'x')?.icon, 'coffee');
});

test('parseBookmarkOptions preserves an edited default name and icon', () => {
  const stored = JSON.stringify([
    { id: 'coffee', label: 'Coffee Time', icon: 'heart', isDefault: true, active: true },
  ]);
  const parsed = parseBookmarkOptions(stored);
  const coffee = parsed.find((o) => o.id === 'coffee');
  assert.equal(coffee?.label, 'Coffee Time');
  assert.equal(coffee?.icon, 'heart');
});
