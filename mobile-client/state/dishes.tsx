import { createContext, useContext, useMemo, useState, type PropsWithChildren } from 'react';

export type DishInput = {
  name: string;
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
};

export type Dish = DishInput & { id: number };

type DishesContextValue = {
  dishes: Dish[];
  totals: Omit<DishInput, 'name'>;
  addDish: (dish: DishInput) => void;
};

const DishesContext = createContext<DishesContextValue | null>(null);

export function DishesProvider({ children }: PropsWithChildren) {
  const [dishes, setDishes] = useState<Dish[]>([]);

  const value = useMemo<DishesContextValue>(() => ({
    dishes,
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
      { ...dish, id: Date.now() + Math.random() },
    ]),
  }), [dishes]);

  return <DishesContext.Provider value={value}>{children}</DishesContext.Provider>;
}

export function useDishes() {
  const context = useContext(DishesContext);
  if (!context) throw new Error('useDishes must be used inside DishesProvider');
  return context;
}
