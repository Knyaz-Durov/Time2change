import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { isWorkoutProgram, MAX_WORKOUT_SETS } from '@/domain/training-plan';
import type { PlannedExercise, PlannedWorkout } from '@/domain/types';
import { palette } from '@/shared/theme/palette';
import { WorkoutModal, workoutStyles } from './workout-modal';

type Props = { dayLabel: string; initial?: PlannedWorkout; onSave: (program: PlannedWorkout) => void; onClose: () => void };
type ExerciseDraft = Omit<PlannedExercise, 'sets'> & { sets: string };

export function WorkoutProgramModal({ dayLabel, initial, onSave, onClose }: Props) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [exercises, setExercises] = useState<ExerciseDraft[]>(() => initial?.exercises.map((exercise) => ({
    ...exercise, sets: String(exercise.sets),
  })) ?? []);
  const program: PlannedWorkout = {
    title: title.trim(),
    exercises: exercises.map(({ id, name, sets, reps, note }) => ({
      id, name: name.trim(), sets: Number(sets), reps: reps.trim().toLowerCase(),
      ...(note?.trim() ? { note: note.trim() } : {}),
    })),
  };
  const valid = isWorkoutProgram(program);
  const change = (id: string, field: 'name' | 'sets' | 'reps' | 'note', value: string) => {
    if (field === 'sets' && !/^\d*$/.test(value)) return;
    setExercises((current) => current.map((exercise) => exercise.id === id ? { ...exercise, [field]: value } : exercise));
  };
  const add = () => {
    const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setExercises((current) => [...current, { id, name: '', sets: '3', reps: '' }]);
  };
  const move = (id: string, offset: -1 | 1) => {
    setExercises((current) => {
      const index = current.findIndex((exercise) => exercise.id === id);
      const target = index + offset;
      if (index < 0 || target < 0 || target >= current.length) return current;
      const ordered = [...current];
      [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
      return ordered;
    });
  };

  return (
    <WorkoutModal title="Программа тренировок" caption={dayLabel} onClose={onClose}>
      <View style={styles.group}>
        <Text style={workoutStyles.caption}>Название или группы мышц</Text>
        <TextInput value={title} onChangeText={setTitle} maxLength={100} style={workoutStyles.input}
          placeholder="Например, грудь + плечи" placeholderTextColor={palette.muted} accessibilityLabel="Название программы" />
      </View>
      {exercises.map(({ id, name, sets, reps, note }, index) => (
        <View key={id} style={styles.exercise}>
          <TextInput value={name} onChangeText={(text) => change(id, 'name', text)} maxLength={160} style={workoutStyles.input}
            placeholder="Название упражнения" placeholderTextColor={palette.muted} accessibilityLabel={`Название упражнения ${index + 1}`} />
          <View style={workoutStyles.row}>
            <View style={workoutStyles.field}>
              <Text style={workoutStyles.caption}>Подходы (1–{MAX_WORKOUT_SETS})</Text>
              <TextInput value={sets} onChangeText={(text) => change(id, 'sets', text)} keyboardType="number-pad" maxLength={2}
                style={workoutStyles.input} accessibilityLabel={`Подходы, упражнение ${index + 1}`} />
            </View>
            <View style={workoutStyles.field}>
              <Text style={workoutStyles.caption}>Повторения</Text>
              <TextInput value={reps} onChangeText={(text) => change(id, 'reps', text)} maxLength={25}
                style={workoutStyles.input} placeholder="8, 8–12 или максимум" placeholderTextColor={palette.muted}
                accessibilityLabel={`Повторения, упражнение ${index + 1}`} />
            </View>
          </View>
          <View style={styles.group}>
            <Text style={workoutStyles.caption}>Примечание · необязательно</Text>
            <TextInput value={note ?? ''} onChangeText={(text) => change(id, 'note', text)} maxLength={160}
              style={workoutStyles.input} placeholder="Например, 2 повтора в запасе" placeholderTextColor={palette.muted}
              accessibilityLabel={`Примечание, упражнение ${index + 1}`} />
          </View>
          <View style={workoutStyles.row}>
            {index > 0 && (
              <Pressable accessibilityRole="button" accessibilityLabel={`Переместить упражнение ${index + 1} вверх`}
                onPress={() => move(id, -1)}>
                <Text style={workoutStyles.link}>↑ Вверх</Text>
              </Pressable>
            )}
            {index + 1 < exercises.length && (
              <Pressable accessibilityRole="button" accessibilityLabel={`Переместить упражнение ${index + 1} вниз`}
                onPress={() => move(id, 1)}>
                <Text style={workoutStyles.link}>↓ Вниз</Text>
              </Pressable>
            )}
            <Pressable accessibilityRole="button" accessibilityLabel={`Убрать упражнение ${index + 1} из программы`}
              onPress={() => setExercises((current) => current.filter((exercise) => exercise.id !== id))}>
              <Text style={workoutStyles.danger}>Убрать из программы</Text>
            </Pressable>
          </View>
        </View>
      ))}
      <Pressable style={workoutStyles.action} accessibilityRole="button" onPress={add}>
        <Text style={workoutStyles.actionText}>Добавить упражнение</Text>
      </Pressable>
      {!valid && <Text style={workoutStyles.caption}>Укажи название программы и заполни данные каждого упражнения.</Text>}
      <Pressable style={[workoutStyles.action, workoutStyles.primary, !valid && workoutStyles.disabled]}
        accessibilityRole="button" disabled={!valid} onPress={() => { if (valid) onSave(program); }}>
        <Text style={workoutStyles.actionText}>Сохранить программу</Text>
      </Pressable>
    </WorkoutModal>
  );
}

const styles = StyleSheet.create({
  group: { gap: 4 },
  exercise: { gap: 8, borderTopWidth: 1, borderTopColor: palette.border, paddingTop: 12 },
});
