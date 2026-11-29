import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { palette } from '@/constants/app-theme';
import { useDishes, type UserProfile } from '@/state/dishes';

export default function ProfileScreen() {
  const { dishes, totals, profile, updateProfile, goals } = useDishes();
  const [draft, setDraft] = useState<UserProfile>(profile);
  const change = (key: 'height' | 'weight' | 'age', value: string) => {
    setDraft((current) => ({ ...current, [key]: Number(value.replace(/\D/g, '')) || 0 }));
  };
  const save = () => {
    if (draft.height >= 100 && draft.height <= 250 && draft.weight >= 30 && draft.weight <= 300 && draft.age >= 14 && draft.age <= 100) {
      updateProfile(draft);
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}><Text style={styles.headerText}>Профиль</Text></View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.container}>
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
            <Text style={styles.caption}>Цель рассчитывается ориентировочно по формуле Mifflin–St Jeor с низкой активностью.</Text>
          </View>
          <Text style={styles.sectionTitle}>Цель</Text>
          <View style={styles.card}>
            {([['lose', 'Сушка', '−400 ккал'], ['maintain', 'Поддержание веса', 'без изменения'], ['gain', 'Набор массы', '+250 ккал']] as const).map(([value, label, hint]) => (
              <Pressable key={value} onPress={() => {
                const next = { ...draft, goal: value };
                setDraft(next);
                updateProfile(next);
              }} style={styles.goalOption}>
                <View style={[styles.radio, draft.goal === value && styles.radioSelected]} />
                <Text style={styles.goalLabel}>{label}</Text>
                <Text style={styles.goalHint}>{hint}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.sectionTitle}>Дневная цель</Text>
          <View style={styles.card}>
            <Text style={styles.goals}>Калории  {goals.calories} ккал</Text>
            <Text style={styles.summary}>Белок {goals.protein} г  ·  Жиры {goals.fat} г  ·  Углеводы {goals.carbs} г</Text>
          </View>
          <Text style={styles.sectionTitle}>Сегодня</Text>
          <View style={styles.card}>
            <Text style={styles.label}>Добавлено блюд: {dishes.length}</Text>
            <Text style={styles.summary}>Калории {totals.calories} · Б {totals.protein} г · Ж {totals.fat} г · У {totals.carbs} г</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.background },
  header: { minHeight: 62, justifyContent: 'center', paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#272b33' },
  headerText: { color: palette.text, fontSize: 15, fontWeight: '600' },
  content: { padding: 14, paddingTop: 20, paddingBottom: 30 },
  container: { width: '100%', maxWidth: 430, alignSelf: 'center' },
  heading: { color: palette.text, fontSize: 28, fontWeight: '700' },
  caption: { color: palette.muted, fontSize: 13, lineHeight: 19, marginTop: 5, marginBottom: 14 },
  sectionTitle: { color: palette.text, fontSize: 19, fontWeight: '700', marginTop: 12, marginBottom: 10 },
  card: { backgroundColor: palette.surface, borderColor: palette.border, borderWidth: 1, borderRadius: 18, padding: 16, marginBottom: 8 },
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
