import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MAX_WORKOUT_SETS } from '@/domain/training-plan';
import type { WorkoutLog, WorkoutLogKey, WorkoutSetDraft } from '@/domain/types';
import { parseWorkoutSets, REP_INPUT, WEIGHT_INPUT } from '@/domain/workout-log';
import { palette } from '@/shared/theme/palette';
import { useAppStore } from '@/state/app-store';
import { WorkoutModal, workoutStyles } from './workout-modal';

type Props = {
  target: WorkoutLogKey;
  plannedSets: number;
  entry?: WorkoutLog;
  allowUnmark?: boolean;
  onClose: () => void;
};

const emptySet = (): WorkoutSetDraft => ({ reps: '', weight: '' });

export function WorkoutLogModal({ target, plannedSets, entry, allowUnmark = false, onClose }: Props) {
  const { saveWorkoutLog } = useAppStore();
  const [sets, setSets] = useState<WorkoutSetDraft[]>(() => {
    if (!entry) return Array.from({ length: plannedSets }, emptySet);
    if (entry.status === 'draft') return entry.sets;
    return entry.sets.map(({ reps, weight }) => ({ reps: String(reps), weight: weight === null ? '' : String(weight).replace('.', ',') }));
  });
  const [confirmUnmark, setConfirmUnmark] = useState(false);
  const completed = entry?.status === 'completed';
  const results = parseWorkoutSets(sets);
  const name = entry?.name ?? target.name;
  const change = (index: number, field: keyof WorkoutSetDraft, text: string) => {
    if ((field === 'reps' ? REP_INPUT : WEIGHT_INPUT).test(text)) {
      setSets((current) => current.map((set, i) => i === index ? { ...set, [field]: text } : set));
    }
  };
  const submit = (asDraft: boolean) => {
    const key = { ...target, name };
    if (asDraft) saveWorkoutLog({ ...key, status: 'draft', sets });
    else if (results) saveWorkoutLog({ ...key, status: 'completed', sets: results });
    else return;
    onClose();
  };

  return (
    <WorkoutModal title={name} onClose={onClose}
      caption={new Date(`${target.date}T12:00:00`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}>
      {sets.map(({ reps, weight }, index) => (
        <View key={index} style={styles.set}>
          <View style={styles.setHeader}>
            <Text style={styles.setTitle}>Подход {index + 1}</Text>
            {sets.length > 1 && (
              <Pressable accessibilityRole="button" accessibilityLabel={`Убрать подход ${index + 1}`}
                onPress={() => setSets((current) => current.length > 1 ? current.filter((_, i) => i !== index) : current)}>
                <Text style={workoutStyles.danger}>Убрать</Text>
              </Pressable>
            )}
          </View>
          <View style={workoutStyles.row}>
            <View style={workoutStyles.field}>
              <Text style={workoutStyles.caption}>Повторения</Text>
              <TextInput value={reps} onChangeText={(text) => change(index, 'reps', text)} keyboardType="number-pad"
                maxLength={10} style={workoutStyles.input} accessibilityLabel={`Повторения, подход ${index + 1}`} />
            </View>
            <View style={workoutStyles.field}>
              <Text style={workoutStyles.caption}>Вес, кг · необязательно</Text>
              <TextInput value={weight} onChangeText={(text) => change(index, 'weight', text)} keyboardType="decimal-pad"
                maxLength={10} style={workoutStyles.input} accessibilityLabel={`Вес в килограммах, подход ${index + 1}`} />
            </View>
          </View>
        </View>
      ))}
      {sets.length < MAX_WORKOUT_SETS && (
        <Pressable accessibilityRole="button" onPress={() => setSets((current) => current.length < MAX_WORKOUT_SETS ? [...current, emptySet()] : current)}>
          <Text style={workoutStyles.link}>Добавить подход</Text>
        </Pressable>
      )}
      {confirmUnmark ? (
        <>
          <Text style={workoutStyles.caption}>Запись исчезнет из календаря. Введённые подходы останутся в черновике.</Text>
          <Pressable style={workoutStyles.action} accessibilityRole="button" onPress={() => submit(true)}>
            <Text style={workoutStyles.danger}>Подтвердить снятие</Text>
          </Pressable>
          <Pressable style={workoutStyles.action} accessibilityRole="button" onPress={() => setConfirmUnmark(false)}>
            <Text style={workoutStyles.actionText}>Отмена</Text>
          </Pressable>
        </>
      ) : (
        <>
          <Pressable style={[workoutStyles.action, workoutStyles.primary, !results && workoutStyles.disabled]}
            disabled={!results} accessibilityRole="button" onPress={() => submit(false)}>
            <Text style={workoutStyles.actionText}>{completed ? 'Сохранить изменения' : 'Отметить выполненным'}</Text>
          </Pressable>
          {!completed && (
            <Pressable style={workoutStyles.action} accessibilityRole="button" onPress={() => submit(true)}>
              <Text style={workoutStyles.actionText}>Сохранить черновик</Text>
            </Pressable>
          )}
          {completed && allowUnmark && (
            <Pressable accessibilityRole="button" onPress={() => setConfirmUnmark(true)}>
              <Text style={workoutStyles.danger}>Снять отметку</Text>
            </Pressable>
          )}
        </>
      )}
    </WorkoutModal>
  );
}

const styles = StyleSheet.create({
  set: { borderBottomWidth: 1, borderBottomColor: palette.border, paddingBottom: 12, gap: 4 },
  setHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  setTitle: { color: palette.text, fontSize: 15, fontWeight: '600' },
});
