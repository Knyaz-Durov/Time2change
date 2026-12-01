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
export type AppData = {
  dishes: Dish[];
  profile: UserProfile;
  dayTypes: Record<string, TrainingDay>;
  trainingWeekdays: Weekday[];
  exercises: ExerciseEntry[];
  workoutPrograms: WorkoutPrograms;
  workoutLogs: WorkoutLog[];
};
