import AsyncStorage from '@react-native-async-storage/async-storage';
import { isExerciseInput } from '@/domain/exercises';
import { DEFAULT_PROFILE, restoreProfile } from '@/domain/profile';
import { DEFAULT_TRAINING_WEEKDAYS, DEFAULT_WORKOUT_PROGRAMS, WEEKDAYS, isWeekday, isWorkoutProgram } from '@/domain/training-plan';
import { isWorkoutLog, workoutLogId } from '@/domain/workout-log';
import type { AppData, CustomProduct, Dish, ExerciseEntry, RecipeIngredient, SavedRecipe, SleepSession, TrainingDay, WorkoutPrograms } from '@/domain/types';

// Older snapshots omit fields introduced after the diary.
const STORAGE_KEY = 'time2change:v1';
const LEGACY_NICKNAME_KEY = 'time2change:profile-nickname:v1';

function isDish(value: unknown): value is Dish {
  if (!value || typeof value !== 'object') return false;
  const d = value as Record<string, unknown>;
  return typeof d.id === 'number' && Number.isFinite(d.id)
    && typeof d.name === 'string'
    && typeof d.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.date)
    && ['calories', 'protein', 'fat', 'carbs'].every((key) =>
      typeof d[key] === 'number' && Number.isFinite(d[key]) && d[key] >= 0);
}

function isMacros(value: unknown): value is CustomProduct['per100g'] {
  if (!value || typeof value !== 'object') return false;
  const macros = value as Record<string, unknown>;
  return ['calories', 'protein', 'fat', 'carbs'].every((key) =>
    typeof macros[key] === 'number' && Number.isFinite(macros[key]) && macros[key] >= 0);
}

function isCustomProduct(value: unknown): value is CustomProduct {
  if (!value || typeof value !== 'object') return false;
  const product = value as Record<string, unknown>;
  return typeof product.id === 'string' && product.id.length > 0
    && typeof product.name === 'string' && product.name.trim().length > 0
    && product.category === 'Мои продукты'
    && isMacros(product.per100g);
}

function isRecipeIngredient(value: unknown): value is RecipeIngredient {
  if (!value || typeof value !== 'object') return false;
  const ingredient = value as Record<string, unknown>;
  return typeof ingredient.productId === 'string' && ingredient.productId.length > 0
    && typeof ingredient.productName === 'string' && ingredient.productName.length > 0
    && isMacros(ingredient.per100g)
    && typeof ingredient.quantity === 'number' && Number.isFinite(ingredient.quantity) && ingredient.quantity > 0
    && (ingredient.unit === 'g' || ingredient.unit === 'ml' || ingredient.unit === 'tbsp' || ingredient.unit === 'tsp')
    && typeof ingredient.grams === 'number' && Number.isFinite(ingredient.grams) && ingredient.grams > 0;
}

function isSavedRecipe(value: unknown): value is SavedRecipe {
  if (!value || typeof value !== 'object') return false;
  const recipe = value as Record<string, unknown>;
  return typeof recipe.id === 'string' && recipe.id.length > 0
    && typeof recipe.name === 'string' && recipe.name.trim().length > 0
    && Array.isArray(recipe.ingredients) && recipe.ingredients.length > 0 && recipe.ingredients.every(isRecipeIngredient)
    && (recipe.cookedWeight === null || (typeof recipe.cookedWeight === 'number'
      && Number.isFinite(recipe.cookedWeight) && recipe.cookedWeight > 0));
}

function isExerciseEntry(value: unknown): value is ExerciseEntry {
  if (!isExerciseInput(value)) return false;
  const { id, date } = value as Partial<ExerciseEntry>;
  return typeof id === 'string' && id.length > 0
    && typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date);
}

function isSleepSession(value: unknown): value is SleepSession {
  if (!value || typeof value !== 'object') return false;
  const session = value as Record<string, unknown>;
  const startedAt = typeof session.startedAt === 'string' ? Date.parse(session.startedAt) : Number.NaN;
  const endedAt = session.endedAt === null ? null : typeof session.endedAt === 'string' ? Date.parse(session.endedAt) : Number.NaN;
  return typeof session.id === 'string' && session.id.length > 0
    && Number.isFinite(startedAt) && new Date(startedAt).toISOString() === session.startedAt
    && (endedAt === null || (Number.isFinite(endedAt) && endedAt > startedAt
      && new Date(endedAt).toISOString() === session.endedAt));
}

