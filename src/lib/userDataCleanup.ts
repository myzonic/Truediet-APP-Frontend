import AsyncStorage from '@react-native-async-storage/async-storage';
import { USER_SCOPED_ASYNC_KEYS } from './storageInventory';

/**
 * Removes every member-specific AsyncStorage entry (profile, saved content,
 * messages, preferences, tracking queue, onboarding answers, appointment).
 *
 * Device identifiers and the push token are preserved, and there are no
 * public content caches in AsyncStorage to keep - content is always fetched.
 */
export async function clearUserScopedStorage(): Promise<void> {
  if (!USER_SCOPED_ASYNC_KEYS.length) return;
  await AsyncStorage.multiRemove([...USER_SCOPED_ASYNC_KEYS]);
}
