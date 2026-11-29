export type Macros = { calories: number; protein: number; fat: number; carbs: number };
export type DishInput = Macros & { name: string };
export type Dish = DishInput & { id: number; date: string };
export type UserProfile = {
  height: number;
  weight: number;
  age: number;
  sex: 'female' | 'male';
  goal: 'maintain' | 'gain' | 'lose';
};
export type TrainingDay = 'training' | 'rest';
export type AppData = { dishes: Dish[]; profile: UserProfile; dayTypes: Record<string, TrainingDay> };
