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
const quickFoods: { name: string; values: Record<NumberField, string> }[] = [
  { name: 'Яйцо', values: { calories: '78', protein: '6', fat: '5', carbs: '1' } },
  { name: 'Банан', values: { calories: '105', protein: '1', fat: '0', carbs: '27' } },
  { name: 'Курица', values: { calories: '165', protein: '31', fat: '4', carbs: '0' } },
];

export function AddDishModal({ visible, onClose }: Props) {
  const { addDish } = useDishes();
  const [name, setName] = useState('');
  const [values, setValues] = useState<Record<NumberField, string>>({
    calories: '', protein: '', fat: '', carbs: '',
  });
  const [portions, setPortions] = useState('1');

  const submit = () => {
    const quantity = Math.max(1, Number(portions) || 1);
    addDish({
      name: name.trim() || 'Блюдо',
      calories: (Number(values.calories) || 0) * quantity,
      protein: (Number(values.protein) || 0) * quantity,
      fat: (Number(values.fat) || 0) * quantity,
      carbs: (Number(values.carbs) || 0) * quantity,
    });
    setName('');
    setValues({ calories: '', protein: '', fat: '', carbs: '' });
    setPortions('1');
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
            <Text style={styles.helper}>Быстро добавить продукт</Text>
            <View style={styles.quickFoods}>
              {quickFoods.map((food) => (
                <Pressable key={food.name} style={styles.quickFood} onPress={() => {
                  setName(food.name);
                  setValues(food.values);
                }}>
                  <Text style={styles.quickFoodText}>{food.name}</Text>
                </Pressable>
              ))}
            </View>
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
            <View style={styles.portionsRow}>
              <Text style={styles.helper}>Количество порций</Text>
              <View style={styles.portionControls}>
                <Pressable style={styles.stepper} onPress={() => setPortions(String(Math.max(1, (Number(portions) || 1) - 1)))}><Text style={styles.stepperText}>−</Text></Pressable>
                <Text style={styles.portionCount}>{portions}</Text>
                <Pressable style={styles.stepper} onPress={() => setPortions(String(Math.min(99, (Number(portions) || 1) + 1)))}><Text style={styles.stepperText}>+</Text></Pressable>
              </View>
            </View>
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
  helper: { color: palette.muted, fontSize: 13, marginBottom: 8 },
  quickFoods: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  quickFood: { borderRadius: 20, paddingVertical: 8, paddingHorizontal: 13, backgroundColor: '#263248' },
  quickFoodText: { color: '#bfdbfe', fontSize: 13, fontWeight: '600' },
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
  portionsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  portionControls: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepper: { width: 34, height: 34, borderRadius: 17, backgroundColor: palette.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  stepperText: { color: palette.text, fontSize: 20 },
  portionCount: { color: palette.text, fontSize: 16, fontWeight: '700', minWidth: 20, textAlign: 'center' },
  button: { minHeight: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  cancel: { flex: 1, backgroundColor: palette.surfaceRaised },
  add: { flex: 1.3, backgroundColor: palette.blue },
  cancelText: { color: palette.text, fontSize: 15, fontWeight: '700' },
  addText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
