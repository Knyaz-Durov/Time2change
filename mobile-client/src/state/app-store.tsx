import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { loadAppData, saveAppData } from '@/data/app-storage';
import { isExerciseInput } from '@/domain/exercises';
import { calculateGoals, dishesForDate, sumMacros } from '@/domain/nutrition';
import { isValidProfile } from '@/domain/profile';
import { isWorkoutProgram, trainingForDate } from '@/domain/training-plan';
import { isWorkoutLog, upsertWorkoutLog } from '@/domain/workout-log';
import type { AppData, CustomProduct, Dish, DishInput, ExerciseInput, Macros, PlannedWorkout, SavedRecipe, TrainingDay, UserProfile, Weekday, WorkoutLog } from '@/domain/types';
import { useToday } from '@/shared/lib/use-today';
import { StorageStatus } from '@/shared/ui/storage-status';

type AppStore = AppData & {
  today: string;
  todayDishes: Dish[];
  totals: Macros;
  goals: Macros | null;
  todayTraining: ReturnType<typeof trainingForDate>;
  addDish: (date: string, dish: DishInput) => void;
  updateDish: (id: number, dish: DishInput) => void;
  removeDish: (id: number) => void;
  addCustomProduct: (product: Omit<CustomProduct, 'id'>) => void;
  updateCustomProduct: (id: string, product: Omit<CustomProduct, 'id'>) => void;
  removeCustomProduct: (id: string) => void;
  addRecipe: (recipe: Omit<SavedRecipe, 'id'>) => string;
  updateRecipe: (id: string, recipe: Omit<SavedRecipe, 'id'>) => void;
  removeRecipe: (id: string) => void;
  addExercise: (date: string, exercise: ExerciseInput) => void;
  updateProfile: (profile: UserProfile) => void;
  setDayType: (date: string, type: TrainingDay | null) => void;
  toggleTrainingWeekday: (day: Weekday) => void;
  setWorkoutProgram: (day: Weekday, program: PlannedWorkout) => void;
  saveWorkoutLog: (log: WorkoutLog) => void;
};
const AppContext = createContext<AppStore | null>(null);

export function AppStoreProvider({ children }: PropsWithChildren) {
  const [data, setData] = useState<AppData | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [saveAttempt, setSaveAttempt] = useState(0);
  const today = useToday();

  useEffect(() => {
    let active = true;
    loadAppData().then((saved) => {
      if (active) { setData(saved); setLoadError(false); }
    }).catch(() => { if (active) setLoadError(true); });
    return () => { active = false; };
  }, [loadAttempt]);

  useEffect(() => {
    if (!data) return;
    let active = true;
    saveAppData(data).then(() => { if (active) setSaveError(false); })
      .catch(() => { if (active) setSaveError(true); });
    return () => { active = false; };
  }, [data, saveAttempt]);

  const value = useMemo<AppStore | null>(() => {
    if (!data) return null;
    const todayDishes = dishesForDate(data.dishes, today);
    const todayTraining = trainingForDate(today, data.trainingWeekdays, data.workoutPrograms, data.dayTypes[today]);
    return {
      ...data,
      today,
      todayDishes,
      todayTraining,
      totals: sumMacros(todayDishes),
      goals: calculateGoals(data.profile, todayTraining.dayType),
      setDayType: (date, type) => setData((current) => {
        if (!current) return current;
        const dayTypes = { ...current.dayTypes };
        if (type === null) delete dayTypes[date];
        else dayTypes[date] = type;
        return { ...current, dayTypes };
      }),
      toggleTrainingWeekday: (day) => setData((current) => current && ({
        ...current,
        trainingWeekdays: current.trainingWeekdays.includes(day)
          ? current.trainingWeekdays.filter((weekday) => weekday !== day)
          : [...current.trainingWeekdays, day],
      })),
      setWorkoutProgram: (day, program) => {
        if (!isWorkoutProgram(program)) return;
        setData((current) => current && ({ ...current, workoutPrograms: { ...current.workoutPrograms, [day]: program } }));
      },
      saveWorkoutLog: (log) => {
        if (!isWorkoutLog(log)) return;
        setData((current) => current && ({ ...current, workoutLogs: upsertWorkoutLog(current.workoutLogs, log) }));
      },
      addDish: (date, dish) => setData((current) => current && ({
        ...current,
        dishes: [...current.dishes, { ...dish, id: Date.now() + Math.random(), date }],
      })),
      updateDish: (id, changes) => setData((current) => current && ({
        ...current,
        dishes: current.dishes.map((dish) => dish.id === id ? { ...dish, ...changes } : dish),
      })),
      removeDish: (id) => setData((current) => current && ({
        ...current, dishes: current.dishes.filter((dish) => dish.id !== id),
      })),
      addCustomProduct: (product) => setData((current) => current && ({
        ...current,
        customProducts: [...current.customProducts, { ...product, id: `custom-${Date.now()}-${Math.random().toString(36).slice(2)}` }],
      })),
      updateCustomProduct: (id, product) => setData((current) => current && ({
        ...current,
        customProducts: current.customProducts.map((item) => item.id === id ? { ...product, id } : item),
      })),
      removeCustomProduct: (id) => setData((current) => current && ({
        ...current, customProducts: current.customProducts.filter((item) => item.id !== id),
      })),
      addRecipe: (recipe) => {
        const id = `recipe-${Date.now()}-${Math.random().toString(36).slice(2)}`;
        setData((current) => current && ({ ...current, recipes: [...current.recipes, { ...recipe, id }] }));
        return id;
      },
      updateRecipe: (id, recipe) => setData((current) => current && ({
        ...current,
        recipes: current.recipes.map((item) => item.id === id ? { ...recipe, id } : item),
      })),
      removeRecipe: (id) => setData((current) => current && ({
        ...current, recipes: current.recipes.filter((item) => item.id !== id),
      })),
      addExercise: (date, exercise) => {
        if (!isExerciseInput(exercise)) return;
        const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        setData((current) => current && ({
          ...current,
          exercises: [...current.exercises, { ...exercise, id, date }],
        }));
      },
      updateProfile: (profile) => {
        if (isValidProfile(profile)) setData((current) => current && ({ ...current, profile }));
      },
    };
  }, [data, today]);

  // Mount forms only after hydration, so their drafts start with saved values.
  if (!value) return <StorageStatus
    loading={!loadError}
    message={loadError ? 'Не удалось загрузить записи. Попробуйте ещё раз.' : 'Загружаем дневник…'}
    onRetry={loadError ? () => { setLoadError(false); setLoadAttempt((n) => n + 1); } : undefined}
  />;

  return (
    <AppContext.Provider value={value}>
      {children}
      {saveError && <StorageStatus message="Не удалось сохранить изменения на устройстве." onRetry={() => setSaveAttempt((n) => n + 1)} />}
    </AppContext.Provider>
  );
}

export function useAppStore(): AppStore {
  const value = useContext(AppContext);
  if (!value) throw new Error('useAppStore requires AppStoreProvider');
  return value;
}
