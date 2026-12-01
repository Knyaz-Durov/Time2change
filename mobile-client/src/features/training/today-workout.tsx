import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DAY_TYPE_LABELS } from '@/domain/nutrition';
import type { WorkoutLogKey } from '@/domain/types';
import { palette } from '@/shared/theme/palette';
import { useAppStore } from '@/state/app-store';
import { WorkoutLogModal } from './workout-log-modal';
import { workoutStyles } from './workout-modal';

export function TodayWorkout() {
  const { today, dayTypes, todayTraining, workoutLogs } = useAppStore();
  const { dayType, workout } = todayTraining;
  const [editor, setEditor] = useState<(WorkoutLogKey & { plannedSets: number }) | null>(null);
  const exercises = workout?.exercises ?? [];
  const todayLogs = new Map(workoutLogs.filter(({ date }) => date === today).map((entry) => [entry.exerciseId, entry]));
  const completed = exercises.filter(({ id }) => todayLogs.get(id)?.status === 'completed').length;
  const activeLog = editor && workoutLogs.find(({ date, exerciseId }) => date === editor.date && exerciseId === editor.exerciseId);

  return (
    <>
      <View style={styles.plan}>
        <Text style={workoutStyles.caption}>Сегодня{dayTypes[today] && ' · вручную'}</Text>
        <Text style={styles.title} accessibilityRole="header">{DAY_TYPE_LABELS[dayType]}</Text>
        {!!workout?.title && <Text style={styles.muscles}>{workout.title}</Text>}
        {dayType === 'training' && (
          exercises.length ? (
            <>
              <Text style={styles.progress}>Выполнено {completed} из {exercises.length}</Text>
              {exercises.map(({ id, name, sets, reps, note }) => {
                const status = todayLogs.get(id)?.status;
                return (
                  <View key={id} style={styles.exercise}>
                    <Text style={styles.exerciseName}>{name}</Text>
                    <Text style={workoutStyles.caption}>{sets} × {reps}{note && ` (${note})`}</Text>
                    {status === 'completed' && <Text style={styles.completed}>✓ Выполнено</Text>}
                    <Pressable accessibilityRole="button" accessibilityHint={name}
                      onPress={() => setEditor({ date: today, exerciseId: id, name, plannedSets: sets })}>
                      <Text style={workoutStyles.link}>
                        {status === 'completed' ? 'Изменить результат' : status === 'draft' ? 'Открыть черновик' : 'Записать подходы'}
                      </Text>
                    </Pressable>
                  </View>
                );
              })}
            </>
          ) : <Text style={workoutStyles.caption}>На этот день нет запланированных упражнений.</Text>
        )}
      </View>
      {editor && (
        <WorkoutLogModal target={{ date: editor.date, exerciseId: editor.exerciseId, name: editor.name }}
          plannedSets={editor.plannedSets} entry={activeLog ?? undefined} allowUnmark onClose={() => setEditor(null)} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  plan: { backgroundColor: palette.surface, borderColor: palette.border, borderWidth: 1, borderRadius: 18, padding: 16, gap: 8 },
  title: { color: palette.text, fontSize: 20, fontWeight: '700' },
  muscles: { color: palette.text, fontSize: 16, fontWeight: '600' },
  progress: { color: palette.muted, fontSize: 14, marginBottom: 4 },
  exercise: { borderTopWidth: 1, borderTopColor: palette.border, paddingTop: 8, gap: 2 },
  exerciseName: { color: palette.text, fontSize: 15, fontWeight: '600' },
  completed: { color: palette.green, fontSize: 14, fontWeight: '600' },
});
