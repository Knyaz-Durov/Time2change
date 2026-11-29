import { useState } from 'react';
import {
  KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView,
  StyleSheet, Text, TextInput, View,
} from 'react-native';
import { palette } from '@/constants/app-theme';
import { useDishes } from '@/state/dishes';

type Props = { visible: boolean; onClose: () => void };
type NumberField = 'calories' | 'protein' | 'fat' | 'carbs';

const fields: { key: NumberField; label: string; maxLength: number }[] = [
  { key: 'calories', label: 'Калории', maxLength: 4 },
  { key: 'protein', label: 'Белок', maxLength: 3 },
  { key: 'fat', label: 'Жиры', maxLength: 3 },
  { key: 'carbs', label: 'Углеводы', maxLength: 3 },
];

export function AddDishModal({ visible, onClose }: Props) {
  const { addDish } = useDishes();
  const [name, setName] = useState('');
  const [values, setValues] = useState<Record<NumberField, string>>({
    calories: '', protein: '', fat: '', carbs: '',
  });

  const submit = () => {
    addDish({
      name: name.trim() || 'Блюдо',
      calories: Number(values.calories) || 0,
      protein: Number(values.protein) || 0,
      fat: Number(values.fat) || 0,
      carbs: Number(values.carbs) || 0,
    });
    setName('');
    setValues({ calories: '', protein: '', fat: '', carbs: '' });
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Закрыть окно" />
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={styles.panel}>
            <Text style={styles.heading}>Добавить значения</Text>
            <TextInput
              style={styles.input}
              placeholder="Название блюда"
              placeholderTextColor={palette.muted}
              value={name}
              onChangeText={setName}
              accessibilityLabel="Название блюда"
            />
            {fields.map(({ key, label, maxLength }) => (
              <TextInput
                key={key}
                style={styles.input}
                placeholder={label}
                placeholderTextColor={palette.muted}
                keyboardType="number-pad"
                value={values[key]}
                onChangeText={(text) => setValues((current) => ({
                  ...current,
                  [key]: text.replace(/\D/g, '').slice(0, maxLength),
                }))}
                accessibilityLabel={label}
              />
            ))}
            <View style={styles.actions}>
              <Pressable style={[styles.button, styles.cancel]} onPress={onClose}>
                <Text style={styles.cancelText}>Отмена</Text>
              </Pressable>
              <Pressable style={[styles.button, styles.add]} onPress={submit}>
                <Text style={styles.addText}>Добавить</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', backgroundColor: '#000000aa' },
  scrollContent: { flexGrow: 1, justifyContent: 'center', padding: 18 },
  panel: { backgroundColor: palette.surface, borderRadius: 22, padding: 20, maxWidth: 430, width: '100%', alignSelf: 'center' },
  heading: { color: palette.text, fontSize: 22, fontWeight: '700', marginBottom: 18 },
  input: {
    backgroundColor: palette.surfaceRaised,
    color: palette.text,
    borderColor: palette.border,
    borderWidth: 1,
    borderRadius: 13,
    minHeight: 48,
    paddingHorizontal: 14,
    marginBottom: 10,
    fontSize: 16,
  },
  actions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  button: { minHeight: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  cancel: { flex: 1, backgroundColor: palette.surfaceRaised },
  add: { flex: 1.3, backgroundColor: palette.blue },
  cancelText: { color: palette.text, fontSize: 15, fontWeight: '700' },
  addText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
