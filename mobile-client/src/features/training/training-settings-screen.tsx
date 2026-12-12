import { useState } from 'react';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DAY_TYPE_LABELS } from '@/domain/nutrition';
import { WEEKDAYS } from '@/domain/training-plan';
import type { Weekday } from '@/domain/types';
import { palette } from '@/shared/theme/palette';
import { Screen } from '@/shared/ui/screen';
import { useAppStore } from '@/state/app-store';
import { workoutStyles } from './workout-modal';
import { WorkoutProgramModal } from './workout-program-modal';

export default function TrainingSettingsScreen() {
  const { today, dayTypes, todayTraining, trainingWeekdays, workoutPrograms, setDayType, toggleTrainingWeekday, setWorkoutProgram } = useAppStore();
  const todayDate = new Date(`${today}T12:00:00`);
  const [selectedDay, setSelectedDay] = useState<Weekday>(todayDate.getDay() as Weekday);
  const [editing, setEditing] = useState(false);
  const day = WEEKDAYS.find(({ day }) => day === selectedDay);
  const program = workoutPrograms[selectedDay];
  const todayOverride = dayTypes[today] ?? null;

  return (
    <>
      <Screen title="Настройки тренировок" rightAction={
        <Link href="/training" dismissTo asChild>
          <Pressable style={workoutStyles.action} accessibilityRole="link" accessibilityLabel="Назад к тренировкам">
            <Text style={workoutStyles.actionText}>Назад</Text>
          </Pressable>
        </Link>
      }>
        <View style={styles.card}>
          <Text style={styles.title}>Недельный график</Text>
          <View style={workoutStyles.row}>
            {WEEKDAYS.map(({ day, short, label }) => {
              const checked = trainingWeekdays.includes(day);
              return (
                <Pressable key={day} onPress={() => toggleTrainingWeekday(day)} accessibilityRole="checkbox"
                  accessibilityLabel={label} accessibilityState={{ checked }} style={[styles.option, checked && styles.selected]}>
                  <Text style={styles.optionText}>{short}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={workoutStyles.caption}>{trainingWeekdays.length ? `Тренировок в неделю: ${trainingWeekdays.length}.` : 'Тренировочные дни пока не выбраны.'} Нажми на день, чтобы изменить график.</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.title}>Сегодня, {todayDate.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}</Text>
          <Text style={workoutStyles.caption}>По графику · {DAY_TYPE_LABELS[todayTraining.scheduledDayType]}</Text>
          <View style={workoutStyles.row}>
            {([[null, 'По графику'], ['training', 'Тренировочный'], ['rest', 'Отдых']] as const).map(([value, label]) => (
              <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected: todayOverride === value }}
                onPress={() => setDayType(today, value)} style={[styles.option, todayOverride === value && styles.selected]}>
                <Text style={styles.optionText}>{label}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={workoutStyles.caption}>Ручной выбор действует только на эту дату.</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.title}>Программа по дням</Text>
          <View style={workoutStyles.row}>
            {WEEKDAYS.map(({ day, short, label }) => (
              <Pressable key={day} onPress={() => setSelectedDay(day)} accessibilityRole="button"
                accessibilityLabel={`Программа на день недели: ${label}`} accessibilityState={{ selected: selectedDay === day }}
                style={[styles.option, selectedDay === day && styles.selected]}>
                <Text style={styles.optionText}>{short}</Text>
              </Pressable>
            ))}
          </View>
          {!!program?.title && <Text style={styles.title}>{program.title}</Text>}
          {program?.exercises.length ? program.exercises.map(({ id, name, sets, reps, note }) => (
            <View key={id} style={styles.exercise}>
              <Text style={styles.optionText}>{name}</Text>
              <Text style={workoutStyles.caption}>{sets} × {reps}{note && ` (${note})`}</Text>
            </View>
          )) : <Text style={workoutStyles.caption}>На этот день пока нет упражнений.</Text>}
          <Pressable style={[workoutStyles.action, workoutStyles.primary]} accessibilityRole="button" onPress={() => setEditing(true)}>
            <Text style={workoutStyles.actionText}>{program ? 'Изменить программу' : 'Создать программу'}</Text>
          </Pressable>
        </View>
      </Screen>
      {editing && <WorkoutProgramModal dayLabel={day?.label ?? ''} initial={program} onClose={() => setEditing(false)}
        onSave={(updated) => { setWorkoutProgram(selectedDay, updated); setEditing(false); }} />}
    </>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: palette.surface, borderRadius: 18, borderColor: palette.border, borderWidth: 1, padding: 14, marginBottom: 12, gap: 10 },
  title: { color: palette.text, fontSize: 18, fontWeight: '700' },
  option: { minWidth: 42, minHeight: 46, paddingHorizontal: 10, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: palette.surfaceRaised, borderWidth: 1, borderColor: palette.border },
  selected: { backgroundColor: palette.accentSoft, borderColor: palette.accent },
  optionText: { color: palette.text, fontSize: 14, fontWeight: '600' },
  exercise: { borderTopWidth: 1, borderTopColor: palette.border, paddingTop: 8, gap: 2 },
});
