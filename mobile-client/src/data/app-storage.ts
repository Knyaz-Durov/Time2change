import AsyncStorage from '@react-native-async-storage/async-storage';
import { isExerciseInput } from '@/domain/exercises';
import { DEFAULT_PROFILE, restoreProfile } from '@/domain/profile';
import { DEFAULT_TRAINING_WEEKDAYS, DEFAULT_WORKOUT_PROGRAMS, WEEKDAYS, isWeekday, isWorkoutProgram } from '@/domain/training-plan';
import { isWorkoutLog, workoutLogId } from '@/domain/workout-log';
import type { AppData, Dish, ExerciseEntry, TrainingDay, WorkoutPrograms } from '@/domain/types';

// Older snapshots omit fields introduced after the diary.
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

function isExerciseEntry(value: unknown): value is ExerciseEntry {
  if (!isExerciseInput(value)) return false;
  const { id, date } = value as Partial<ExerciseEntry>;
  return typeof id === 'string' && id.length > 0
    && typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date);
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
  return { profile, dishes, dayTypes: dayTypes as Record<string, TrainingDay>, exercises, trainingWeekdays, workoutPrograms, workoutLogs };
}

export async function loadAppData(): Promise<AppData> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  return raw === null ? {
    dishes: [], profile: { ...DEFAULT_PROFILE }, dayTypes: {}, exercises: [], trainingWeekdays: [...DEFAULT_TRAINING_WEEKDAYS],
    workoutPrograms: { ...DEFAULT_WORKOUT_PROGRAMS }, workoutLogs: [],
  } : decodeAppData(raw);
}

// Serial writes prevent an older snapshot from finishing after a newer one.
let writeQueue = Promise.resolve();
export function saveAppData(data: AppData): Promise<void> {
  const payload = JSON.stringify(data);
  const write = writeQueue.then(() => AsyncStorage.setItem(STORAGE_KEY, payload));
  writeQueue = write.catch(() => undefined);
  return write;
}
