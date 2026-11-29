import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';

export type DishInput = {
  name: string;
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
};

export type Dish = DishInput & { id: number; date: string };
export type UserProfile = {
  height: number;
  weight: number;
  age: number;
  sex: 'female' | 'male';
  goal: 'maintain' | 'gain' | 'lose';
};

type DishesContextValue = {
  dishes: Dish[];
  totals: Omit<DishInput, 'name'>;
  addDish: (dish: DishInput) => void;
  removeDish: (id: number) => void;
  profile: UserProfile;
  updateProfile: (profile: UserProfile) => void;
  goals: Omit<DishInput, 'name'>;
  totalsForDate: (date: string) => Omit<DishInput, 'name'>;
};

const DishesContext = createContext<DishesContextValue | null>(null);
const STORAGE_KEY = 'time2change:v1';

export function DishesProvider({ children }: PropsWithChildren) {
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [profile, setProfile] = useState<UserProfile>({ height: 185, weight: 80, age: 20, sex: 'male', goal: 'maintain' });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((saved) => {
      if (saved) {
        const parsed = JSON.parse(saved) as { dishes?: Dish[]; profile?: UserProfile };
        if (Array.isArray(parsed.dishes)) setDishes(parsed.dishes);
        if (parsed.profile) setProfile((current) => ({ ...current, ...parsed.profile }));
      }
    }).catch(() => undefined).finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ dishes, profile })).catch(() => undefined);
  }, [dishes, profile, ready]);

  const value = useMemo<DishesContextValue>(() => ({
    dishes,
    profile,
    totalsForDate: (date) => dishes.filter((dish) => dish.date === date).reduce(
      (sum, dish) => ({ calories: sum.calories + dish.calories, protein: sum.protein + dish.protein, fat: sum.fat + dish.fat, carbs: sum.carbs + dish.carbs }),
      { calories: 0, protein: 0, fat: 0, carbs: 0 },
    ),
    updateProfile: setProfile,
    goals: (() => {
      const bmr = 10 * profile.weight + 6.25 * profile.height - 5 * profile.age + (profile.sex === 'male' ? 5 : -161);
      const maintenance = bmr * 1.2;
      const calories = Math.round(maintenance + (profile.goal === 'gain' ? 250 : profile.goal === 'lose' ? -400 : 0));
      const protein = Math.round(profile.weight * 1.6);
      const fat = Math.round(calories * 0.3 / 9);
      return { calories, protein, fat, carbs: Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4)) };
    })(),
    totals: dishes.reduce(
      (sum, dish) => ({
        calories: sum.calories + dish.calories,
        protein: sum.protein + dish.protein,
        fat: sum.fat + dish.fat,
        carbs: sum.carbs + dish.carbs,
      }),
      { calories: 0, protein: 0, fat: 0, carbs: 0 },
    ),
    addDish: (dish) => setDishes((current) => [
      ...current,
      { ...dish, id: Date.now() + Math.random(), date: new Date().toISOString().slice(0, 10) },
    ]),
    removeDish: (id) => setDishes((current) => current.filter((dish) => dish.id !== id)),
  }), [dishes, profile]);

  return <DishesContext.Provider value={value}>{children}</DishesContext.Provider>;
}

export function useDishes() {
  const context = useContext(DishesContext);
  if (!context) throw new Error('useDishes must be used inside DishesProvider');
  return context;
}
