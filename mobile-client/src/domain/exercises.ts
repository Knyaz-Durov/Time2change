import type { ExerciseInput } from './types';

export function isExerciseInput(value: unknown): value is ExerciseInput {
  if (!value || typeof value !== 'object') return false;
  const { name, sets, reps, weight } = value as Partial<ExerciseInput>;
  return typeof name === 'string' && name.trim().length > 0
    && typeof sets === 'number' && Number.isSafeInteger(sets) && sets > 0
    && typeof reps === 'number' && Number.isSafeInteger(reps) && reps > 0
    && (weight === null || (typeof weight === 'number' && Number.isFinite(weight) && weight >= 0));
}
