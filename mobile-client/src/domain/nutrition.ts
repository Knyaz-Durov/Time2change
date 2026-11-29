import type { Dish, Macros, UserProfile } from './types';

export function sumMacros(dishes: readonly Dish[]): Macros {
  const totals = dishes.reduce((sum, dish) => ({
    calories: sum.calories + dish.calories,
    protein: sum.protein + dish.protein,
    fat: sum.fat + dish.fat,
    carbs: sum.carbs + dish.carbs,
  }), { calories: 0, protein: 0, fat: 0, carbs: 0 });
  return {
    calories: totals.calories,
    protein: Math.round(totals.protein * 10) / 10,
    fat: Math.round(totals.fat * 10) / 10,
    carbs: Math.round(totals.carbs * 10) / 10,
  };
}

export function dishesForDate(dishes: readonly Dish[], date: string): Dish[] {
  return dishes.filter((dish) => dish.date === date);
}

// Existing app policy: Mifflin–St Jeor, low activity, fixed goal adjustments.
export function calculateGoals(profile: UserProfile): Macros {
  const bmr = 10 * profile.weight + 6.25 * profile.height - 5 * profile.age
    + (profile.sex === 'male' ? 5 : -161);
  const adjustment = { gain: 250, lose: -400, maintain: 0 }[profile.goal];
  const calories = Math.round(bmr * 1.2 + adjustment);
  const protein = Math.round(profile.weight * 1.6);
  const fat = Math.round(calories * 0.3 / 9);
  const carbs = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4));
  return { calories, protein, fat, carbs };
}
