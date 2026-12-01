import { MAX_WORKOUT_SETS } from './training-plan';
import type { WorkoutLog, WorkoutSet, WorkoutSetDraft } from './types';

export const REP_INPUT = /^\d*$/;
export const WEIGHT_INPUT = /^\d*(?:[.,]\d*)?$/;

function isWorkoutSet(value: unknown): value is WorkoutSet {
  if (!value || typeof value !== 'object') return false;
  const { reps, weight } = value as Partial<WorkoutSet>;
  return typeof reps === 'number' && Number.isSafeInteger(reps) && reps > 0
    && (weight === null || (typeof weight === 'number' && Number.isFinite(weight) && weight >= 0));
}

function isWorkoutSetDraft(value: unknown): value is WorkoutSetDraft {
  if (!value || typeof value !== 'object') return false;
  const { reps, weight } = value as Partial<WorkoutSetDraft>;
  return typeof reps === 'string' && REP_INPUT.test(reps) && typeof weight === 'string' && WEIGHT_INPUT.test(weight);
}

export function isWorkoutLog(value: unknown): value is WorkoutLog {
  if (!value || typeof value !== 'object') return false;
  const { date, exerciseId, name, status, sets } = value as Partial<WorkoutLog>;
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)
    || typeof exerciseId !== 'string' || exerciseId.length === 0 || typeof name !== 'string' || name.trim().length === 0
    || !Array.isArray(sets) || sets.length < 1 || sets.length > MAX_WORKOUT_SETS) return false;
  if (status === 'completed') return sets.every(isWorkoutSet);
  return status === 'draft' && sets.every(isWorkoutSetDraft);
}

export function parseWorkoutSets(draft: WorkoutSetDraft[]): WorkoutSet[] | null {
  if (!draft.every(isWorkoutSetDraft)) return null;
  const sets = draft.map(({ reps, weight }) => ({
    reps: Number(reps), weight: weight === '' ? null : Number(weight.replace(',', '.')),
  }));
  return sets.length > 0 && sets.length <= MAX_WORKOUT_SETS && sets.every(isWorkoutSet) ? sets : null;
}

export function formatWorkoutWeight(weight: number | null): string {
  return weight === null ? 'свой вес' : `${weight.toString().replace('.', ',')} кг`;
}

export function workoutLogId({ date, exerciseId }: Pick<WorkoutLog, 'date' | 'exerciseId'>): string {
  return `${date}:${exerciseId}`;
}

export function upsertWorkoutLog(logs: WorkoutLog[], log: WorkoutLog): WorkoutLog[] {
  const index = logs.findIndex((entry) => entry.date === log.date && entry.exerciseId === log.exerciseId);
  if (index < 0) return [...logs, log];
  const updated = [...logs];
  updated[index] = { ...log, name: logs[index].name };
  return updated;
}
