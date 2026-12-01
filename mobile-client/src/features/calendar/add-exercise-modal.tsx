import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { isExerciseInput } from '@/domain/exercises';
import { plannedExerciseNames } from '@/domain/training-plan';
import { palette } from '@/shared/theme/palette';
import { useAppStore } from '@/state/app-store';

const commonExercises = ['Жим штанги лёжа', 'Приседания', 'Становая тяга', 'Подтягивания', 'Отжимания'];

const normalizeName = (name: string) => name.trim().toLowerCase().replace(/ё/g, 'е');
const fields = [
  { key: 'sets', label: 'Подходы', placeholder: '3', keyboardType: 'number-pad', pattern: /^\d*$/ },
  { key: 'reps', label: 'Повторения', placeholder: '8', keyboardType: 'number-pad', pattern: /^\d*$/ },
  { key: 'weight', label: 'Вес, кг', placeholder: '—', keyboardType: 'decimal-pad', pattern: /^[0-9]*([.,][0-9]*)?$/ },
] as const;

type Props = { date: string; onClose: () => void };

export function AddExerciseModal({ date, onClose }: Props) {
  const { addExercise, workoutPrograms } = useAppStore();
  const [name, setName] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [amounts, setAmounts] = useState({ sets: '', reps: '', weight: '' });
  const query = normalizeName(name);
  const suggestions = [...new Set([...commonExercises, ...plannedExerciseNames(workoutPrograms)])];
  const visibleSuggestions = showAll ? suggestions : suggestions.filter((item) => normalizeName(item).includes(query)).slice(0, 5);
  const exercise = {
    name: name.trim(),
    sets: Number(amounts.sets),
    reps: Number(amounts.reps),
    weight: amounts.weight === '' ? null : Number(amounts.weight.replace(',', '.')),
  };
  const canSubmit = isExerciseInput(exercise);
  const submit = () => {
    if (!canSubmit) return;
    addExercise(date, exercise);
    onClose();
  };

  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessible={false} />
        <View style={styles.panel} accessibilityViewIsModal>
          <View style={styles.header}>
            <View style={styles.heading}>
              <Text style={styles.title}>Добавить упражнение</Text>
              <Text style={styles.label}>
                {new Date(`${date}T12:00:00`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}
              </Text>
            </View>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Закрыть" hitSlop={8}>
              <Text style={styles.close}>✕</Text>
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.form}>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={(text) => { setName(text); setShowAll(false); }}
              maxLength={160}
              placeholder="Название упражнения"
              placeholderTextColor={palette.muted}
              accessibilityLabel="Название упражнения"
            />
            {visibleSuggestions.length > 0 && (
              <View style={styles.suggestions}>
                {visibleSuggestions.map((suggestion) => (
                  <Pressable
                    key={suggestion}
                    style={[styles.suggestion, name === suggestion && styles.selected]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: name === suggestion }}
                    onPress={() => { setName(suggestion); setShowAll(false); }}>
                    <Text style={styles.suggestionText}>{suggestion}</Text>
                  </Pressable>
                ))}
              </View>
            )}
            <Pressable style={styles.catalogToggle} onPress={() => setShowAll((current) => !current)}
              accessibilityRole="button" accessibilityState={{ expanded: showAll }}>
              <Text style={styles.catalogToggleText}>{showAll ? 'Свернуть подсказки' : 'Все подсказки'}</Text>
            </Pressable>
            <View style={styles.fields}>
              {fields.map(({ key, label, placeholder, keyboardType, pattern }) => (
                <View key={key} style={styles.field}>
                  <Text style={styles.label}>{label}</Text>
                  <TextInput
                    style={styles.input}
                    value={amounts[key]}
                    onChangeText={(value) => {
                      if (pattern.test(value)) setAmounts((current) => ({ ...current, [key]: value }));
                    }}
                    keyboardType={keyboardType}
                    maxLength={10}
                    placeholder={placeholder}
                    placeholderTextColor={palette.muted}
                    accessibilityLabel={key === 'weight' ? 'Вес в килограммах, необязательно' : label}
                  />
                </View>
              ))}
            </View>
            <Text style={styles.label}>Для упражнения с собственным весом оставь поле веса пустым.</Text>
            <Pressable
              style={[styles.save, !canSubmit && styles.disabled]}
              disabled={!canSubmit}
              accessibilityRole="button"
              onPress={submit}>
              <Text style={styles.saveText}>Сохранить</Text>
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', padding: 16, backgroundColor: '#000000aa' },
  panel: { backgroundColor: palette.surface, borderRadius: 22, padding: 18, width: '100%', maxWidth: 470, maxHeight: '92%', alignSelf: 'center', gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  heading: { flex: 1, gap: 3 },
  title: { color: palette.text, fontSize: 21, fontWeight: '700' },
  close: { color: palette.muted, fontSize: 22, padding: 4 },
  form: { gap: 10, paddingBottom: 4 },
  input: { minHeight: 46, borderRadius: 12, paddingHorizontal: 12, color: palette.text, backgroundColor: palette.surfaceRaised },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  suggestion: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: palette.surfaceRaised },
  selected: { backgroundColor: '#263f66' },
  suggestionText: { color: palette.text, fontSize: 13 },
  catalogToggle: { alignSelf: 'flex-start', paddingVertical: 6 },
  catalogToggleText: { color: '#bfdbfe', fontSize: 14, fontWeight: '600' },
  fields: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  field: { flexBasis: 85, flexGrow: 1, gap: 4 },
  label: { color: palette.muted, fontSize: 13 },
  save: { minHeight: 46, backgroundColor: palette.blue, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.45 },
  saveText: { color: '#fff', fontWeight: '700' },
});
