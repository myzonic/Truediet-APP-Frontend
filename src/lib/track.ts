import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { apiFetch } from './api-client';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface MealLog {
  id: string;
  userId: string;
  mealType: MealType;
  description: string;
  notes: string | null;
  source: 'manual' | 'voice';
  loggedAt: string;
  createdAt: string;
}

export interface HungerCheckin {
  id: string;
  userId: string;
  mealLogId: string | null;
  hungerBefore: number | null;
  fullnessAfter: number | null;
  note: string | null;
  createdAt: string;
}

export interface WeightEntry {
  id: string;
  userId: string;
  weight: string;
  recordedAt: string;
  createdAt: string;
}

/** Lightweight progress summary – used by the bottom-nav Track screen */
export interface Progress {
  today: { date: string; meals: number; checkins: number };
  week: { meals: number; checkins: number; days: { date: string; count: number }[] };
}

/** Full daily progress with nutrition, water and weight */
export interface DailyProgress {
  date: string;
  meals: MealLog[];
  checkins: HungerCheckin[];
  nutrition: { calories: number; protein: number; carbohydrates: number; fat: number } | null;
  water: { dailyGoalMl: number; totalMl: number; remainingMl: number } | null;
  weight: WeightEntry | null;
}

/** Quick-add water amounts in ml */
export enum QuickWaterAmount {
  Small = 250,
  Medium = 500,
  Large = 750,
  ExtraLarge = 1000,
}

/** Helper: check if an error is an offline / network error */
function isOfflineError(error: unknown): boolean {
  const message = String((error as Error)?.message || '');
  return (
    error instanceof TypeError ||
    /failed to fetch|network request failed|load failed|network error/i.test(message)
  );
}

/** Helper: read array from AsyncStorage */
async function getCurrentUserId(): Promise<string | null> {
  try {
    const raw = await SecureStore.getItemAsync('truediet.auth.user');
    const user = raw ? JSON.parse(raw) : null;
    return typeof user?.id === 'string' && user.id ? user.id : null;
  } catch {
    return null;
  }
}

async function scopedStorageKey(key: string): Promise<string> {
  const userId = await getCurrentUserId();
  return userId ? `${key}.user.${userId}` : `${key}.unassigned`;
}

/** Legacy device-wide values are intentionally not adopted by a new account. */
async function quarantineLegacyQueue(): Promise<void> {
  const legacyKey = 'truediet.pending_tracking.v1';
  const quarantineKey = 'truediet.pending_tracking.legacy_unassigned.v1';
  try {
    const legacy = await AsyncStorage.getItem(legacyKey);
    if (legacy !== null) {
      const existing = await AsyncStorage.getItem(quarantineKey);
      if (existing === null) {
        await AsyncStorage.setItem(quarantineKey, legacy);
      } else {
        // Keep every pre-upgrade queue, even if a previous quarantine exists.
        await AsyncStorage.setItem(`${quarantineKey}.${Date.now()}`, legacy);
      }
      await AsyncStorage.removeItem(legacyKey);
    }
  } catch {
    // Preserve the original key if quarantine cannot be completed.
  }
}

async function readLocal<T>(key: string): Promise<T[]> {
  const scopedKey = await scopedStorageKey(key);
  return AsyncStorage.getItem(scopedKey).then(function (raw) {
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  });
}

/** Helper: read single value from AsyncStorage (returns first element or undefined) */
async function readLocalSingle<T>(key: string): Promise<T | undefined> {
  const scopedKey = await scopedStorageKey(key);
  return AsyncStorage.getItem(scopedKey).then(function (raw) {
    if (!raw) return undefined;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed[0] : parsed;
  });
}

/** Helper: write array to AsyncStorage */
async function writeLocal<T>(key: string, items: T[]): Promise<void> {
  const scopedKey = await scopedStorageKey(key);
  await AsyncStorage.setItem(scopedKey, JSON.stringify(items));
}

/** Helper: create a date key YYYY-MM-DD from a Date */
function dayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Helper: generate a local ID */
function localId(): string {
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Helper: go back N days from today */
function weekStartFromNow(date: Date, N: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() - N);
  return d;
}