export function decodeAppData(raw: string): AppData {
  const value: unknown = JSON.parse(raw);
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid saved data');
  const saved = value as Record<string, unknown>;
  const profile = restoreProfile(saved.profile);
  const dishes = saved.dishes ?? [];
  if (!Array.isArray(dishes) || !dishes.every(isDish)) {
    throw new Error('Invalid saved data');
  }
  const customProducts = saved.customProducts ?? [];
  if (!Array.isArray(customProducts) || !customProducts.every(isCustomProduct)) {
    throw new Error('Invalid saved data');
  }
  const recipes = saved.recipes ?? [];
  if (!Array.isArray(recipes) || !recipes.every(isSavedRecipe)) {
    throw new Error('Invalid saved data');
  }
  const exercises = saved.exercises ?? [];
  if (!Array.isArray(exercises) || !exercises.every(isExerciseEntry)) {
    throw new Error('Invalid saved data');
  }
  const rawDayTypes = saved.dayTypes;
  const dayTypes = rawDayTypes && typeof rawDayTypes === 'object'
    ? Object.fromEntries(Object.entries(rawDayTypes).filter(([date, kind]) =>
      /^\d{4}-\d{2}-\d{2}$/.test(date) && (kind === 'training' || kind === 'rest')))
    : {};
  const rawWeekdays = saved.trainingWeekdays;
  const trainingWeekdays = Array.isArray(rawWeekdays) && rawWeekdays.every(isWeekday)
    ? [...new Set(rawWeekdays)]
    : [...DEFAULT_TRAINING_WEEKDAYS];
  const rawPrograms = saved.workoutPrograms;
  const workoutPrograms: WorkoutPrograms = { ...DEFAULT_WORKOUT_PROGRAMS };
  if (rawPrograms && typeof rawPrograms === 'object') {
    for (const { day } of WEEKDAYS) {
      const program = (rawPrograms as Record<number, unknown>)[day];
      if (isWorkoutProgram(program)) workoutPrograms[day] = program;
    }
  }
  const savedWorkoutLogs = saved.workoutLogs ?? [];
  if (!Array.isArray(savedWorkoutLogs) || !savedWorkoutLogs.every(isWorkoutLog)) {
    throw new Error('Invalid saved data');
  }
  const workoutLogs = [...new Map(savedWorkoutLogs.map((log) => [workoutLogId(log), log])).values()];
  const sleepSessions = saved.sleepSessions ?? [];
  if (!Array.isArray(sleepSessions) || !sleepSessions.every(isSleepSession)) throw new Error('Invalid saved sleep data');
  const sortedSleepSessions = [...sleepSessions].sort((a, b) => Date.parse(a.startedAt) - Date.parse(b.startedAt));
  const activeSleepSessions = sortedSleepSessions.filter((session) => session.endedAt === null);
  const overlaps = sortedSleepSessions.some((session, index) => {
    const previous = sortedSleepSessions[index - 1];
    return previous !== undefined && (previous.endedAt === null || Date.parse(previous.endedAt) > Date.parse(session.startedAt));
  });
  if (activeSleepSessions.length > 1 || overlaps) {
    throw new Error('Overlapping saved sleep sessions');
  }
  const nickname = typeof saved.nickname === 'string' ? saved.nickname.trim().slice(0, 32) || null : null;
  return { nickname, profile, dishes, customProducts, recipes, dayTypes: dayTypes as Record<string, TrainingDay>, exercises, trainingWeekdays, workoutPrograms, workoutLogs, sleepSessions: sortedSleepSessions };
}

export function emptyAppData(): AppData {
  return {
    nickname: null, dishes: [], customProducts: [], recipes: [], profile: { ...DEFAULT_PROFILE }, dayTypes: {}, exercises: [], trainingWeekdays: [...DEFAULT_TRAINING_WEEKDAYS],
    workoutPrograms: { ...DEFAULT_WORKOUT_PROGRAMS }, workoutLogs: [], sleepSessions: [],
  };
}

export async function loadAppData(): Promise<AppData> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  const data = raw === null ? emptyAppData() : decodeAppData(raw);
  if (data.nickname === null) {
    data.nickname = (await AsyncStorage.getItem(LEGACY_NICKNAME_KEY))?.trim().slice(0, 32) || null;
  }
  return data;
}

// Serial writes prevent an older snapshot from finishing after a newer one.
let writeQueue = Promise.resolve();
function saveSnapshot(key: string, value: unknown): Promise<void> {
  const payload = JSON.stringify(value);
  const write = writeQueue.then(() => AsyncStorage.setItem(key, payload));
  writeQueue = write.catch(() => undefined);
  return write;
}

export function saveAppData(data: AppData): Promise<void> {
  return saveSnapshot(STORAGE_KEY, data);
}

export type AccountSnapshot = { revision: number; dirty: boolean; data: AppData };

function accountKey(origin: string, accountId: string): string {
  return `time2change:account:v1:${encodeURIComponent(origin)}:${encodeURIComponent(accountId)}`;
}

export async function loadAccountSnapshot(origin: string, accountId: string): Promise<AccountSnapshot | null> {
  const raw = await AsyncStorage.getItem(accountKey(origin, accountId));
  if (raw === null) return null;
  const snapshot = JSON.parse(raw);
  if (!snapshot || !Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 || typeof snapshot.dirty !== 'boolean') {
    throw new Error('Invalid saved account snapshot');
  }
  return { revision: snapshot.revision, dirty: snapshot.dirty, data: decodeAppData(JSON.stringify(snapshot.data)) };
}

export function saveAccountSnapshot(origin: string, accountId: string, snapshot: AccountSnapshot): Promise<void> {
  return saveSnapshot(accountKey(origin, accountId), snapshot);
}
