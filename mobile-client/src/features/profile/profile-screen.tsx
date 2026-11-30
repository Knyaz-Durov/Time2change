import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Screen } from '@/shared/ui/screen';
import { palette } from '@/shared/theme/palette';
import { useAppStore } from '@/state/app-store';
import { calculateGoals, DAY_TYPE_LABELS } from '@/domain/nutrition';
import { isValidProfile } from '@/domain/profile';
import type { UserProfile } from '@/domain/types';

export default function ProfileScreen() {
  const { today, todayDishes, totals, profile, updateProfile, dayTypes, setDayType } = useAppStore();
  const [draft, setDraft] = useState<UserProfile>(profile);
  const currentDayType = dayTypes[today] ?? 'rest';
  const change = (key: 'height' | 'weight' | 'age', value: string) => {
    setDraft((current) => ({ ...current, [key]: Number(value.replace(/\D/g, '')) || 0 }));
  };
  const save = () => {
    if (isValidProfile(draft)) {
      updateProfile(draft);
    }
  };

  return (
    <Screen title="Профиль">
      <Text style={styles.heading}>Ваши данные</Text>
      <Text style={styles.caption}>Нужны для примерного расчёта дневной нормы</Text>
      <View style={styles.card}>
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
        {([['height', 'Рост', 'см'], ['weight', 'Вес', 'кг'], ['age', 'Возраст', 'лет']] as const).map(([key, label, unit]) => (
          <View key={key} style={styles.fieldRow}>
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
      <Text style={styles.sectionTitle}>Цель</Text>
      <View style={styles.card}>
        {([['lose', 'Сушка', 'до −12%'], ['maintain', 'Поддержание веса', ''], ['gain', 'Набор массы', 'до +8%']] as const).map(([value, label, hint]) => (
          <Pressable key={value} onPress={() => {
            const next = { ...draft, goal: value };
            setDraft(next);
            updateProfile(next);
          }} style={styles.goalOption}>
            <View style={[styles.radio, draft.goal === value && styles.radioSelected]} />
            <Text style={styles.goalLabel}>{label}</Text>
            {!!hint && <Text style={styles.goalHint}>{hint}</Text>}
          </Pressable>
        ))}
      </View>
      <Text style={styles.sectionTitle}>Сегодня, {new Date(`${today}T12:00:00`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Тип дня</Text>
        <View style={styles.options}>
          {([['training', 'Тренировочный'], ['rest', 'Отдых']] as const).map(([value, label]) => (
            <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: currentDayType === value }} onPress={() => setDayType(today, value)} style={[styles.option, currentDayType === value && styles.optionSelected]}>
              <Text style={[styles.optionText, currentDayType === value && styles.optionTextSelected]}>{label}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.caption}>Выбор сохраняется отдельно для каждого дня.</Text>
      </View>
      <Text style={styles.sectionTitle}>Цели КБЖУ</Text>
      {profile.age < 18 ? (
        <Text style={styles.caption}>Автоматический расчёт целей доступен с 18 лет.</Text>
      ) : (
        <>
          {(['training', 'rest'] as const).map((type) => {
            const goals = calculateGoals(profile, type);
            return goals && (
              <View key={type} style={[styles.card, type === currentDayType && styles.activeGoal]}>
                <Text style={styles.label}>{DAY_TYPE_LABELS[type]}{type === currentDayType && ' · сегодня'}</Text>
                <Text style={styles.goals}>{goals.calories} ккал</Text>
                <Text style={styles.summary}>Белок {goals.protein} г · Жиры {goals.fat} г · Углеводы {goals.carbs} г</Text>
              </View>
            );
          })}
          <Text style={styles.caption}>Ориентир по формуле Миффлина — Сан Жеора с поправкой на тип дня и выбранную цель.</Text>
        </>
      )}
      <Text style={styles.sectionTitle}>Сегодня</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Добавлено блюд: {todayDishes.length}</Text>
        <Text style={styles.summary}>Калории {totals.calories} · Б {totals.protein} г · Ж {totals.fat} г · У {totals.carbs} г</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { color: palette.text, fontSize: 28, fontWeight: '700' },
  caption: { color: palette.muted, fontSize: 13, lineHeight: 19, marginTop: 5, marginBottom: 14 },
  sectionTitle: { color: palette.text, fontSize: 19, fontWeight: '700', marginTop: 12, marginBottom: 10 },
  card: { backgroundColor: palette.surface, borderColor: palette.border, borderWidth: 1, borderRadius: 18, padding: 16, marginBottom: 8 },
  activeGoal: { borderColor: palette.blue },
  fieldRow: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: palette.border },
  options: { flexDirection: 'row', gap: 8, marginTop: 10, marginBottom: 6 },
  option: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 18, backgroundColor: palette.surfaceRaised },
  optionSelected: { backgroundColor: '#263f66' },
  optionText: { color: palette.muted, fontSize: 14 },
  optionTextSelected: { color: '#bfdbfe', fontWeight: '700' },
  goalOption: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10 },
  radio: { width: 18, height: 18, borderRadius: 9, borderColor: palette.muted, borderWidth: 1.5 },
  radioSelected: { backgroundColor: palette.blue, borderColor: palette.blue },
  goalLabel: { color: palette.text, fontSize: 15, flex: 1 },
  goalHint: { color: palette.muted, fontSize: 12 },
  label: { color: palette.muted, fontSize: 15 },
  valueInput: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { color: palette.text, fontSize: 17, fontWeight: '700', textAlign: 'right', minWidth: 65, paddingVertical: 8 },
  unit: { color: palette.muted, width: 28, fontSize: 14 },
  goals: { color: palette.orange, fontSize: 20, fontWeight: '700', marginBottom: 8 },
  summary: { color: palette.text, fontSize: 14, lineHeight: 22 },
});
