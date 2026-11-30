import type { Macros } from '@/domain/types';
import { scaleMacros } from '@/domain/nutrition';

export const productCategories = ['Повседневное', 'Творог', 'Крупы', 'Рис', 'Хлеб', 'Курица'] as const;
export type ProductCategory = typeof productCategories[number];
export type Product = { id: string; name: string; category: ProductCategory; per100g: Macros };
type Nutrients = [calories: number, protein: number, fat: number, carbs: number];
type CatalogRow = [id: string, name: string, ...nutrients: Nutrients];
type PreparationRow = [id: string, name: string, dry: Nutrients, cooked: Nutrients];

function product(category: ProductCategory, [id, name, calories, protein, fat, carbs]: CatalogRow): Product {
  return { id, name, category, per100g: { calories, protein, fat, carbs } };
}

function group(category: ProductCategory, rows: CatalogRow[]): Product[] {
  return rows.map((row) => product(category, row));
}

function grains(category: 'Крупы' | 'Рис', rows: PreparationRow[]): Product[] {
  return rows.flatMap(([id, name, dry, cooked]) => [
    product(category, [`${id}-dry`, `${name} · сухой вес`, ...dry]),
    product(category, [`${id}-cooked`, `${name} · варёный вес`, ...cooked]),
  ]);
}

// Typical values per 100 g of edible food. Prepared grains are cooked in water.
const cottageCheese = [
  [0, 18, 3.3],
  [1, 18, 3.3],
  [5, 17, 3],
  [10, 16, 3],
  [15, 15, 3],
].map(([fat, protein, carbs]) => product('Творог', [
  `cottage-${fat}`, `Творог ${fat}%`, Math.round((protein + carbs) * 4 + fat * 9),
  protein, fat, carbs,
]));

export const products: Product[] = [
  ...group('Повседневное', [
    ['egg-boiled', 'Яйцо варёное', 155, 12.6, 10.6, 1.1],
    ['banana', 'Банан', 89, 1.1, 0.3, 22.8],
    ['apple', 'Яблоко', 52, 0.3, 0.2, 13.8],
    ['milk-25', 'Молоко 2,5%', 52, 3, 2.5, 4.7],
    ['kefir-25', 'Кефир 2,5%', 53, 3, 2.5, 4.2],
    ['greek-yogurt-2', 'Греческий йогурт 2% без сахара', 73, 10, 2, 3.9],
    ['hard-cheese', 'Твёрдый сыр', 360, 25, 28, 2],
    ['pasta-dry', 'Макароны · сухой вес', 371, 13, 1.5, 74.7],
    ['pasta-cooked', 'Макароны · варёный вес', 158, 5.8, 0.9, 30.9],
    ['potato-boiled', 'Картофель варёный', 87, 1.9, 0.1, 20.1],
    ['cucumber', 'Огурец', 15, 0.7, 0.1, 3.6],
    ['tomato', 'Помидор', 18, 0.9, 0.2, 3.9],
    ['tuna-canned', 'Тунец в собственном соку, без жидкости', 116, 25.5, 0.8, 0],
    ['salmon-cooked', 'Лосось, готовый', 206, 22.1, 12.4, 0],
    ['sunflower-oil', 'Подсолнечное масло', 884, 0, 100, 0],
  ]),
  ...cottageCheese,
  ...grains('Крупы', [
    ['buckwheat', 'Гречка', [343, 13.3, 3.4, 71.5], [92, 3.4, 0.6, 19.9]],
    ['oats', 'Овсяные хлопья', [379, 13.2, 6.5, 67.7], [71, 2.5, 1.5, 12]],
    ['millet', 'Пшено', [378, 11, 4.2, 72.9], [119, 3.5, 1, 23.7]],
    ['barley', 'Перловка', [352, 9.9, 1.2, 77.7], [123, 2.3, 0.4, 28.2]],
    ['semolina', 'Манка', [360, 12.7, 1.1, 72.8], [54, 1.8, 0.2, 11.5]],
    ['wheat-groats', 'Пшеничная крупа', [340, 12, 2, 71], [110, 3.9, 0.6, 23]],
    ['bulgur', 'Булгур', [342, 12.3, 1.3, 75.9], [83, 3.1, 0.2, 18.6]],
  ]),
  ...grains('Рис', [
    ['rice', 'Рис белый длиннозёрный', [365, 7.1, 0.7, 80], [130, 2.7, 0.3, 28.2]],
    ['rice-round', 'Рис круглозёрный', [358, 6.5, 0.5, 79.2], [130, 2.4, 0.2, 28.7]],
    ['rice-basmati', 'Рис басмати', [352, 8, 1, 78], [121, 3.5, 0.4, 25.2]],
    ['rice-brown', 'Рис бурый (коричневый)', [367, 7.5, 3.2, 76.3], [123, 2.7, 1, 25.6]],
    ['rice-parboiled', 'Рис пропаренный', [374, 7.5, 1, 80.9], [123, 2.9, 0.4, 26]],
  ]),
  ...group('Хлеб', [
    ['bread-white', 'Хлеб белый пшеничный', 266, 8.9, 3.3, 49.4],
    ['bread-loaf', 'Батон нарезной', 264, 7.5, 2.9, 51.4],
    ['bread-borodino', 'Хлеб бородинский', 208, 6.9, 1.3, 42],
    ['bread-whole-wheat', 'Хлеб цельнозерновой', 247, 13, 3.4, 41.4],
    ['bread-lavash', 'Лаваш тонкий', 277, 9, 1.2, 57.9],
  ]),
  ...group('Курица', [
    ['chicken-breast-raw', 'Куриная грудка без кожи, сырая', 120, 22.5, 2.6, 0],
    ['chicken-breast-roast', 'Куриная грудка без кожи, запечённая', 165, 31, 3.6, 0],
    ['chicken-breast-boiled', 'Куриная грудка без кожи, варёная', 151, 29, 3, 0],
    ['chicken-thigh-raw', 'Куриное бедро без кожи, сырое', 121, 19.7, 4.1, 0],
    ['chicken-thigh-roast', 'Куриное бедро без кожи, запечённое', 179, 24.8, 8.2, 0],
    ['chicken-thigh-skin', 'Куриное бедро с кожей, запечённое', 247, 22.5, 16.6, 0],
    ['chicken-drumstick-raw', 'Куриная голень без кожи, сырая', 116, 19.4, 3.7, 0],
    ['chicken-drumstick-skin', 'Куриная голень с кожей, запечённая', 216, 27, 11.2, 0],
    ['chicken-leg-roast', 'Куриный окорочок с кожей, запечённый', 232, 23.3, 14.7, 0],
    ['chicken-wing-raw', 'Куриные крылья с кожей, сырые', 191, 17.5, 12.9, 0],
    ['chicken-wing-roast', 'Куриные крылья с кожей, запечённые', 254, 23.8, 16.9, 0],
    ['chicken-liver-boiled', 'Куриная печень, варёная', 167, 24.5, 6.5, 0.9],
    ['chicken-whole-roast', 'Курица целая с кожей, запечённая', 239, 27.3, 13.6, 0],
  ]),
];

export function portionMacros(per100g: Macros, grams: number): Macros | null {
  if (!Number.isInteger(grams) || grams < 1 || grams > 3000) return null;
  return scaleMacros(per100g, grams / 100);
}
