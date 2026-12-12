import { useMemo, useState } from 'react';
import { FlatList, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { DishInput, Macros, MeasureUnit } from '@/domain/types';
import { palette } from '@/shared/theme/palette';
import { scaleMacros } from '@/domain/nutrition';
import { useAppStore } from '@/state/app-store';
import { productCategories, products, type Product, type ProductCategory } from '../products';
import { measureLabel, measureToGrams, supportsVolumeMeasure } from '../volume';

type Props = { onSubmit: (dish: DishInput) => void };

function normalize(value: string): string {
  return value.toLowerCase().replace(/ё/g, 'е').replace(/\./g, ',').trim();
}

function formatMacros(macros: Macros): string {
  return `${macros.calories} ккал · Б ${macros.protein} · Ж ${macros.fat} · У ${macros.carbs}`;
}

export function ProductPicker({ onSubmit }: Props) {
  const { customProducts } = useAppStore();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ProductCategory | null>(null);
  const [selected, setSelected] = useState<Product | null>(null);
  const [grams, setGrams] = useState('100');
  const [unit, setUnit] = useState<MeasureUnit>('g');
  const catalog = useMemo<Product[]>(() => [...products, ...customProducts], [customProducts]);
  const filtered = useMemo(() => {
    const words = normalize(search).split(/\s+/).filter(Boolean);
    return catalog.filter((item) => {
      const name = normalize(`${item.name} ${item.category}`);
      return (!category || category === item.category) && words.every((word) => name.includes(word));
    });
  }, [catalog, category, search]);

  if (selected) {
    const quantity = Number(grams.replace(',', '.'));
    const weight = measureToGrams(selected.id, quantity, unit);
    const minimumAmount = unit === 'tbsp' || unit === 'tsp' ? 0.01 : 1;
    const validAmount = Number.isFinite(quantity) && quantity >= minimumAmount && quantity <= 3000;
    const portion = validAmount && weight !== null && weight > 0 && weight <= 5000
      ? scaleMacros(selected.per100g, weight / 100)
      : null;
    return (
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.details}>
        <Pressable onPress={() => setSelected(null)} accessibilityRole="button">
          <Text style={styles.back}>‹ К каталогу</Text>
        </Pressable>
        <Text style={styles.name}>{selected.name}</Text>
        <Text style={styles.meta}>На 100 г · {formatMacros(selected.per100g)}</Text>
        {unit === 'g' && <View style={styles.quickAmounts}>
          {[50, 100, 150, 200].map(amount => <Pressable key={amount} style={[styles.quickAmount, quantity === amount && styles.quickAmountActive]} accessibilityRole="button" accessibilityState={{ selected: quantity === amount }} onPress={() => setGrams(String(amount))}><Text style={styles.quickText}>{amount} г</Text></Pressable>)}
        </View>}
        {supportsVolumeMeasure(selected.id) && (
          <View style={styles.units}>
            {([['g', 'Граммы'], ['ml', 'Миллилитры'], ['tbsp', 'Столовые ложки'], ['tsp', 'Чайные ложки']] as const).map(([value, label]) => (
              <Pressable key={value} onPress={() => setUnit(value)} style={[styles.unit, unit === value && styles.unitActive]} accessibilityRole="button" accessibilityState={{ selected: unit === value }}>
                <Text style={styles.unitText}>{label}</Text>
              </Pressable>
            ))}
          </View>
        )}
        <Text style={styles.meta}>{unit === 'g' ? 'Вес съедобной части, г' : `Количество (${measureLabel(unit)})`}</Text>
        <TextInput
          style={styles.input}
          value={grams}
          onChangeText={(value) => {
            if ((unit === 'g' ? /^\d*$/ : /^\d*(?:[.,]\d{0,2})?$/).test(value)) setGrams(value);
          }}
          maxLength={6}
          keyboardType={unit === 'g' ? 'number-pad' : 'decimal-pad'}
          accessibilityLabel={unit === 'g' ? 'Вес порции в граммах' : `Количество продукта в ${measureLabel(unit)}`}
        />
        {portion ? <View style={styles.macroPreview}><Text style={styles.previewLabel}>В эту запись попадёт</Text><Text style={styles.previewCalories}>{portion.calories} ккал</Text><Text style={styles.previewMacros}>Белки {portion.protein} г · Жиры {portion.fat} г · Углеводы {portion.carbs} г</Text></View> : <Text style={styles.portion}>Укажи {unit === 'tbsp' || unit === 'tsp' ? 'количество больше 0' : 'количество от 1'} до 3000 {measureLabel(unit)}</Text>}
        {unit !== 'g' && weight !== null && <Text style={styles.meta}>Ориентировочная масса: {Math.round(weight * 10) / 10} г</Text>}
        <Pressable
          style={[styles.primary, !portion && styles.disabled]}
          accessibilityRole="button"
          disabled={!portion}
          onPress={() => {
            if (portion) onSubmit({ name: `${selected.name} · ${quantity} ${measureLabel(unit)}`, ...portion });
          }}>
          <Text style={styles.primaryText}>Добавить · {portion?.calories ?? 0} ккал</Text>
        </Pressable>
      </ScrollView>
    );
  }

  return (
    <View style={styles.catalog}>
      <TextInput
        style={styles.input}
        value={search}
        onChangeText={setSearch}
        placeholder="Найти продукт"
        placeholderTextColor={palette.muted}
        autoCorrect={false}
        accessibilityLabel="Поиск по каталогу"
      />
      <Text style={styles.resultHint}>Выбери продукт, чтобы указать вес порции</Text>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.filters}>
          {[null, ...productCategories].map((item) => (
            <Pressable
              key={item ?? 'all'}
              accessibilityRole="button"
              accessibilityState={{ selected: category === item }}
              style={[styles.chip, category === item && styles.chipActive]}
              onPress={() => setCategory(item)}>
              <Text style={styles.chipText}>{item ?? 'Все'}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>Продукт не найден. Можно ввести своё КБЖУ.</Text>}
        renderItem={({ item }) => (
          <Pressable style={styles.item} accessibilityRole="button" onPress={() => {
            Keyboard.dismiss();
            setGrams('100');
            setUnit('g');
            setSelected(item);
          }}>
            <View style={styles.itemInfo}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.meta}>{formatMacros(item.per100g)}</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  catalog: { flex: 1, minHeight: 0, gap: 10 },
  input: { minHeight: 48, borderRadius: 14, paddingHorizontal: 14, color: palette.text, backgroundColor: palette.surfaceRaised, borderWidth: 1, borderColor: palette.border, fontSize: 16 },
  resultHint: { color: palette.muted, fontSize: 12, marginTop: -4 },
  filters: { gap: 6 },
  chip: { borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: palette.surfaceRaised },
  chipActive: { backgroundColor: '#23364f', borderColor: palette.blue },
  chipText: { color: palette.text, fontSize: 13 },
  list: { gap: 6, paddingBottom: 6 },
  item: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border, padding: 14, gap: 10, minHeight: 66 },
  itemInfo: { flex: 1, gap: 4 },
  name: { color: palette.text, fontSize: 15, fontWeight: '700' },
  meta: { color: palette.muted, fontSize: 12, lineHeight: 17 },
  chevron: { color: palette.muted, fontSize: 23 },
  details: { gap: 10, paddingBottom: 4 },
  quickAmounts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  quickAmount: { minHeight: 42, minWidth: 64, justifyContent: 'center', alignItems: 'center', borderRadius: 12, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface },
  quickAmountActive: { borderColor: palette.blue, backgroundColor: '#23364f' },
  quickText: { color: palette.text, fontSize: 14, fontWeight: '600' },
  units: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  unit: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: palette.surfaceRaised },
  unitActive: { backgroundColor: '#23364f', borderColor: palette.blue },
  unitText: { color: palette.text, fontSize: 13 },
  back: { color: '#bfdbfe', fontSize: 15, paddingVertical: 4 },
  portion: { color: palette.orange, fontSize: 14, paddingVertical: 4 },
  macroPreview: { gap: 4, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: palette.blue, backgroundColor: '#17283e' },
  previewLabel: { color: palette.muted, fontSize: 12 },
  previewCalories: { color: palette.text, fontSize: 22, fontWeight: '700' },
  previewMacros: { color: palette.text, fontSize: 13, lineHeight: 19 },
  primary: { minHeight: 52, borderRadius: 14, backgroundColor: palette.blue, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.45 },
  primaryText: { color: '#fff', fontWeight: '700' },
  empty: { color: palette.muted, textAlign: 'center', paddingVertical: 20 },
});
