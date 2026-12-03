import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { CustomProduct, Macros } from '@/domain/types';
import { palette } from '@/shared/theme/palette';
import { useAppStore } from '@/state/app-store';

const fields: [keyof Macros, string][] = [
  ['calories', 'Калории, ккал'], ['protein', 'Белки, г'], ['fat', 'Жиры, г'], ['carbs', 'Углеводы, г'],
];

function showMacros(macros: Macros): string {
  return `${macros.calories} ккал · Б ${macros.protein} · Ж ${macros.fat} · У ${macros.carbs} на 100 г`;
}

type Props = { onClose: () => void };

export function CustomProductsManager({ onClose }: Props) {
  const { customProducts, addCustomProduct, updateCustomProduct, removeCustomProduct } = useAppStore();
  const [editing, setEditing] = useState<CustomProduct | null>(null);
  const [name, setName] = useState('');
  const [values, setValues] = useState<Record<keyof Macros, string>>({ calories: '', protein: '', fat: '', carbs: '' });
  const [invalid, setInvalid] = useState(false);

  const startNew = () => {
    setEditing(null);
    setName('');
    setValues({ calories: '', protein: '', fat: '', carbs: '' });
    setInvalid(false);
  };

  const startEdit = (item: CustomProduct) => {
    setEditing(item);
    setName(item.name);
    setValues({
      calories: String(item.per100g.calories), protein: String(item.per100g.protein),
      fat: String(item.per100g.fat), carbs: String(item.per100g.carbs),
    });
    setInvalid(false);
  };

  const save = () => {
    const macros = Object.fromEntries(fields.map(([key]) => [key, Number(values[key].replace(',', '.'))])) as Macros;
    const valid = name.trim().length > 0 && fields.every(([key]) =>
      values[key].trim() !== '' && Number.isFinite(macros[key]) && macros[key] >= 0);
    if (!valid) {
      setInvalid(true);
      return;
    }
    const product = { name: name.trim(), category: 'Мои продукты' as const, per100g: macros };
    if (editing) updateCustomProduct(editing.id, product);
    else addCustomProduct(product);
    startNew();
  };

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
      {customProducts.map((item) => (
        <View key={item.id} style={styles.item}>
          <View style={styles.itemInfo}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.hint}>{showMacros(item.per100g)}</Text>
          </View>
          <Pressable onPress={() => startEdit(item)} accessibilityRole="button" accessibilityLabel={`Изменить ${item.name}`}>
            <Text style={styles.action}>Изм.</Text>
          </Pressable>
          <Pressable onPress={() => removeCustomProduct(item.id)} accessibilityRole="button" accessibilityLabel={`Удалить ${item.name}`}>
            <Text style={styles.remove}>×</Text>
          </Pressable>
        </View>
      ))}
      {customProducts.length === 0 && <Text style={styles.hint}>Пока нет своих продуктов.</Text>}

      <Text style={styles.title}>{editing ? 'Изменить продукт' : 'Добавить продукт'}</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        maxLength={100}
        placeholder="Название продукта"
        placeholderTextColor={palette.muted}
        accessibilityLabel="Название своего продукта"
      />
      <Text style={styles.hint}>Введи значения с этикетки на 100 г.</Text>
      <View style={styles.grid}>
        {fields.map(([key, label]) => (
          <View key={key} style={styles.field}>
            <Text style={styles.label}>{label}</Text>
            <TextInput
              style={styles.input}
              value={values[key]}
              onChangeText={(text) => {
                if (/^\d*(?:[.,]\d{0,2})?$/.test(text)) setValues((current) => ({ ...current, [key]: text }));
              }}
              keyboardType="decimal-pad"
              maxLength={10}
              accessibilityLabel={label}
            />
          </View>
        ))}
      </View>
      {invalid && <Text style={styles.error}>Укажи название и неотрицательные значения КБЖУ.</Text>}
      <View style={styles.buttons}>
        <Pressable style={styles.primary} onPress={save} accessibilityRole="button">
          <Text style={styles.primaryText}>{editing ? 'Сохранить изменения' : 'Сохранить в каталог'}</Text>
        </Pressable>
        <Pressable style={styles.secondary} onPress={onClose} accessibilityRole="button">
          <Text style={styles.secondaryText}>Готово</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 9, paddingBottom: 8 },
  hint: { color: palette.muted, fontSize: 12, lineHeight: 17 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 12, backgroundColor: palette.surfaceRaised, padding: 10 },
  itemInfo: { flex: 1, gap: 3 },
  name: { color: palette.text, fontSize: 14, fontWeight: '700' },
  action: { color: '#bfdbfe', fontSize: 13, padding: 3 },
  remove: { color: palette.muted, fontSize: 22, paddingHorizontal: 3 },
  title: { color: palette.text, fontSize: 17, fontWeight: '700', marginTop: 4 },
  input: { minHeight: 42, borderRadius: 10, paddingHorizontal: 10, color: palette.text, backgroundColor: palette.surfaceRaised },
  label: { color: palette.muted, fontSize: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  field: { flexBasis: '46%', flexGrow: 1, gap: 5 },
  error: { color: '#fb7185', fontSize: 12 },
  buttons: { flexDirection: 'row', gap: 8 },
  primary: { flex: 1, minHeight: 46, borderRadius: 12, backgroundColor: palette.blue, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  primaryText: { color: '#fff', fontWeight: '700', textAlign: 'center' },
  secondary: { minHeight: 46, borderRadius: 12, backgroundColor: palette.surfaceRaised, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 15 },
  secondaryText: { color: palette.text, fontWeight: '700' },
});
