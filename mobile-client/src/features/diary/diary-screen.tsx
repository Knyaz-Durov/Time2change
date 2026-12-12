import { useState } from 'react';
import type { Dish } from '@/domain/types';
import { Link } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/shared/ui/screen';
import { AddDishModal } from '@/features/diary/components/add-dish-modal';
import { DishEntries } from '@/features/diary/components/dish-entries';
import { DishListModal } from '@/features/diary/components/dish-list-modal';
import { MacroCard } from '@/features/diary/components/macro-card';
import { palette } from '@/shared/theme/palette';
import { useAppStore } from '@/state/app-store';

export default function HomeScreen() {
  const { today, todayDishes, totals, goals } = useAppStore();
  const [activeModal, setActiveModal] = useState<'add' | 'edit' | 'list' | null>(null);
  const [editingDish, setEditingDish] = useState<Dish | null>(null);
  const caloriesLeft = goals ? Math.max(goals.calories - totals.calories, 0) : null;
  const calorieProgress = goals?.calories ? Math.min(totals.calories / goals.calories, 1) : 0;
  const dateLabel = new Date(`${today}T12:00:00`).toLocaleDateString('ru-RU', {
    weekday: 'long', day: 'numeric', month: 'long',
  });

  return (
    <>
      <Screen title="Питание" rightAction={
        <Link href="/profile" asChild>
          <Pressable style={styles.profileButton} accessibilityRole="link" accessibilityLabel="Открыть профиль">
            <Ionicons name="person-outline" color={palette.text} size={19} />
          </Pressable>
        </Link>
      }>
        <View style={styles.intro}>
          <Text style={styles.date}>{dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1)}</Text>
        </View>

        <View style={styles.calorieCard}>
          <View style={styles.calorieHeading}>
            <View>
              <Text style={styles.eyebrow}>КАЛОРИИ</Text>
              <Text style={styles.calorieValue}>{Math.round(totals.calories)}<Text style={styles.calorieUnit}> ккал</Text></Text>
            </View>
            {goals && <View style={styles.goalBadge}><Text style={styles.goalBadgeText}>ЦЕЛЬ {goals.calories}</Text></View>}
          </View>
          {goals ? (
            <>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${calorieProgress * 100}%` }]} />
              </View>
              <Text style={styles.calorieCaption}>{caloriesLeft === 0 ? 'Цель на сегодня достигнута' : `Осталось ${caloriesLeft} ккал`}</Text>
            </>
          ) : <Text style={styles.calorieCaption}>Дневная цель не задана</Text>}
        </View>

        <View style={styles.macroRow}>
          <MacroCard title="Белок" value={totals.protein} goal={goals?.protein} color={palette.accent} />
          <MacroCard title="Жиры" value={totals.fat} goal={goals?.fat} color={palette.orange} />
          <MacroCard title="Углеводы" value={totals.carbs} goal={goals?.carbs} color={palette.green} />
        </View>

        <Pressable style={styles.addButton} onPress={() => setActiveModal('add')} accessibilityRole="button">
          <View style={styles.addIcon}><Ionicons name="add" size={23} color={palette.onAccent} /></View>
          <Text style={styles.addButtonText}>Добавить еду</Text>
          <Ionicons name="chevron-forward" size={18} color={palette.onAccent} />
        </Pressable>

        <View style={styles.entriesHeading}>
          <View>
            <Text style={styles.sectionTitle}>Сегодня</Text>
            <Text style={styles.entriesCaption}>{todayDishes.length ? `Записей за день: ${todayDishes.length}` : 'Записи питания'}</Text>
          </View>
          <Pressable style={styles.historyButton} onPress={() => setActiveModal('list')} accessibilityRole="button">
            <Text style={styles.historyText}>История</Text>
            <Ionicons name="chevron-forward" size={15} color={palette.accent} />
          </Pressable>
        </View>

        {todayDishes.length ? (
          <View style={styles.entries}>
            <DishEntries dishes={todayDishes} onEdit={dish => { setEditingDish(dish); setActiveModal('edit'); }} />
          </View>
        ) : (
          <Pressable style={styles.emptyCard} onPress={() => setActiveModal('add')} accessibilityRole="button">
            <View style={styles.emptyIcon}><Ionicons name="restaurant-outline" size={20} color={palette.accent} /></View>
            <View style={styles.emptyCopy}>
              <Text style={styles.emptyTitle}>Пока нет записей</Text>
              <Text style={styles.emptyText}>Добавь первый приём пищи за сегодня</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={palette.muted} />
          </Pressable>
        )}
      </Screen>
      {(activeModal === 'add' || activeModal === 'edit') && <AddDishModal date={today} dish={activeModal === 'edit' ? editingDish ?? undefined : undefined} onClose={() => { setActiveModal(null); setEditingDish(null); }} />}
      <DishListModal visible={activeModal === 'list'} onClose={() => setActiveModal(null)} />
    </>
  );
}

const styles = StyleSheet.create({
  profileButton: { width: 42, height: 42, borderRadius: 14, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, alignItems: 'center', justifyContent: 'center' },
  intro: { marginBottom: 14 },
  date: { color: palette.muted, fontSize: 14 },
  calorieCard: { padding: 20, borderRadius: 22, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, marginBottom: 12 },
  calorieHeading: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  eyebrow: { color: palette.muted, fontSize: 11, letterSpacing: 1.2, fontWeight: '700' },
  calorieValue: { color: palette.text, fontSize: 38, lineHeight: 46, fontWeight: '700', marginTop: 4, fontVariant: ['tabular-nums'] },
  calorieUnit: { color: palette.muted, fontSize: 16, fontWeight: '500' },
  goalBadge: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, backgroundColor: palette.accentSoft },
  goalBadgeText: { color: palette.accent, fontSize: 10, fontWeight: '700', letterSpacing: 0.4 },
  progressTrack: { height: 7, borderRadius: 5, backgroundColor: palette.surfaceRaised, overflow: 'hidden', marginTop: 14 },
  progressFill: { height: '100%', borderRadius: 5, backgroundColor: palette.accent },
  calorieCaption: { color: palette.muted, fontSize: 12, marginTop: 9 },
  macroRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  addButton: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, borderRadius: 17, backgroundColor: palette.accent, marginBottom: 25 },
  addIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffffff35' },
  addButtonText: { flex: 1, color: palette.onAccent, fontSize: 16, fontWeight: '700' },
  entriesHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 11 },
  sectionTitle: { color: palette.text, fontSize: 20, fontWeight: '700' },
  entriesCaption: { color: palette.muted, fontSize: 12, marginTop: 2 },
  historyButton: { minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 10, borderRadius: 12, backgroundColor: palette.accentSoft },
  historyText: { color: palette.accent, fontSize: 13, fontWeight: '700' },
  entries: { gap: 8 },
  emptyCard: { minHeight: 78, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface },
  emptyIcon: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: palette.accentSoft },
  emptyCopy: { flex: 1, gap: 3 },
  emptyTitle: { color: palette.text, fontSize: 14, fontWeight: '700' },
  emptyText: { color: palette.muted, fontSize: 12 },
});
