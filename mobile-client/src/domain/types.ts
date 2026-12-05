export type Macros = { calories: number; protein: number; fat: number; carbs: number };
export type DishInput = Macros & { name: string };
export type Dish = DishInput & { id: number; date: string };
export type CustomProduct = { id: string; name: string; category: 'Мои продукты'; per100g: Macros };
export type MeasureUnit = 'g' | 'ml' | 'tbsp' | 'tsp';
export type RecipeIngredient = {
  productId: string;
  productName: string;
  per100g: Macros;
  quantity: number;
  unit: MeasureUnit;
  grams: number;
};
export type SavedRecipe = {
  id: string;
  name: string;
  ingredients: RecipeIngredient[];
  cookedWeight: number | null;
};
export type UserProfile = {
  height: number;
  weight: number;
  age: number;
  sex: 'female' | 'male';
  goal: 'maintain' | 'gain' | 'lose';
};
export type TrainingDay = 'training' | 'rest';
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type ExerciseInput = { name: string; sets: number; reps: number; weight: number | null };
export type ExerciseEntry = ExerciseInput & { id: string; date: string };
export type PlannedExercise = { id: string; name: string; sets: number; reps: string; note?: string };
export type PlannedWorkout = { title: string; exercises: readonly PlannedExercise[] };
export type WorkoutPrograms = Partial<Record<Weekday, PlannedWorkout>>;
export type WorkoutSet = { reps: number; weight: number | null };
export type WorkoutSetDraft = { reps: string; weight: string };
export type WorkoutLogKey = { date: string; exerciseId: string; name: string };
export type WorkoutLog = WorkoutLogKey & (
  { status: 'draft'; sets: WorkoutSetDraft[] } | { status: 'completed'; sets: WorkoutSet[] }
);
export type SleepSession = { id: string; startedAt: string; endedAt: string | null };
export type AppData = {
  nickname: string | null;
  dishes: Dish[];
  customProducts: CustomProduct[];
  recipes: SavedRecipe[];
  profile: UserProfile;
  dayTypes: Record<string, TrainingDay>;
  trainingWeekdays: Weekday[];
  exercises: ExerciseEntry[];
  workoutPrograms: WorkoutPrograms;
  workoutLogs: WorkoutLog[];
  sleepSessions: SleepSession[];
};
