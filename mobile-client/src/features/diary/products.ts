import type { Macros } from '@/domain/types';

export type Product = { id: string; name: string; category: string; per100g: Macros };

// Approximate generic foods per 100 g; recipes, fat percentage and brands vary.
export const products: Product[] = [
  { id: 'cottage-5', name: 'Творог 5%', category: 'Молочные', per100g: { calories: 121, protein: 17, fat: 5, carbs: 3 } },
  { id: 'rice-cooked', name: 'Рис белый, варёный', category: 'Крупы', per100g: { calories: 130, protein: 2.7, fat: 0.3, carbs: 28.2 } },
  { id: 'buckwheat-cooked', name: 'Гречка, варёная', category: 'Крупы', per100g: { calories: 92, protein: 3.4, fat: 0.6, carbs: 19.9 } },
  { id: 'oats-dry', name: 'Овсяные хлопья, сухие', category: 'Крупы', per100g: { calories: 379, protein: 13.2, fat: 6.5, carbs: 67.7 } },
  { id: 'chicken-cooked', name: 'Куриная грудка, готовая', category: 'Мясо', per100g: { calories: 165, protein: 31, fat: 3.6, carbs: 0 } },
  { id: 'egg-boiled', name: 'Яйцо варёное', category: 'Другое', per100g: { calories: 155, protein: 12.6, fat: 10.6, carbs: 1.1 } },
  { id: 'banana', name: 'Банан', category: 'Фрукты', per100g: { calories: 89, protein: 1.1, fat: 0.3, carbs: 22.8 } },
  { id: 'potato-boiled', name: 'Картофель варёный', category: 'Овощи', per100g: { calories: 87, protein: 1.9, fat: 0.1, carbs: 20.1 } },
  { id: 'salmon-cooked', name: 'Лосось, готовый', category: 'Рыба', per100g: { calories: 206, protein: 22.1, fat: 12.4, carbs: 0 } },
];

export function portionMacros(per100g: Macros, grams: number): Macros | null {
  if (!Number.isInteger(grams) || grams < 1 || grams > 3000) return null;
  const scale = grams / 100;
  const roundGrams = (value: number) => Math.round(value * scale * 10) / 10;
  return {
    calories: Math.round(per100g.calories * scale),
    protein: roundGrams(per100g.protein),
    fat: roundGrams(per100g.fat),
    carbs: roundGrams(per100g.carbs),
  };
}