// =====================================================================
// Offline -> online auto-sync.
//
// Logging a meal or a water amount while offline writes to AsyncStorage and
// parks the action in a small queue. The queue is replayed against the API as
// soon as a tracking screen asks for fresh data (or after a successful write),
// so nothing entered offline is ever lost. Reads fall back to local storage
// only while the network is down; once online, the server is the source of
// truth again.
// =====================================================================

const PENDING_TRACKING_KEY = 'truediet.pending_tracking.v1';

type PendingMealOp = {
  id: string;
  kind: 'meal';
  createdAt: string;
  mealType: MealType;
  description: string;
  notes?: string | null;
  source?: 'manual' | 'voice';
  loggedAt: string;
};

type PendingWaterOp = {
  id: string;
  kind: 'water';
  createdAt: string;
  amountMl: number;
  loggedAt: string;
};

type PendingTrackingPayload = PendingMealOp | PendingWaterOp;
type PendingTrackingOp = PendingTrackingPayload & { userId: string };

async function pendingKey(): Promise<string | null> {
  const userId = await getCurrentUserId();
  return userId ? `${PENDING_TRACKING_KEY}.user.${userId}` : null;
}

/** Serialize queue reads/writes so concurrent writes cannot clobber each other. */
let pendingLock: Promise<unknown> = Promise.resolve();

