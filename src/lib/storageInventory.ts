/**
 * Inventory of everything TrueDiet persists on the device.
 *
 * Pure (no storage imports) so the classification is unit-testable. Sign-out
 * cleanup uses it to delete member-specific data while keeping device-scoped
 * values.
 */

export type StorageScope = 'auth' | 'user' | 'device';

export interface StorageEntry {
  key: string;
  storage: 'secure' | 'async';
  scope: StorageScope;
  description: string;
}

export const STORAGE_INVENTORY: StorageEntry[] = [
  // SecureStore: credentials and identity.
  { key: 'truediet.auth.token', storage: 'secure', scope: 'auth', description: 'Bearer JWT access token' },
  { key: 'truediet.auth.session', storage: 'secure', scope: 'auth', description: 'Opaque server session token' },
  { key: 'truediet.auth.cookie', storage: 'secure', scope: 'auth', description: 'Legacy cookie token' },
  { key: 'truediet.auth.user', storage: 'secure', scope: 'auth', description: 'Cached member identity' },
  // AsyncStorage: member-specific data.
  { key: 'truediet.saved.v1', storage: 'async', scope: 'user', description: 'Saved-content cache' },
  { key: 'truediet.messages.v1', storage: 'async', scope: 'user', description: 'Messages cache' },
  { key: 'truediet.preferences.v1', storage: 'async', scope: 'user', description: 'Preferences cache' },
  { key: 'truediet.profile.v1', storage: 'async', scope: 'user', description: 'Nutrition profile cache' },
  { key: 'truediet.pending_tracking.v1', storage: 'async', scope: 'user', description: 'Offline tracking queue' },
  { key: 'truediet.onboarding.v1', storage: 'async', scope: 'user', description: 'Onboarding answers (health data)' },
  { key: 'truediet.activeAppointment', storage: 'async', scope: 'user', description: 'Current appointment cache' },
  // AsyncStorage: device-scoped values that survive sign-out.
  { key: 'truediet.push-token.v2', storage: 'async', scope: 'device', description: 'This device push token' },
  { key: 'truediet.device-id.v1', storage: 'async', scope: 'device', description: 'Stable install identifier' },
];

export function classifyStorageKey(key: string): StorageScope | null {
  return STORAGE_INVENTORY.find((entry) => entry.key === key)?.scope ?? null;
}

/** AsyncStorage keys holding member-specific data (cleared on sign-out). */
export const USER_SCOPED_ASYNC_KEYS = STORAGE_INVENTORY.filter(
  (entry) => entry.storage === 'async' && entry.scope === 'user'
).map((entry) => entry.key);

/** AsyncStorage keys that belong to the device and survive sign-out. */
export const DEVICE_ASYNC_KEYS = STORAGE_INVENTORY.filter(
  (entry) => entry.storage === 'async' && entry.scope === 'device'
).map((entry) => entry.key);
