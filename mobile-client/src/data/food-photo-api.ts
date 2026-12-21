import type { Macros } from '@/domain/types';
import { AccountApiError, postAccountRequest, type Session } from './account-api';

export type FoodPhotoMode = 'meal' | 'label';
export type FoodPhotoResult =
  | { kind: 'meal'; ingredients: string[]; label: null }
  | { kind: 'label'; ingredients: []; label: Macros & { name: string } }
  | { kind: 'unknown'; ingredients: []; label: null };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isLabel(value: unknown): value is Macros & { name: string } {
  if (!isRecord(value) || typeof value.name !== 'string' || value.name.length > 120) return false;
  return (['calories', 'protein', 'fat', 'carbs'] as const).every((key) => {
    const number = value[key];
    return typeof number === 'number' && Number.isFinite(number) && number >= 0
      && number <= (key === 'calories' ? 1000 : 100);
  });
}

export async function analyzeFoodPhoto(
  session: Session, imageBase64: string, mode: FoodPhotoMode, signal?: AbortSignal,
): Promise<FoodPhotoResult> {
  if (imageBase64.length > 4 * 1024 * 1024) throw new AccountApiError(413);
  const data = await postAccountRequest(session, '/nutrition/photo', { imageBase64, mode }, { signal, timeoutMs: 65000 });
  if (isRecord(data)) {
    if (data.kind === 'unknown') return { kind: 'unknown', ingredients: [], label: null };
    if (mode === 'label' && data.kind === 'label' && isLabel(data.label)) {
      return { kind: 'label', ingredients: [], label: data.label };
    }
    if (mode === 'meal' && data.kind === 'meal' && Array.isArray(data.ingredients)) {
      const ingredients = data.ingredients
        .filter((name): name is string => typeof name === 'string' && name.trim().length > 0 && name.length <= 120)
        .map((name) => name.trim());
      if (ingredients.length) return { kind: 'meal', ingredients: [...new Set(ingredients)].slice(0, 12), label: null };
    }
  }
  throw new AccountApiError(502);
}
