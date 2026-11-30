import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { loadAppData, saveAppData } from '@/data/app-storage';
import { calculateGoals, dishesForDate, sumMacros } from '@/domain/nutrition';
import { isValidProfile } from '@/domain/profile';
import type { AppData, Dish, DishInput, Macros, TrainingDay, UserProfile } from '@/domain/types';
import { useToday } from '@/shared/lib/use-today';
import { StorageStatus } from '@/shared/ui/storage-status';

type AppStore = AppData & {
  today: string;
  todayDishes: Dish[];
  totals: Macros;
  goals: Macros | null;
  addDish: (date: string, dish: DishInput) => void;
  updateDish: (id: number, dish: DishInput) => void;
  removeDish: (id: number) => void;
  updateProfile: (profile: UserProfile) => void;
  setDayType: (date: string, type: TrainingDay) => void;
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
    return {
      ...data,
      today,
      todayDishes,
      totals: sumMacros(todayDishes),
      goals: calculateGoals(data.profile, data.dayTypes[today] ?? 'rest'),
      setDayType: (date, type) => setData((current) => current && ({
        ...current, dayTypes: { ...current.dayTypes, [date]: type },
      })),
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
