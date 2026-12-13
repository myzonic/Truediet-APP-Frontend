import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { getSession, signOut, signOutAllDevices as authSignOutAllDevices, updateName } from '../lib/auth-service';
import { clearPendingTracking, flushPendingTracking } from '../lib/track';
import { clearUserScopedStorage } from '../lib/userDataCleanup';
import { useOnboarding } from './OnboardingContext';
import { setUnauthorizedHandler } from '../lib/api-client';
import { ensurePushRegistered, unregisterDevice } from '../lib/notifications';
import { navigationRef } from '../navigation/ref';

interface User {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  emailVerified?: boolean;
}

interface Session {
  id: string;
  userId: string;
  token: string;
  expiresAt: Date;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  /** True only once a real session has been confirmed by the server. */
  isAuthenticated: boolean;
  signOutUser: () => Promise<void>;
  /** Revokes every server session, then clears local state (throws on failure). */
  signOutAllDevices: () => Promise<void>;
  refetchSession: () => Promise<{ user: User | null; session: Session | null }>;
  updateName: (name: string) => Promise<{ user: User | null }>;
}

/** How often returning to the app checks the session again. */
const FOREGROUND_REFRESH_MS = 5 * 60 * 1000;

/**
 * The last confirmed user, cached in SecureStore.
 *
 * Only used when the app opens with no network: the member keeps their
 * signed-in experience instead of being dropped back onto the welcome screen.
 * It holds no token - the session token stays in the store.
 */
const CACHED_USER_KEY = 'truediet.auth.user';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { resetOnboarding } = useOnboarding();
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  // Whether a session has ever been confirmed in this app run. Used to tell
  // "the server said you are signed out" apart from "the network is down".
  const everSignedIn = useRef(false);
  const lastCheck = useRef(0);

  const fetchSession = useCallback(async (): Promise<{ user: User | null; session: Session | null }> => {
    try {
      const result = await getSession();
      if (result.user) {
        everSignedIn.current = true;
        setUser(result.user);
        setSession(result.session);
        // Store the user cache for offline fallback
        SecureStore.setItemAsync(CACHED_USER_KEY, JSON.stringify(result.user)).catch(() => undefined);
        // Fire-and-forget: registers this device for push on every signed-in
        // launch so members receive dietitian replies without visiting
        // Settings. Never blocks or fails the session itself.
        void ensurePushRegistered();
      } else {
        // No valid session
        everSignedIn.current = false;
        setUser(null);
        setSession(null);
        await SecureStore.deleteItemAsync(CACHED_USER_KEY).catch(() => undefined);
      }
      return result;
    } catch {
      // Network failure (offline, DNS, timeout): the stored session may still
      // be perfectly valid. Clearing it here would sign a member out for
      // walking into a lift. Fall back to the cached identity, if any, and
      // let the next refresh decide.
      try {
        const cached = await SecureStore.getItemAsync(CACHED_USER_KEY);
        if (cached) {
          everSignedIn.current = true;
          setUser(JSON.parse(cached) as User);
        } else if (!everSignedIn.current) {
          setUser(null);
          setSession(null);
        }
      } catch {
        if (!everSignedIn.current) {
          setUser(null);
          setSession(null);
        }
      }
      return { user: null, session: null };
    } finally {
      lastCheck.current = Date.now();
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSession();
  }, [fetchSession]);

  // Re-check when the member returns to the app after a while, so a session
  // revoked elsewhere (password reset, account deletion) is noticed.
  useEffect(() => {
    const onChange = (state: AppStateStatus) => {
      if (state !== 'active') return;
      // A member returning to the app with a restored connection replays any
      // tracking actions that were parked while offline.
      void flushPendingTracking().catch(() => undefined);
      if (Date.now() - lastCheck.current < FOREGROUND_REFRESH_MS) return;
      fetchSession();
    };
    const sub = AppState.addEventListener('change', onChange);
    return () => sub.remove();
  }, [fetchSession]);

  // Any protected API returning 401 means the session is invalid/expired.
  // Clear local auth state and send the member back to the welcome flow so
  // they are not stranded on screens that can no longer load data.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      everSignedIn.current = false;
      setUser(null);
      setSession(null);
      SecureStore.deleteItemAsync(CACHED_USER_KEY).catch(() => undefined);
      try {
        if (navigationRef.isReady()) {
          navigationRef.reset({ index: 0, routes: [{ name: 'Onboarding' }] });
        }
      } catch {
        // navigation not ready yet - next launch will pick the right route
      }
      // The session that parked these entries is gone now; never replay them
      // against somebody else's account.
      void clearPendingTracking();
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  const signOutUser = async () => {
    // Detach this device first, while the session is still valid, so the next
    // member on a shared phone never receives the previous member's alerts.
    try {
      await unregisterDevice();
    } catch {
      // A failed unregister must never block sign-out.
    }
    try {
      await signOut();
    } catch {
      // Even if the server cannot be reached, the local session is cleared
      // below so the device does not stay signed in.
    } finally {
      everSignedIn.current = false;
      setUser(null);
      setSession(null);
      try {
        await clearPendingTracking();
      } catch {
        // clearing a local queue must never block sign-out
      }
      await SecureStore.deleteItemAsync(CACHED_USER_KEY).catch(() => undefined);
      // Every member-specific cache goes too; device ids stay.
      await clearUserScopedStorage().catch(() => undefined);
      resetOnboarding();
    }
  };

  /**
   * "Sign out of all devices": the server revokes every session first and only
   * then is local state cleared. A failure keeps this device signed in and is
   * reported to the caller, so the app never claims other sessions were
   * revoked when they were not.
   */
  const signOutAllDevices = async () => {
    try {
      // Detach this device while the session is still valid.
      await unregisterDevice();
    } catch {
      // Device bookkeeping must never block a security action.
    }
    await authSignOutAllDevices(); // throws when the server did not confirm
    everSignedIn.current = false;
    setUser(null);
    setSession(null);
    try {
      await clearPendingTracking();
    } catch {
      // clearing a local queue must never mask the sign-out
    }
    await Promise.all([
      SecureStore.deleteItemAsync(CACHED_USER_KEY).catch(() => undefined),
      clearUserScopedStorage().catch(() => undefined),
    ]);
    resetOnboarding();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        isLoading,
        isAuthenticated: Boolean(user),
        signOutUser,
        signOutAllDevices,
        refetchSession: fetchSession,
        updateName,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  isLoading: true,
  isAuthenticated: false,
  signOutUser: async () => {},
  signOutAllDevices: async () => {},
  refetchSession: async () => ({ user: null, session: null }),
  updateName: async () => ({ user: null }),
});

export const useAuth = () => useContext(AuthContext);