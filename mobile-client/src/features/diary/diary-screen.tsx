import { useState } from 'react';
import { Link } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/shared/ui/screen';

import { AddDishModal } from '@/features/diary/components/add-dish-modal';
import { DishListModal } from '@/features/diary/components/dish-list-modal';
import { MacroCard } from '@/features/diary/components/macro-card';
import { TodayWorkout } from '@/features/training/today-workout';
import { DAY_TYPE_LABELS } from '@/domain/nutrition';
import { palette } from '@/shared/theme/palette';
import { useAppStore } from '@/state/app-store';

export default function HomeScreen() {
  const { today, dayTypes, todayTraining, totals, goals } = useAppStore();
  const { dayType, workout } = todayTraining;
  const [activeModal, setActiveModal] = useState<'add' | 'list' | null>(null);

  return (
    <>
      <Screen title="Главная" rightAction={
        <Link href="/profile" asChild>
          <Pressable style={styles.profileButton} accessibilityLabel="Открыть профиль">
            <Ionicons name="person" color="#d1d5db" size={18} />
          </Pressable>
        </Link>
      }>
        <Text style={styles.heading}>Сегодня употреблено</Text>
        <Text style={styles.dayType}>
          {DAY_TYPE_LABELS[dayType]}{workout?.title ? ` · ${workout.title}` : ''}{dayTypes[today] && ' · вручную'}
        </Text>
        <MacroCard title="Калории" value={totals.calories} goal={goals?.calories} color={palette.orange} />
        <MacroCard title="Белок" value={totals.protein} goal={goals?.protein} color="#93c5fd" />
        <MacroCard title="Жиры" value={totals.fat} goal={goals?.fat} color={palette.green} />
        <MacroCard title="Углеводы" value={totals.carbs} goal={goals?.carbs} color={palette.yellow} />
        <View style={styles.actions}>
          <Pressable style={[styles.button, styles.listButton]} onPress={() => setActiveModal('list')}>
            <Text style={styles.listButtonText}>Список добавленных</Text>
          </Pressable>
          <Pressable style={[styles.button, styles.addButton]} onPress={() => setActiveModal('add')}>
            <Text style={styles.addButtonText}>Добавить</Text>
          </Pressable>
        </View>
        <TodayWorkout />
      </Screen>
      {activeModal === 'add' && <AddDishModal date={today} onClose={() => setActiveModal(null)} />}
      <DishListModal visible={activeModal === 'list'} onClose={() => setActiveModal(null)} />
    </>
  );
}

const styles = StyleSheet.create({
  profileButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: { color: '#f9fafb', fontSize: 28, lineHeight: 34, fontWeight: '700' },
  dayType: { color: palette.muted, fontSize: 14, marginTop: 4, marginBottom: 16 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 6 },
  button: { minHeight: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  listButton: { flex: 1, backgroundColor: palette.surface, borderColor: palette.border, borderWidth: 1 },
  addButton: { flex: 1.25, backgroundColor: palette.blue },
  listButtonText: { color: '#d1d5db', fontSize: 14, fontWeight: '700' },
  addButtonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