function withPendingLock<T>(task: () => Promise<T>): Promise<T> {
  const run = pendingLock.then(task, task);
  pendingLock = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

async function readPendingTracking(): Promise<PendingTrackingOp[]> {
  await quarantineLegacyQueue();
  const userId = await getCurrentUserId();
  const key = await pendingKey();
  if (!userId || !key) return [];
  const raw = await AsyncStorage.getItem(key);
  if (!raw) return [];
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(
    (op): op is PendingTrackingOp =>
      Boolean(op) && op.userId === userId && (op.kind === 'meal' || op.kind === 'water')
  );
}

async function writePendingTracking(items: PendingTrackingOp[]): Promise<void> {
  const key = await pendingKey();
  if (!key) return;
  await AsyncStorage.setItem(key, JSON.stringify(items));
}

async function removePending(id: string): Promise<void> {
  await withPendingLock(async () => {
    const items = await readPendingTracking();
    const next = items.filter((op) => op.id !== id);
    if (next.length !== items.length) await writePendingTracking(next);
  });
}

async function updatePendingMeal(
  id: string,
  patch: { mealType?: MealType; description?: string; notes?: string }
): Promise<void> {
  await withPendingLock(async () => {
    const items = await readPendingTracking();
    let changed = false;
    const next = items.map((op) => {
      if (op.id !== id || op.kind !== 'meal') return op;
      changed = true;
      return {
        ...op,
        mealType: patch.mealType ?? op.mealType,
        description: patch.description ?? op.description,
        notes: patch.notes !== undefined ? patch.notes || null : op.notes,
      };
    });
    if (changed) await writePendingTracking(next);
  });
}

async function removeLocalMeal(id: string): Promise<void> {
  const items = await readLocal<MealLog>('truediet.meals.v1');
  const next = items.filter((m) => m.id !== id);
  if (next.length !== items.length) await writeLocal('truediet.meals.v1', next);
}

async function adjustLocalWater(deltaMl: number): Promise<void> {
  const current = await readLocalSingle<number>('truediet.water.v1');
  const total = Math.max(0, (typeof current === 'number' ? current : 0) + deltaMl);
  await writeLocal('truediet.water.v1', [total]);
}

/** Queue one offline action. Reads and writes are serialized. */
export async function enqueuePendingTracking(op: PendingTrackingPayload): Promise<void> {
  const userId = await getCurrentUserId();
  if (!userId) return; // Never create an ownerless operation.
  await withPendingLock(async () => {
    const items = await readPendingTracking();
    items.push({ ...op, userId });
    await writePendingTracking(items);
  });
}

/**
 * Replay queued offline actions against the API. Resolves without clearing
 * anything while the network is down, or when an entry is no longer applicable.
 */
let flushPromise: Promise<void> | null = null;

export function flushPendingTracking(): Promise<void> {
  if (flushPromise) return flushPromise;
  flushPromise = (async () => {
    let ops: PendingTrackingOp[];
    try {
      ops = await readPendingTracking();
    } catch {
      return;
    }
    for (const op of ops) {
      // Stop immediately if the active account changed during a background flush.
      // This prevents a queued item from being replayed under another member.
      const activeUserId = await getCurrentUserId();
      if (!activeUserId || activeUserId !== op.userId) return;
      try {
        if (op.kind === 'meal') {
          await apiFetch<{ meal: MealLog }>('/api/meals', {
            method: 'POST',
            body: {
              mealType: op.mealType,
              description: op.description,
              notes: op.notes ?? undefined,
              source: op.source ?? 'manual',
              loggedAt: op.loggedAt,
            },
          });
          await removeLocalMeal(op.id);
        } else {
          await apiFetch<{ entry: { amountMl: number } }>('/api/water', {
            method: 'POST',
            body: { amountMl: op.amountMl, loggedAt: op.loggedAt },
          });
          await adjustLocalWater(-op.amountMl);
        }
        await removePending(op.id);
      } catch (error) {
        if (isOfflineError(error)) return;
        const status = (error as Error & { status?: number })?.status;
        // A signed-out or temporarily unreachable backend keeps the queue. A
        // client-side validation failure makes the entry worthless, so drop it.
        if (!status || status === 401 || status === 403 || status >= 500) return;
        if (op.kind === 'meal') await removeLocalMeal(op.id);
        else await adjustLocalWater(-op.amountMl);
        await removePending(op.id);
      }
    }
  })().finally(() => {
    flushPromise = null;
  });
  return flushPromise;
}

/**
 * Kept as a compatibility no-op: signing out must not destroy offline work.
 * Queues are isolated by user id and only replay after that same user signs in.
 */
export async function clearPendingTracking(): Promise<void> {
  await quarantineLegacyQueue();
}

/**
 * Read meals for a specific date (defaults to today).
 * Calls GET /api/meals?date=YYYY-MM-DD first, replays offline writes, then
 * falls back to AsyncStorage.
 */
export async function loadMeals(date?: string): Promise<MealLog[]> {
  // Replay what was logged offline before asking the server, so the answer
  // includes the entries that were waiting.
  await flushPendingTracking().catch(() => undefined);
  try {
    const query = date ? `?date=${encodeURIComponent(date)}` : '';
    const res = await apiFetch<{ meals: MealLog[] }>(`/api/meals${query}`, { method: 'GET' });
    return res?.meals ?? [];
  } catch (error) {
    if (!isOfflineError(error)) throw error;
    const items = await readLocal<MealLog>('truediet.meals.v1');
    const target = date || dayKey(new Date());
    return items.filter(function (m): m is MealLog { return dayKey(new Date(m.loggedAt)) === target; });
  }
}

/**
 * Add a new meal log entry.
 * Calls POST /api/meals, falls back to local AsyncStorage.
 */
export async function addMeal(input: {
  mealType: MealType;
  description: string;
  notes?: string;
  source?: 'manual' | 'voice';
}): Promise<MealLog | null> {
  try {
    const res = await apiFetch<{ meal: MealLog }>('/api/meals', {
      method: 'POST',
      body: input,
    });
    // A successful write may be followed by queued offline entries; keep the
    // server as the source of truth and let them catch up.
    void flushPendingTracking();
    return res?.meal ?? null;
  } catch (error) {
    if (!isOfflineError(error)) throw error;
    const now = new Date().toISOString();
    const meal: MealLog = {
      id: localId(),
      userId: (await getCurrentUserId()) || 'unassigned',
      mealType: input.mealType,
      description: input.description,
      notes: input.notes ?? null,
      source: input.source ?? 'manual',
      loggedAt: now,
      createdAt: now,
    };
    const items = await readLocal<MealLog>('truediet.meals.v1');
    items.unshift(meal);
    await writeLocal('truediet.meals.v1', items);
    // Park the action so it replays once the network is back.
    await enqueuePendingTracking({
      id: meal.id,
      kind: 'meal',
      createdAt: now,
      mealType: input.mealType,
      description: input.description,
      notes: input.notes ?? null,
      source: input.source ?? 'manual',
      loggedAt: now,
    }).catch(() => undefined);
    return meal;
  }
}

/**
 * Remove a meal entry by ID.
 * Calls DELETE /api/meals/:id, falls back to AsyncStorage and drops any queued
 * offline copy that has not synced yet.
 */
export async function removeMeal(id: string): Promise<void> {
  if (id.startsWith('local-')) {
    // An offline entry lives only in local storage (and the queue); deleting
    // it locally is enough and must also clear the parked sync action.
    const items = await readLocal<MealLog>('truediet.meals.v1');
    await writeLocal('truediet.meals.v1', items.filter((m) => m.id !== id));
    await removePending(id).catch(() => undefined);
    return;
  }
  try {
    await apiFetch(`/api/meals/${encodeURIComponent(id)}`, { method: 'DELETE' });
  } catch (error) {
    if (!isOfflineError(error)) throw error;
    const items = await readLocal<MealLog>('truediet.meals.v1');
    await writeLocal('truediet.meals.v1', items.filter((m) => m.id !== id));
  }
}

/**
 * Update an existing meal entry by ID.
 * Offline edits patch the local copy and the parked sync action; online they
 * update the server entry.
 */
export async function updateMeal(
  id: string,
  patch: { mealType?: MealType; description?: string; notes?: string }
): Promise<MealLog | null> {
  if (id.startsWith('local-')) {
    const items = await readLocal<MealLog>('truediet.meals.v1');
    const updated = items.map((m): MealLog => {
      if (m.id !== id) return m;
      return {
        ...m,
        mealType: patch.mealType ?? m.mealType,
        description: patch.description ?? m.description,
        notes: patch.notes !== undefined ? patch.notes || null : m.notes,
      };
    });
    await writeLocal('truediet.meals.v1', updated);
    await updatePendingMeal(id, patch).catch(() => undefined);
    void flushPendingTracking();
    return updated.find((m) => m.id === id) ?? null;
  }
  try {
    const res = await apiFetch<{ meal: MealLog }>(`/api/meals/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: patch,
    });
    void flushPendingTracking();
    return res?.meal ?? null;
  } catch (error) {
    if (!isOfflineError(error)) throw error;
    const items = await readLocal<MealLog>('truediet.meals.v1');
    const updated = items.map((m): MealLog => {
      if (m.id !== id) return m;
      return {
        ...m,
        mealType: patch.mealType ?? m.mealType,
        description: patch.description ?? m.description,
        notes: patch.notes !== undefined ? patch.notes || null : m.notes,
      };
    });
    await writeLocal('truediet.meals.v1', updated);
    return updated.find((m) => m.id === id) ?? null;
  }
}

/**
 * Read all hunger check-ins.
 * Calls GET /api/hunger, falls back to AsyncStorage.
 */
export async function loadCheckins(): Promise<HungerCheckin[]> {
  try {
    const res = await apiFetch<{ checkins: HungerCheckin[] } | HungerCheckin[]>('/api/hunger', { method: 'GET' });
    if (Array.isArray(res)) return res;
    return res?.checkins ?? [];
  } catch (error) {
    if (!isOfflineError(error)) throw error;
    return readLocal<HungerCheckin>('truediet.checkins.v1');
  }
}

/**
 * Add a hunger / fullness check-in.
 * Calls POST /api/hunger, falls back to AsyncStorage.
 */
export async function addCheckin(input: {
  hungerBefore?: number | null;
  fullnessAfter?: number | null;
  note?: string;
  mealLogId?: string;
}): Promise<HungerCheckin | null> {
  try {
    const res = await apiFetch<{ checkin: HungerCheckin }>('/api/hunger', {
      method: 'POST',
      body: input,
    });
    return res?.checkin ?? null;
  } catch (error) {
    if (!isOfflineError(error)) throw error;
    const now = new Date().toISOString();
    const checkin: HungerCheckin = {
      id: localId(),
      userId: 'local',
      mealLogId: input.mealLogId ?? null,
      hungerBefore: input.hungerBefore ?? null,
      fullnessAfter: input.fullnessAfter ?? null,
      note: input.note ?? null,
      createdAt: now,
    };
    const items = await readLocal<HungerCheckin>('truediet.checkins.v1');
    items.unshift(checkin);
    await writeLocal('truediet.checkins.v1', items);
    return checkin;
  }
}

/**
 * Read all weight entries.
 * Calls GET /api/weight, falls back to AsyncStorage.
 */
export async function loadWeights(): Promise<WeightEntry[]> {
  try {
    const res = await apiFetch<{ entries: WeightEntry[] } | WeightEntry[]>('/api/weight', { method: 'GET' });
    if (Array.isArray(res)) return res;
    return res?.entries ?? [];
  } catch (error) {
    if (!isOfflineError(error)) throw error;
    return readLocal<WeightEntry>('truediet.weights.v1');
  }
}

/**
 * Add a weight entry.
 * Calls POST /api/weight, falls back to AsyncStorage.
 */
export async function addWeight(weight: string): Promise<WeightEntry | null> {
  try {
    const res = await apiFetch<{ entry: WeightEntry }>('/api/weight', {
      method: 'POST',
      body: { weight },
    });
    return res?.entry ?? null;
  } catch (error) {
    if (!isOfflineError(error)) throw error;
    const now = new Date().toISOString();
    const entry: WeightEntry = {
      id: localId(),
      userId: 'local',
      weight,
      recordedAt: now,
      createdAt: now,
    };
    const items = await readLocal<WeightEntry>('truediet.weights.v1');
    items.unshift(entry);
    await writeLocal('truediet.weights.v1', items);
    return entry;
  }
}

/**
 * Remove a weight entry by ID.
 * Calls DELETE /api/weight/:id, falls back to AsyncStorage.
 */
export async function removeWeight(id: string): Promise<void> {
  try {
    await apiFetch(`/api/weight/${encodeURIComponent(id)}`, { method: 'DELETE' });
  } catch (error) {
    if (!isOfflineError(error)) throw error;
    const items = await readLocal<WeightEntry>('truediet.weights.v1');
    await writeLocal('truediet.weights.v1', items.filter(function (w): w is WeightEntry { return w.id !== id; }));
  }
}

/**
 * Read progress summary (last 7 days).
 * Calls GET /api/progress, replays offline writes first, falls back to local.
 */
export async function loadProgress(): Promise<Progress | null> {
  await flushPendingTracking().catch(() => undefined);
  try {
    const res = await apiFetch<Progress>('/api/progress', { method: 'GET' });
    return res ?? null;
  } catch (error) {
    if (!isOfflineError(error)) throw error;
    const meals = await readLocal<MealLog>('truediet.meals.v1');
    const checkins = await readLocal<HungerCheckin>('truediet.checkins.v1');
    return buildLocalProgress(meals, checkins);
  }
}

/** Build a local Progress from stored meals and check-ins */
function buildLocalProgress(meals: MealLog[], checkins: HungerCheckin[]): Progress | null {
  const now = new Date();
  const todayKey = dayKey(now);
  const weekStartKey = dayKey(weekStartFromNow(now, 6));
  // "Week" means the last seven days, not everything ever stored.
  const inWeek = function (iso: string): boolean {
    const k = dayKey(new Date(iso));
    return k >= weekStartKey && k <= todayKey;
  };
  const todayMeals = meals.filter(function (m): m is MealLog { return dayKey(new Date(m.loggedAt)) === todayKey; });
  const todayCheckins = checkins.filter(function (c): boolean { return dayKey(new Date(c.createdAt)) === todayKey; }).length;
  const weekMeals = meals.filter(function (m): boolean { return inWeek(m.loggedAt); });
  const weekCheckins = checkins.filter(function (c): boolean { return inWeek(c.createdAt); });

  if (weekMeals.length === 0 && weekCheckins.length === 0) return null;

  const weekDays: { date: string; count: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const k = dayKey(weekStartFromNow(now, i));
    const count = weekMeals.filter(function (m): boolean { return dayKey(new Date(m.loggedAt)) === k; }).length +
      weekCheckins.filter(function (c): boolean { return dayKey(new Date(c.createdAt)) === k; }).length;
    weekDays.push({ date: k, count });
  }

  return {
    today: {
      date: todayKey,
      meals: todayMeals.length,
      checkins: todayCheckins,
    },
    week: {
      meals: weekMeals.length,
      checkins: weekCheckins.length,
      days: weekDays,
    },
  };
}

/** Get daily progress with nutrition, water, and weight */
export async function loadDailyProgress(date?: string): Promise<DailyProgress> {
  const meals = await loadMeals(date);
  const progress = await loadProgress();
  const water = await loadWaterSummary();
  const weight = await loadLatestWeight();

  const todayKey = dayKey(new Date());
  const todayMeals = meals.filter(function (m): m is MealLog { return dayKey(new Date(m.loggedAt)) === todayKey; });

  // Calculate simple nutrition totals (zeros locally; backend provides real values)
  const nutrition = { calories: 0, protein: 0, carbohydrates: 0, fat: 0 };

  const todayCheckins = progress?.today?.checkins ?? 0;
  const weekCheckins = progress?.week?.checkins ?? 0;

  return {
    date: date || todayKey,
    meals: todayMeals,
    checkins: [] as HungerCheckin[],
    nutrition,
    water,
    weight,
  };
}

/** Water summary from backend or local storage.
 *  Calls GET /api/water-summary, replays offline writes first, falls back to
 *  local storage only while offline.
 */
export async function loadWaterSummary(date?: string): Promise<{ dailyGoalMl: number; totalMl: number; remainingMl: number }> {
  await flushPendingTracking().catch(() => undefined);
  try {
    const query = date ? `?date=${encodeURIComponent(date)}` : '';
    const res = await apiFetch<{ dailyGoalMl: number; totalMl: number }>(`/api/water-summary${query}`, {
      method: 'GET',
    });
    const goal = res?.dailyGoalMl ?? 2000;
    const total = res?.totalMl ?? 0;
    // Remember the server total as the offline baseline so an offline add
    // after a successful online load starts from the right number.
    await writeLocal('truediet.water.v1', [total]);
    return { dailyGoalMl: goal, totalMl: total, remainingMl: goal - total };
  } catch (error) {
    // Local storage only keeps today's running total. For another day an
    // offline answer would be wrong, so let the screen report the failure.
    if (date && date !== dayKey(new Date())) throw error;
    const goalVal = await readLocalSingle<number>('truediet.water_goal_ml');
    const totalVal = await readLocalSingle<number>('truediet.water.v1');
    const goal = goalVal ?? 2000;
    const total = totalVal !== undefined && totalVal !== null ? Number(totalVal) : 0;
    return { dailyGoalMl: goal, totalMl: total, remainingMl: goal - total };
  }
}

/** Load the latest weight entry */
async function loadLatestWeight(): Promise<WeightEntry | null> {
  try {
    const entries = await loadWeights();
    if (!entries.length) return null;
    return entries[0];
  } catch {
    return null;
  }
}

/** Add a water entry.
 *  Online writes go straight to the API; offline writes park the action in the
 *  queue and keep a running local total so the member sees progress offline.
 */
export async function addWater(amountMl: number): Promise<void> {
  try {
    await apiFetch('/api/water', {
      method: 'POST',
      body: { amountMl },
    });
    // Keep the offline fallback baseline in step with the server write.
    const current = await readLocalSingle<number>('truediet.water.v1');
    await writeLocal('truediet.water.v1', [(typeof current === 'number' ? current : 0) + amountMl]);
    // Queue may hold offline entries - let them catch up after this write.
    void flushPendingTracking();
  } catch (error) {
    if (!isOfflineError(error)) throw error;
    const now = new Date().toISOString();
    // Offline keeps a running total for today. It must never be written to the
    // weight history (the old fallback did, which corrupted weight entries).
    const current = await readLocalSingle<number>('truediet.water.v1');
    const total = (typeof current === 'number' ? current : 0) + amountMl;
    await writeLocal('truediet.water.v1', [total]);
    void enqueuePendingTracking({
      id: `local-water-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      kind: 'water',
      createdAt: now,
      amountMl,
      loggedAt: now,
    }).catch(() => undefined);
  }
}

