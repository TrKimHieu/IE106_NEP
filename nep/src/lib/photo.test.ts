/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { MAX_PHOTO_CHARS, POST_PHOTO_OPTIONS, photoTooBig } from './photo';

test('post photos are cropped and compressed before base64', () => {
  assert.equal(POST_PHOTO_OPTIONS.allowsEditing, true);
  assert.deepEqual(POST_PHOTO_OPTIONS.aspect, [16, 9]);
  assert.ok((POST_PHOTO_OPTIONS.quality ?? 1) <= 0.3);
});

test('oversized data URI rejected so the single save key stays small', () => {
  assert.equal(photoTooBig('data:image/jpeg;base64,' + 'a'.repeat(MAX_PHOTO_CHARS)), true);
  assert.equal(photoTooBig('data:image/jpeg;base64,' + 'a'.repeat(1000)), false);
  assert.ok(MAX_PHOTO_CHARS <= 400_000);
});
