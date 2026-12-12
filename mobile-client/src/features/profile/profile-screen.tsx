import { useState } from 'react';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Screen } from '@/shared/ui/screen';
import { palette } from '@/shared/theme/palette';
import { useAppStore } from '@/state/app-store';
import { calculateGoals, DAY_TYPE_LABELS } from '@/domain/nutrition';
import { isValidProfile } from '@/domain/profile';
import type { UserProfile } from '@/domain/types';
import { workoutStyles } from '@/features/training/workout-modal';

export default function ProfileScreen() {
  const { nickname, account, profile, updateProfile, todayTraining } = useAppStore();
  const [draft, setDraft] = useState<UserProfile>(profile);
  const change = (key: 'height' | 'weight' | 'age', value: string) => {
    setDraft((current) => ({ ...current, [key]: Number(value.replace(/\D/g, '')) || 0 }));
  };
  const save = () => {
    if (isValidProfile(draft)) {
      updateProfile(draft);
    }
  };

  return (
    <Screen title="Профиль" rightAction={
      <Link href="/profile/settings" asChild>
        <Pressable style={workoutStyles.action} accessibilityRole="link">
          <Text style={workoutStyles.actionText}>Настройки</Text>
        </Pressable>
      </Link>
    }>
      <View style={styles.profileHeading}>
        <Text style={styles.nickname}>{nickname ?? account.username ?? 'Гость'}</Text>
        <Text style={styles.subtitle}>Твой план изменений</Text>
      </View>
      <View style={styles.card}>
        <View style={styles.sexRow}>
          <Text style={styles.label}>Пол</Text>
          <View style={styles.options}>
            {([['male', 'Мужской'], ['female', 'Женский']] as const).map(([value, label]) => (
              <Pressable key={value} onPress={() => {
                const next = { ...draft, sex: value };
                setDraft(next);
                updateProfile(next);
              }} style={[styles.option, draft.sex === value && styles.optionSelected]}>
                <Text style={[styles.optionText, draft.sex === value && styles.optionTextSelected]}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <View style={styles.measurements}>
          {([['height', 'Рост', 'см'], ['weight', 'Вес', 'кг'], ['age', 'Возраст', 'лет']] as const).map(([key, label, unit]) => (
            <View key={key} style={styles.measurement}>
              <Text style={styles.label}>{label}</Text>
              <View style={styles.valueInput}>
                <TextInput
                  value={draft[key] ? String(draft[key]) : ''}
                  onChangeText={(text) => change(key, text)}
                  onEndEditing={save}
                  keyboardType="number-pad"
                  maxLength={3}
                  placeholder="—"
                  placeholderTextColor={palette.muted}
                  style={styles.input}
                  accessibilityLabel={label}
                />
                <Text style={styles.unit}>{unit}</Text>
              </View>
            </View>
          ))}
        </View>
        <View style={styles.divider} />
        <View style={styles.goalCard}>
          {([['lose', 'Сушка'], ['maintain', 'Поддержание'], ['gain', 'Набор массы']] as const).map(([value, label]) => (
            <Pressable key={value} onPress={() => {
              const next = { ...draft, goal: value };
              setDraft(next);
              updateProfile(next);
            }} style={[styles.goalOption, draft.goal === value && styles.goalOptionSelected]}>
              <View style={[styles.radio, draft.goal === value && styles.radioSelected]} />
              <Text style={[styles.goalLabel, draft.goal === value && styles.goalLabelSelected]}>{label}</Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.divider} />
        {profile.age < 18 ? (
          <Text style={styles.caption}>Автоматический расчёт целей доступен с 18 лет.</Text>
        ) : (
          <View style={styles.macroGoals}>
            {(['training', 'rest'] as const).map((type) => {
              const goals = calculateGoals(profile, type);
              return goals && (
                <View key={type} style={[styles.macroCard, type === todayTraining.dayType && styles.activeGoal]}>
                  <Text style={styles.label}>{DAY_TYPE_LABELS[type]}{type === todayTraining.dayType && ' · сегодня'}</Text>
                  <Text style={styles.goals}>{goals.calories} ккал</Text>
                  <Text style={styles.summary}>Белок {goals.protein} г · Жиры {goals.fat} г · Углеводы {goals.carbs} г</Text>
                </View>
              );
            })}
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  profileHeading: { marginBottom: 14, paddingHorizontal: 4 },
  nickname: { color: palette.text, fontSize: 24, lineHeight: 30, fontWeight: '700' },
  subtitle: { color: palette.muted, fontSize: 13, marginTop: 3 },
  caption: { color: palette.muted, fontSize: 12, lineHeight: 16, marginTop: 4, marginBottom: 8 },
  card: { backgroundColor: palette.surface, borderColor: palette.border, borderWidth: 1, borderRadius: 20, paddingHorizontal: 15, paddingVertical: 14, marginBottom: 8 },
  activeGoal: { borderColor: palette.blue },
  sexRow: { minHeight: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  measurements: { flexDirection: 'row', gap: 8, marginTop: 5 },
  measurement: { flex: 1, minWidth: 0, borderRadius: 13, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surfaceRaised, paddingHorizontal: 11, paddingVertical: 9, gap: 3 },
  options: { flexDirection: 'row', gap: 5 },
  option: { paddingHorizontal: 9, paddingVertical: 6, borderRadius: 16, backgroundColor: palette.surfaceRaised },
  optionSelected: { backgroundColor: '#263f66' },
  optionText: { color: palette.muted, fontSize: 12 },
  optionTextSelected: { color: '#bfdbfe', fontWeight: '700' },
  goalCard: { flexDirection: 'column', gap: 8 },
  divider: { height: 1, backgroundColor: palette.border, marginVertical: 9 },
  goalOption: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 15, borderWidth: 1, borderColor: palette.border, borderRadius: 15, backgroundColor: palette.surface },
  goalOptionSelected: { borderColor: palette.blue, backgroundColor: '#17283e' },
  radio: { width: 18, height: 18, borderRadius: 9, borderColor: palette.muted, borderWidth: 1.5 },
  radioSelected: { backgroundColor: palette.blue, borderColor: palette.blue },
  goalLabel: { color: palette.text, fontSize: 15, flex: 1 },
  goalLabelSelected: { fontWeight: '700' },
  label: { color: palette.muted, fontSize: 12 },
  valueInput: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  input: { color: palette.text, fontSize: 16, lineHeight: 19, fontWeight: '700', minWidth: 0, paddingVertical: 1 },
  unit: { color: palette.muted, fontSize: 11 },
  macroGoals: { flexDirection: 'column', gap: 8 },
  macroCard: { width: '100%', borderWidth: 1, borderColor: palette.border, borderRadius: 15, paddingHorizontal: 15, paddingVertical: 13 },
  goals: { color: palette.green, fontSize: 20, lineHeight: 24, fontWeight: '700', marginBottom: 3 },
  summary: { color: palette.text, fontSize: 12, lineHeight: 17 },
});
