import { useMemo, useState } from 'react';
import { dishesForDate, sumMacros } from '@/domain/nutrition';
import type { Dish } from '@/domain/types';
import { formatWorkoutWeight, workoutLogId } from '@/domain/workout-log';
import { AddDishModal } from '@/features/diary/components/add-dish-modal';
import { DishEntries } from '@/features/diary/components/dish-entries';
import { WorkoutLogModal } from '@/features/training/workout-log-modal';
import { dateKey } from '@/shared/lib/date';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/shared/ui/screen';
import { palette } from '@/shared/theme/palette';
import { useAppStore } from '@/state/app-store';
import { AddExerciseModal } from './add-exercise-modal';

const monthNames = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const monthGenitive = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];


export default function CalendarScreen() {
  const { dishes, exercises, workoutLogs, today } = useAppStore();
  const [visibleMonth, setVisibleMonth] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(() => dateKey(new Date()));
  const [editor, setEditor] = useState<{ date: string; dish?: Dish } | null>(null);
  const [exerciseDate, setExerciseDate] = useState<string | null>(null);
  const [showEntryType, setShowEntryType] = useState(false);
  const [workoutEditor, setWorkoutEditor] = useState<string | null>(null);
  const days = useMemo(() => {
    const year = visibleMonth.getFullYear();
    const month = visibleMonth.getMonth();
    const offset = (new Date(year, month, 1).getDay() + 6) % 7;
    const count = new Date(year, month + 1, 0).getDate();
    return [...Array(offset).fill(null), ...Array.from({ length: count }, (_, index) => index + 1)];
  }, [visibleMonth]);
  const completedWorkouts = workoutLogs.filter((log) => log.status === 'completed');
  const performedDates = new Set([...exercises.map(({ date }) => date), ...completedWorkouts.map(({ date }) => date)]);
  const foodDates = new Set(dishes.map(({ date }) => date));
  const monthPrefix = `${visibleMonth.getFullYear()}-${String(visibleMonth.getMonth() + 1).padStart(2, '0')}`;
  const performedCount = [...performedDates].filter((date) => date.startsWith(`${monthPrefix}-`)).length;
  const entries = dishesForDate(dishes, selectedDate);
  const exerciseEntries = exercises.filter((exercise) => exercise.date === selectedDate);
  const plannedEntries = completedWorkouts.filter((log) => log.date === selectedDate);
  const editingWorkout = completedWorkouts.find((log) => workoutLogId(log) === workoutEditor);
  const totals = sumMacros(entries);
  const changeMonth = (amount: number) => setVisibleMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1));
  const selected = new Date(`${selectedDate}T12:00:00`);

  return (
    <>
      <Screen title="Календарь">
        <View style={styles.monthHeader}>
          <Pressable onPress={() => changeMonth(-1)} style={styles.arrow}><Text style={styles.arrowText}>‹</Text></Pressable>
          <Text style={styles.monthTitle}>{monthNames[visibleMonth.getMonth()]} {visibleMonth.getFullYear()}</Text>
          <Pressable onPress={() => changeMonth(1)} style={styles.arrow}><Text style={styles.arrowText}>›</Text></Pressable>
        </View>
        <View style={styles.monthProgress}>
          <Text style={styles.progressValue}>{performedCount}</Text>
          <View style={styles.progressCopy}>
            <Text style={styles.progressTitle}>Тренировочных дней</Text>
            <Text style={styles.progressCaption}>за этот месяц</Text>
          </View>
          <View style={styles.legend}>
            <View style={styles.legendItem}><View style={styles.workoutLegend} /><Text style={styles.legendText}>тренировка</Text></View>
            <View style={styles.legendItem}><View style={styles.foodLegend} /><Text style={styles.legendText}>еда</Text></View>
          </View>
        </View>
        <View style={styles.grid}>
          {weekdays.map((day) => <Text key={day} style={styles.weekday}>{day}</Text>)}
          {days.map((day, index) => {
            if (!day) return <View key={`empty-${index}`} style={styles.dayCell} />;
            const date = dateKey(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), day));
            const isSelected = selectedDate === date;
            return (
              <Pressable key={date} onPress={() => setSelectedDate(date)} style={styles.dayCell} accessibilityRole="button" accessibilityLabel={`${day} ${monthGenitive[visibleMonth.getMonth()]} ${visibleMonth.getFullYear()}${performedDates.has(date) ? ', записаны упражнения' : ''}${foodDates.has(date) ? ', есть записи о еде' : ''}`} accessibilityState={{ selected: isSelected }}>
                <View style={[styles.day, isSelected && styles.selectedDay]}>
                  <Text style={[styles.dayText, isSelected && styles.selectedDayText]}>{day}</Text>
                  <View style={styles.markers}>
                    {performedDates.has(date) && <View style={styles.workoutLegend} />}
                    {foodDates.has(date) && <View style={styles.foodLegend} />}
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>{selected.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}</Text>
          {entries.length ? (
            <>
              <Text style={styles.calories}>{totals.calories} ккал</Text>
              <Text style={styles.macros}>Белок {totals.protein} г · Жиры {totals.fat} г · Углеводы {totals.carbs} г</Text>
            </>
          ) : <Text style={styles.empty}>Записей о питании пока нет</Text>}
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Упражнения</Text>
          {plannedEntries.length > 0 && <Text style={styles.performedLabel}>✓ Есть выполненные упражнения</Text>}
          {exerciseEntries.length > 0 && <Text style={styles.performedLabel}>✓ Записаны упражнения</Text>}
          {exerciseEntries.length === 0 && plannedEntries.length === 0 && (
            <Text style={styles.empty}>В этот день пока нет записей о тренировке.</Text>
          )}
          {exerciseEntries.map(({ id, name, sets, reps, weight }) => (
            <View key={id} style={styles.exercise}>
              <Text style={styles.exerciseName}>{name}</Text>
              <Text style={styles.macros}>{sets} × {reps} · {formatWorkoutWeight(weight)}</Text>
            </View>
          ))}
          {plannedEntries.map((log) => (
            <View key={workoutLogId(log)} style={styles.exercise}>
              <Text style={styles.exerciseName}>{log.name}</Text>
              {log.sets.map(({ reps, weight }, index) => (
                <Text key={index} style={styles.macros}>Подход {index + 1} · {reps} повт. · {formatWorkoutWeight(weight)}</Text>
              ))}
              <Pressable accessibilityRole="button" accessibilityHint={log.name} onPress={() => setWorkoutEditor(workoutLogId(log))}>
                <Text style={styles.editText}>Изменить результат</Text>
              </Pressable>
            </View>
          ))}
        </View>
        {selectedDate <= today && (
          <Pressable style={styles.add} accessibilityRole="button" onPress={() => setShowEntryType(true)}>
            <Text style={styles.addText}>Добавить запись</Text>
          </Pressable>
        )}
        {entries.length > 0 && (
          <View style={styles.entries}>
            <Text style={styles.summaryTitle}>Записи о питании</Text>
            <DishEntries dishes={entries} onEdit={(dish) => setEditor({ date: dish.date, dish })} />
          </View>
        )}
      </Screen>
      {editor && <AddDishModal date={editor.date} dish={editor.dish} onClose={() => setEditor(null)} />}
      {exerciseDate && <AddExerciseModal date={exerciseDate} onClose={() => setExerciseDate(null)} />}
      <Modal transparent animationType="fade" visible={showEntryType} onRequestClose={() => setShowEntryType(false)}>
        <View style={styles.choiceOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowEntryType(false)} accessibilityLabel="Закрыть выбор типа записи" />
          <View style={styles.choicePanel} accessibilityViewIsModal>
            <Text style={styles.choiceTitle}>Что добавить?</Text>
            <Text style={styles.choiceDate}>{selected.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}</Text>
            <Pressable style={styles.choiceButton} accessibilityRole="button" onPress={() => { setShowEntryType(false); setEditor({ date: selectedDate }); }}>
              <Text style={styles.addText}>Еду</Text>
            </Pressable>
            <Pressable style={styles.choiceButton} accessibilityRole="button" onPress={() => { setShowEntryType(false); setExerciseDate(selectedDate); }}>
              <Text style={styles.addText}>Упражнение</Text>
            </Pressable>
            <Pressable style={styles.cancel} accessibilityRole="button" onPress={() => setShowEntryType(false)}>
              <Text style={styles.cancelText}>Отмена</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      {editingWorkout && (
        <WorkoutLogModal target={{ date: editingWorkout.date, exerciseId: editingWorkout.exerciseId, name: editingWorkout.name }}
          plannedSets={editingWorkout.sets.length} entry={editingWorkout} onClose={() => setWorkoutEditor(null)} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  monthHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  monthTitle: { color: palette.text, fontSize: 20, fontWeight: '700' },
  arrow: { width: 42, height: 42, borderRadius: 21, backgroundColor: palette.surface, alignItems: 'center', justifyContent: 'center' },
  arrowText: { color: palette.text, fontSize: 30, lineHeight: 34 },
  monthProgress: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, marginBottom: 12, borderRadius: 16, backgroundColor: palette.surface },
  progressValue: { color: palette.green, fontSize: 30, fontWeight: '800', fontVariant: ['tabular-nums'] },
  progressCopy: { flex: 1, gap: 2 },
  progressTitle: { color: palette.text, fontSize: 14, fontWeight: '700' },
  progressCaption: { color: palette.muted, fontSize: 12 },
  legend: { alignItems: 'flex-start', gap: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  workoutLegend: { width: 8, height: 8, borderRadius: 4, backgroundColor: palette.green },
  foodLegend: { width: 6, height: 6, borderRadius: 3, backgroundColor: palette.accent },
  legendText: { color: palette.muted, fontSize: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: palette.surface, borderColor: palette.border, borderWidth: 1, borderRadius: 18, padding: 8 },
  weekday: { width: '14.2857%', textAlign: 'center', color: palette.muted, fontSize: 12, paddingVertical: 8 },
  dayCell: { width: '14.2857%', height: 48, alignItems: 'center', justifyContent: 'center' },
  day: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  selectedDay: { backgroundColor: palette.accentSoft, borderColor: palette.accent, borderWidth: 1 },
  dayText: { color: palette.text, fontSize: 15 },
  selectedDayText: { color: '#fff', fontWeight: '700' },
  markers: { position: 'absolute', bottom: 1, flexDirection: 'row', alignItems: 'center', gap: 2 },
  summaryCard: { backgroundColor: palette.surface, borderColor: palette.border, borderWidth: 1, borderRadius: 18, padding: 18, marginTop: 16 },
  summaryTitle: { color: palette.text, fontSize: 17, fontWeight: '700', marginBottom: 8 },
  calories: { color: palette.orange, fontSize: 24, fontWeight: '700', marginBottom: 5 },
  macros: { color: palette.muted, fontSize: 14, lineHeight: 21 },
  empty: { color: palette.muted, fontSize: 14, paddingVertical: 4 },
  exercise: { borderTopWidth: 1, borderTopColor: palette.border, paddingVertical: 8, gap: 2 },
  exerciseName: { color: palette.text, fontSize: 15, fontWeight: '600' },
  performedLabel: { color: palette.green, fontSize: 13, fontWeight: '700', marginBottom: 6 },
  editText: { color: '#bfdbfe', fontSize: 14, fontWeight: '600', paddingVertical: 8 },
  add: { minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: palette.blue, marginTop: 12 },
  addText: { color: '#fff', fontWeight: '700' },
  entries: { marginTop: 16 },
  choiceOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 18, backgroundColor: '#000000aa' },
  choicePanel: { width: '100%', maxWidth: 400, borderRadius: 20, padding: 18, gap: 10, backgroundColor: palette.surface },
  choiceTitle: { color: palette.text, fontSize: 20, fontWeight: '700' },
  choiceDate: { color: palette.muted, fontSize: 14, marginBottom: 4 },
  choiceButton: { minHeight: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: palette.blue },
  cancel: { minHeight: 42, alignItems: 'center', justifyContent: 'center' },
  cancelText: { color: palette.muted, fontWeight: '600' },
});
