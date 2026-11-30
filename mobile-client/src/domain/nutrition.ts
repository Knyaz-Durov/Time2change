import type { Dish, Macros, TrainingDay, UserProfile } from './types';

export const DAY_TYPE_LABELS: Record<TrainingDay, string> = {
  training: 'Тренировочный день',
  rest: 'День отдыха',
};

const roundTenth = (value: number) => Math.round(value * 10) / 10;

export function scaleMacros(macros: Macros, factor: number): Macros {
  return {
    calories: roundTenth(macros.calories * factor),
    protein: roundTenth(macros.protein * factor),
    fat: roundTenth(macros.fat * factor),
    carbs: roundTenth(macros.carbs * factor),
  };
}

export function sumMacros(dishes: readonly Dish[]): Macros {
  const totals = dishes.reduce((sum, dish) => ({
    calories: sum.calories + dish.calories,
    protein: sum.protein + dish.protein,
    fat: sum.fat + dish.fat,
    carbs: sum.carbs + dish.carbs,
  }), { calories: 0, protein: 0, fat: 0, carbs: 0 });
  return {
    calories: roundTenth(totals.calories),
    protein: roundTenth(totals.protein),
    fat: roundTenth(totals.fat),
    carbs: roundTenth(totals.carbs),
  };
}

export function dishesForDate(dishes: readonly Dish[], date: string): Dish[] {
  return dishes.filter((dish) => dish.date === date);
}

export function calculateGoals(profile: UserProfile, dayType: TrainingDay): Macros | null {
  if (profile.age < 18) return null;
  // Mifflin–St Jeor estimates resting expenditure. Activity factors are app defaults.
  const bmr = 10 * profile.weight + 6.25 * profile.height - 5 * profile.age
    + (profile.sex === 'male' ? 5 : -161);
  const maintenance = bmr * (dayType === 'training' ? 1.4 : 1.2);
  const adjustment = {
    gain: Math.min(maintenance * 0.08, 300),
    lose: -Math.min(maintenance * 0.12, 400),
    maintain: 0,
  }[profile.goal];
  const calories = Math.round(maintenance + adjustment);
  const proteinPerKg = { maintain: 1.6, gain: 1.8, lose: 2 }[profile.goal];
  const protein = Math.round(Math.min(profile.weight * proteinPerKg, calories * 0.35 / 4));
  const fat = Math.round(calories * 0.25 / 9);
  const carbs = roundTenth((calories - protein * 4 - fat * 9) / 4);
  return { calories, protein, fat, carbs };
}
