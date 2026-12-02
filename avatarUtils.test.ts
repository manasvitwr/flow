import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidImageType,
  isValidImageSize,
  parseStoredAvatar,
  MAX_AVATAR_BYTES,
} from './src/utils/avatarUtils.ts';

test('isValidImageType accepts supported image types and rejects others', () => {
  assert.equal(isValidImageType('image/png'), true);
  assert.equal(isValidImageType('image/jpeg'), true);
  assert.equal(isValidImageType('image/webp'), true);
  assert.equal(isValidImageType('image/gif'), true);
  assert.equal(isValidImageType('text/plain'), false);
  assert.equal(isValidImageType(''), false);
});

test('isValidImageSize rejects non-positive, invalid, and oversized values', () => {
  assert.equal(isValidImageSize(0), false);
  assert.equal(isValidImageSize(-1), false);
  assert.equal(isValidImageSize(NaN), false);
  assert.equal(isValidImageSize(Infinity), false);
  assert.equal(isValidImageSize(MAX_AVATAR_BYTES + 1), false);
  assert.equal(isValidImageSize(MAX_AVATAR_BYTES), true);
});

test('parseStoredAvatar accepts only well-formed image data URLs', () => {
  const png = 'data:image/png;base64,AAAA';
  assert.equal(parseStoredAvatar(null), null);
  assert.equal(parseStoredAvatar('plain text'), null);
  assert.equal(parseStoredAvatar('data:text/plain;base64,AAAA'), null);
  // Truncated prefix (empty body), non-base64 body, and wrong MIME all fail.
  assert.equal(parseStoredAvatar('data:image/png;base64,'), null);
  assert.equal(parseStoredAvatar('data:image/png;base64,###'), null);
  assert.equal(parseStoredAvatar('data:image/svg+xml;base64,AAAA'), null);
  assert.equal(parseStoredAvatar('data:image/gif;base64,'), null);
  assert.equal(parseStoredAvatar(png), png);
});