/** Edit a water entry */
export async function editWaterEntry(id: string, amountMl: number): Promise<void> {
  try {
    await apiFetch(`/api/water/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: { amountMl },
    });
  } catch (error) {
    if (!isOfflineError(error)) throw error;
    // Individual water entries are not stored offline, only today's total, so
    // there is nothing correct to edit locally.
    throw new Error('Water entries can only be edited when you are online.');
  }
}

/** Delete a water entry */
export async function deleteWaterEntry(id: string): Promise<void> {
  try {
    await apiFetch(`/api/water/${encodeURIComponent(id)}`, { method: 'DELETE' });
  } catch (error) {
    if (!isOfflineError(error)) throw error;
    throw new Error('Water entries can only be removed when you are online.');
  }
}

/** Load voice transcriptions */
export async function loadVoiceTranscriptions(): Promise<{ id: string; text: string; status: string }[]> {
  try {
    const res = await apiFetch<{ transcriptions: { id: string; text: string; status: string }[] }>('/api/voice-transcriptions', {
      method: 'GET',
    });
    return res?.transcriptions ?? [];
  } catch (error) {
    if (!isOfflineError(error)) throw error;
    const items = await readLocalSingle<{ id: string; text: string; status: string }>('truediet.voice.v1');
    return items ? [items] : [];
  }
}

/** Remove a voice transcription */
export async function removeVoiceTranscription(id: string): Promise<void> {
  try {
    await apiFetch(`/api/voice-transcriptions/${encodeURIComponent(id)}`, { method: 'DELETE' });
  } catch (error) {
    if (!isOfflineError(error)) throw error;
    const items = await readLocal<{ id: string; status: string }>('truediet.voice.v1');
    await writeLocal('truediet.voice.v1', items.filter(function (t): t is { id: string; status: string } { return t.id !== id; }));
  }
}

/** Load tracking settings from backend */
export async function loadTrackingSettings(): Promise<{ waterGoalMl: number; weightGoal: string | null }> {
  try {
    const res = await apiFetch<{ waterGoalMl: number; weightGoal: string | null }>('/api/tracking-settings', { method: 'GET' });
    return res;
  } catch (error) {
    if (!isOfflineError(error)) throw error;
    const goalVal = await readLocalSingle<number>('truediet.water_goal_ml');
    const weightVal = await readLocalSingle<string>('truediet.weight_goal');
    return { waterGoalMl: goalVal ?? 2000, weightGoal: weightVal ?? null };
  }
}

/** Save tracking settings to backend and local storage */
export async function saveTrackingSettings(settings: { waterGoalMl: number; weightGoal: string | null }): Promise<void> {
  try {
    await apiFetch('/api/tracking-settings', {
      method: 'POST',
      body: settings,
    });
    await writeLocal('truediet.water_goal_ml', [settings.waterGoalMl]);
    if (settings.weightGoal) {
      await writeLocal('truediet.weight_goal', [settings.weightGoal]);
    }
  } catch (error) {
    if (!isOfflineError(error)) throw error;
    await writeLocal('truediet.water_goal_ml', [settings.waterGoalMl]);
    if (settings.weightGoal) {
      await writeLocal('truediet.weight_goal', [settings.weightGoal]);
    }
  }
}

export default {
  loadMeals,
  addMeal,
  removeMeal,
  loadCheckins,
  addCheckin,
  loadWeights,
  addWeight,
  removeWeight,
  loadProgress,
  loadDailyProgress,
  loadWaterSummary,
  addWater,
  editWaterEntry,
  deleteWaterEntry,
  loadVoiceTranscriptions,
  removeVoiceTranscription,
  loadTrackingSettings,
  saveTrackingSettings,
};