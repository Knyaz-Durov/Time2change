import { useMemo, useState } from 'react';
import { FlatList, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { DishInput, Macros } from '@/domain/types';
import { palette } from '@/shared/theme/palette';
import { portionMacros, productCategories, products, type Product, type ProductCategory } from '../products';

type Props = { onSubmit: (dish: DishInput) => void };

function normalize(value: string): string {
  return value.toLowerCase().replace(/ё/g, 'е').replace(/\./g, ',').trim();
}

function formatMacros(macros: Macros): string {
  return `${macros.calories} ккал · Б ${macros.protein} · Ж ${macros.fat} · У ${macros.carbs}`;
}

export function ProductPicker({ onSubmit }: Props) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ProductCategory | null>(null);
  const [selected, setSelected] = useState<Product | null>(null);
  const [grams, setGrams] = useState('100');
  const filtered = useMemo(() => {
    const words = normalize(search).split(/\s+/).filter(Boolean);
    return products.filter((item) => {
      const name = normalize(`${item.name} ${item.category}`);
      return (!category || category === item.category) && words.every((word) => name.includes(word));
    });
  }, [category, search]);

  if (selected) {
    const weight = Number(grams);
    const portion = portionMacros(selected.per100g, weight);
    return (
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.details}>
        <Pressable onPress={() => setSelected(null)} accessibilityRole="button">
          <Text style={styles.back}>‹ К каталогу</Text>
        </Pressable>
        <Text style={styles.name}>{selected.name}</Text>
        <Text style={styles.meta}>На 100 г · {formatMacros(selected.per100g)}</Text>
        <Text style={styles.meta}>Вес съедобной части, г</Text>
        <TextInput
          style={styles.input}
          value={grams}
          onChangeText={(value) => {
            if (/^\d*$/.test(value)) setGrams(value);
          }}
          maxLength={4}
          keyboardType="number-pad"
          accessibilityLabel="Вес порции в граммах"
        />
        <Text style={styles.portion}>{portion ? formatMacros(portion) : 'Укажи вес от 1 до 3000 г'}</Text>
        <Pressable
          style={[styles.primary, !portion && styles.disabled]}
          accessibilityRole="button"
          disabled={!portion}
          onPress={() => {
            if (portion) onSubmit({ name: `${selected.name} · ${weight} г`, ...portion });
          }}>
          <Text style={styles.primaryText}>Добавить в дневник</Text>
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
      <Text style={styles.meta}>Примерное КБЖУ на 100 г. Для точного учёта используй данные с упаковки.</Text>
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
  input: { minHeight: 46, borderRadius: 12, paddingHorizontal: 12, color: palette.text, backgroundColor: palette.surfaceRaised },
  filters: { gap: 6 },
  chip: { borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: palette.surfaceRaised },
  chipActive: { backgroundColor: '#263f66' },
  chipText: { color: palette.text, fontSize: 13 },
  list: { gap: 6, paddingBottom: 6 },
  item: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, backgroundColor: palette.surfaceRaised, padding: 12, gap: 10 },
  itemInfo: { flex: 1, gap: 4 },
  name: { color: palette.text, fontSize: 15, fontWeight: '700' },
  meta: { color: palette.muted, fontSize: 12, lineHeight: 17 },
  chevron: { color: palette.muted, fontSize: 23 },
  details: { gap: 10, paddingBottom: 4 },
  back: { color: '#bfdbfe', fontSize: 15, paddingVertical: 4 },
  portion: { color: palette.text, fontSize: 15, paddingVertical: 4 },
  primary: { minHeight: 48, borderRadius: 14, backgroundColor: palette.blue, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.45 },
  primaryText: { color: '#fff', fontWeight: '700' },
  empty: { color: palette.muted, textAlign: 'center', paddingVertical: 20 },
});
