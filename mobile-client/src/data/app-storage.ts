import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_PROFILE, restoreProfile } from '@/domain/profile';
import type { AppData, Dish, TrainingDay } from '@/domain/types';

// Retain the original key. Snapshots before day tracking omit dayTypes.
const STORAGE_KEY = 'time2change:v1';

function isDish(value: unknown): value is Dish {
  if (!value || typeof value !== 'object') return false;
  const d = value as Record<string, unknown>;
  return typeof d.id === 'number' && Number.isFinite(d.id)
    && typeof d.name === 'string'
    && typeof d.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.date)
    && ['calories', 'protein', 'fat', 'carbs'].every((key) =>
      typeof d[key] === 'number' && Number.isFinite(d[key]) && d[key] >= 0);
}

export function decodeAppData(raw: string): AppData {
  const value: unknown = JSON.parse(raw);
  if (!value || typeof value !== 'object') throw new Error('Invalid saved data');
  const saved = value as Record<string, unknown>;
  const profile = restoreProfile(saved.profile);
  const dishes = saved.dishes ?? [];
  if (!Array.isArray(dishes) || !dishes.every(isDish)) {
    throw new Error('Invalid saved data');
  }
  const rawDayTypes = saved.dayTypes;
  const dayTypes = rawDayTypes && typeof rawDayTypes === 'object'
    ? Object.fromEntries(Object.entries(rawDayTypes).filter(([date, kind]) =>
      /^\d{4}-\d{2}-\d{2}$/.test(date) && (kind === 'training' || kind === 'rest')))
    : {};
  return { profile, dishes, dayTypes: dayTypes as Record<string, TrainingDay> };
}

export async function loadAppData(): Promise<AppData> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  return raw === null ? { dishes: [], profile: { ...DEFAULT_PROFILE }, dayTypes: {} } : decodeAppData(raw);
}

// Serial writes prevent an older snapshot from finishing after a newer one.
let writeQueue = Promise.resolve();
export function saveAppData(data: AppData): Promise<void> {
  const payload = JSON.stringify(data);
  const write = writeQueue.then(() => AsyncStorage.setItem(STORAGE_KEY, payload));
  writeQueue = write.catch(() => undefined);
  return write;
}
