/**
 * Unit tests for the persisted-storage inventory (sign-out cleanup scope).
 *
 *   npm test        (node --test scripts/storage-inventory.test.mjs)
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyStorageKey,
  USER_SCOPED_ASYNC_KEYS,
  DEVICE_ASYNC_KEYS,
  STORAGE_INVENTORY,
} from '../src/lib/storageInventory.ts';

test('member-specific data is classified for cleanup', () => {
  for (const key of [
    'truediet.saved.v1',
    'truediet.messages.v1',
    'truediet.preferences.v1',
    'truediet.profile.v1',
    'truediet.pending_tracking.v1',
    'truediet.onboarding.v1',
    'truediet.activeAppointment',
  ]) {
    assert.equal(classifyStorageKey(key), 'user', key);
    assert.ok(USER_SCOPED_ASYNC_KEYS.includes(key), key);
  }
});

test('device-scoped values are preserved on sign-out', () => {
  for (const key of ['truediet.device-id.v1', 'truediet.push-token.v2']) {
    assert.equal(classifyStorageKey(key), 'device', key);
    assert.ok(!USER_SCOPED_ASYNC_KEYS.includes(key), key);
  }
  assert.deepEqual(DEVICE_ASYNC_KEYS.sort(), ['truediet.device-id.v1', 'truediet.push-token.v2']);
});

test('credentials are auth-scoped, never part of the AsyncStorage cleanup', () => {
  for (const key of ['truediet.auth.token', 'truediet.auth.session', 'truediet.auth.user']) {
    assert.equal(classifyStorageKey(key), 'auth', key);
    assert.ok(!USER_SCOPED_ASYNC_KEYS.includes(key), key);
  }
});

test('unknown keys are never removed blindly and the inventory has no duplicates', () => {
  assert.equal(classifyStorageKey('some.other.key'), null);
  const keys = STORAGE_INVENTORY.map((entry) => entry.key);
  assert.equal(new Set(keys).size, keys.length);
});
