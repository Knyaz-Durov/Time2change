import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { scaleMacros } from '@/domain/nutrition';
import type { DishInput, Macros } from '@/domain/types';
import { palette } from '@/shared/theme/palette';

const fields = [
  ['calories', 'Калории, ккал'], ['protein', 'Белок, г'],
  ['fat', 'Жиры, г'], ['carbs', 'Углеводы, г'],
] as const;

type Props = { initial?: DishInput; photoLabel?: DishInput; onSubmit: (dish: DishInput) => void };

function parseAmount(text: string): number {
  return Number(text.replace(',', '.'));
}

export function DishForm({ initial, photoLabel, onSubmit }: Props) {
  const values = initial ?? photoLabel;
  const [name, setName] = useState(values?.name ?? '');
  const [basis, setBasis] = useState<'portion' | 'per100g'>(photoLabel ? 'per100g' : 'portion');
  const [portions, setPortions] = useState('1');
  const [grams, setGrams] = useState(photoLabel ? '' : '100');
  const [amounts, setAmounts] = useState<Record<keyof Macros, string>>({
    calories: values ? String(values.calories) : '',
    protein: values ? String(values.protein) : '',
    fat: values ? String(values.fat) : '',
    carbs: values ? String(values.carbs) : '',
  });
  const protein = parseAmount(amounts.protein);
  const fat = parseAmount(amounts.fat);
  const carbs = parseAmount(amounts.carbs);
  const estimatedCalories = Math.round(4 * protein + 9 * fat + 4 * carbs);
  const calories = amounts.calories ? parseAmount(amounts.calories) : estimatedCalories;
  const byWeight = basis === 'per100g';
  const quantity = Number(byWeight ? grams : portions);
  const factor = initial ? 1 : byWeight ? quantity / 100 : quantity;
  const validQuantity = !!initial || (quantity >= 1 && quantity <= (byWeight ? 3000 : 99));
  const canSubmit = name.trim().length > 0
    && validQuantity
    && (photoLabel ? Object.values(amounts).every((value) => /\d/.test(value)) : Object.values(amounts).some((value) => /\d/.test(value)))
    && [calories, protein, fat, carbs].every(Number.isFinite);
  const macros = { calories, protein, fat, carbs };
  const total = initial ? macros : scaleMacros(macros, factor);

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.fields}>
      <Text style={styles.hint}>{photoLabel
        ? 'Сверь КБЖУ на 100 г с этикеткой и укажи съеденный вес.'
        : initial
        ? 'Измени состав и количество съеденного.'
        : 'Введи значения с упаковки. Если калории оставить пустыми, рассчитаем их по БЖУ.'}</Text>
      <Text style={styles.label}>Название</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        maxLength={160}
        placeholder="Например, домашние сырники"
        placeholderTextColor={palette.muted}
        accessibilityLabel="Название продукта или блюда"
      />
      {!initial && !photoLabel && (
        <View style={styles.basis}>
          {([['portion', 'На порцию'], ['per100g', 'На 100 г']] as const).map(([value, label]) => (
            <Pressable
              key={value}
              style={[styles.option, basis === value && styles.selected]}
              accessibilityRole="button"
              accessibilityState={{ selected: basis === value }}
              onPress={() => setBasis(value)}>
              <Text style={styles.optionText}>{label}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <View style={styles.grid}>
        {fields.map(([key, label]) => (
          <View key={key} style={styles.field}>
            <Text style={styles.label}>{label}</Text>
            <TextInput
              style={styles.input}
              value={amounts[key]}
              onChangeText={(value) => {
                if (/^\d*(?:[.,]\d{0,2})?$/.test(value)) {
                  setAmounts((current) => ({ ...current, [key]: value }));
                }
              }}
              keyboardType="decimal-pad"
              maxLength={10}
              placeholder={key === 'calories' && estimatedCalories > 0 ? String(estimatedCalories) : '0'}
              placeholderTextColor={palette.muted}
              accessibilityLabel={label}
            />
          </View>
        ))}
      </View>
      {!initial && (
        <>
          <Text style={styles.label}>{byWeight ? 'Съеденный вес, г' : 'Количество порций'}</Text>
          <TextInput
            style={styles.input}
            value={byWeight ? grams : portions}
            onChangeText={(value) => {
              if (/^\d*$/.test(value)) {
                if (byWeight) setGrams(value);
                else setPortions(value);
              }
            }}
            keyboardType="number-pad"
            maxLength={byWeight ? 4 : 2}
            accessibilityLabel={byWeight ? 'Съеденный вес в граммах' : 'Количество порций'}
          />
          {!validQuantity && <Text style={styles.hint}>{byWeight ? 'Укажи от 1 до 3000 г' : 'Укажи от 1 до 99 порций'}</Text>}
          {canSubmit && <View style={styles.total}><Text style={styles.totalLabel}>В дневник добавится</Text><Text style={styles.totalValue}>{total.calories} ккал</Text><Text style={styles.totalMacros}>Б {total.protein} г · Ж {total.fat} г · У {total.carbs} г</Text></View>}
        </>
      )}
      <Pressable
        style={[styles.primary, !canSubmit && styles.disabled]}
        disabled={!canSubmit}
        accessibilityRole="button"
        onPress={() => onSubmit({ name: name.trim(), ...total })}>
        <Text style={styles.primaryText}>{initial ? 'Сохранить изменения' : 'Добавить в дневник'}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fields: { gap: 8, paddingBottom: 4 },
  hint: { color: palette.muted, fontSize: 13, lineHeight: 19, marginBottom: 6 },
  label: { color: palette.muted, fontSize: 13 },
  input: { minHeight: 48, borderRadius: 14, paddingHorizontal: 14, color: palette.text, backgroundColor: palette.surfaceRaised, borderWidth: 1, borderColor: palette.border, fontSize: 16 },
  basis: { flexDirection: 'row', gap: 6, marginTop: 4 },
  option: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: palette.surfaceRaised },
  selected: { backgroundColor: '#23364f' },
  optionText: { color: palette.text, fontSize: 13 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 6 },
  field: { flexBasis: '46%', flexGrow: 1, gap: 5 },
  total: { gap: 3, padding: 14, borderRadius: 14, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border },
  totalLabel: { color: palette.muted, fontSize: 12 },
  totalValue: { color: palette.orange, fontSize: 20, fontWeight: '700' },
  totalMacros: { color: palette.text, fontSize: 13 },
  primary: { minHeight: 48, marginTop: 8, borderRadius: 14, backgroundColor: palette.blue, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.45 },
  primaryText: { color: '#fff', fontWeight: '700' },
});
