export type NumberField = 'calories' | 'protein' | 'fat' | 'carbs';

export const fields: { key: NumberField; label: string; maxLength: number }[] = [
  { key: 'calories', label: 'Калории', maxLength: 4 },
  { key: 'protein', label: 'Белок', maxLength: 3 },
  { key: 'fat', label: 'Жиры', maxLength: 3 },
  { key: 'carbs', label: 'Углеводы', maxLength: 3 },
];
export const quickFoods: { name: string; values: Record<NumberField, string> }[] = [
  { name: 'Яйцо', values: { calories: '78', protein: '6', fat: '5', carbs: '1' } },
  { name: 'Банан', values: { calories: '105', protein: '1', fat: '0', carbs: '27' } },
  { name: 'Курица', values: { calories: '165', protein: '31', fat: '4', carbs: '0' } },
];

