import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiFetch } from './api-client';
import { OnboardingData } from '../context/OnboardingContext';

export interface ProfileRecord {
  id?: string;
  userId?: string;
  displayName?: string | null;
  age?: string | null;
  sex?: string | null;
  height?: string | null;
  weight?: string | null;
  goal?: string | null;
  allergies?: string[] | null;
  dietaryPreferences?: string[] | null;
  isAssessmentComplete?: boolean;
}

// A local copy keeps the assessment answers on the device so a failed write
// to the server does not lose them.
const PROFILE_KEY_PREFIX = 'truediet.profile.v1';

function profileKey(userId?: string | null): string | null {
  return userId ? `${PROFILE_KEY_PREFIX}.${userId}` : null;
}

async function writeLocal(profile: ProfileRecord, userId?: string | null): Promise<void> {
  const key = profileKey(userId || profile.userId);
  if (!key) return;
  try {
    await AsyncStorage.setItem(key, JSON.stringify(profile));
  } catch {
    // storage unavailable - the server copy is still written
  }
}

export async function readLocalProfile(userId?: string | null): Promise<ProfileRecord | null> {
  const key = profileKey(userId);
  if (!key) return null;
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as ProfileRecord) : null;
  } catch {
    return null;
  }
}

export async function saveProfile(data: OnboardingData): Promise<ProfileRecord | null> {
  const res = await apiFetch<{ user?: { id?: string }; profile: ProfileRecord }>('/api/profile', {
    method: 'POST',
    body: {
      goal: data.goal || undefined,
      age: data.age || undefined,
      sex: data.sex || undefined,
      height: data.height || undefined,
      weight: data.weight || undefined,
      allergies: data.allergies,
      dietaryPreferences: data.dietaryPreferences,
      isAssessmentComplete: Boolean(data.goal),
    },
  });

  const profile = res?.profile ?? null;
  if (profile) {
    await writeLocal(profile, res?.user?.id);
  }
  return profile;
}

export async function loadProfile(): Promise<{ user: any; profile: ProfileRecord | null }> {
  const res = await apiFetch<{ user: any; profile: ProfileRecord | null }>('/api/profile', {
    method: 'GET',
  });
  if (res?.profile) {
    await writeLocal(res.profile, res?.user?.id);
  }
  return res;
}
