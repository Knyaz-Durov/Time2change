import { useMemo, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { DishInput, Macros } from '@/domain/types';
import { palette } from '@/shared/theme/palette';
import { products, type Product } from '../products';

type Props = { onSubmit: (dish: DishInput) => void };
type Ingredient = { key: number; product: Product; grams: string };

function parseAmount(value: string): number {
  return Number(value.replace(',', '.'));
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

function formatMacros(macros: Macros): string {
  return `${Math.round(macros.calories)} ккал · Б ${round(macros.protein)} г · Ж ${round(macros.fat)} г · У ${round(macros.carbs)} г`;
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/ё/g, 'е').trim();
}

export function RecipeBuilder({ onSubmit }: Props) {
  const [name, setName] = useState('');
  const [search, setSearch] = useState('');
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [cookedWeight, setCookedWeight] = useState('');
  const [servingWeight, setServingWeight] = useState('');
  const [nextKey, setNextKey] = useState(0);

  const matches = useMemo(() => {
    const query = normalize(search);
    const found = query
      ? products.filter((item) => normalize(`${item.name} ${item.category}`).includes(query))
      : products;
    return found.slice(0, 8);
  }, [search]);

  const validIngredients = ingredients.map((item) => ({ ...item, amount: parseAmount(item.grams) }))
    .filter((item) => Number.isFinite(item.amount) && item.amount > 0 && item.amount <= 10000);
  const totalWeight = validIngredients.reduce((sum, item) => sum + item.amount, 0);
  const total = validIngredients.reduce((sum, item) => ({
    calories: sum.calories + item.product.per100g.calories * item.amount / 100,
    protein: sum.protein + item.product.per100g.protein * item.amount / 100,
    fat: sum.fat + item.product.per100g.fat * item.amount / 100,
    carbs: sum.carbs + item.product.per100g.carbs * item.amount / 100,
  }), { calories: 0, protein: 0, fat: 0, carbs: 0 });
  const macros = {
    calories: round(total.calories),
    protein: round(total.protein),
    fat: round(total.fat),
    carbs: round(total.carbs),
  };
  const outputWeight = cookedWeight ? parseAmount(cookedWeight) : totalWeight;
  const cookedPer100g = outputWeight > 0 ? {
    calories: round(macros.calories * 100 / outputWeight),
    protein: round(macros.protein * 100 / outputWeight),
    fat: round(macros.fat * 100 / outputWeight),
    carbs: round(macros.carbs * 100 / outputWeight),
  } : null;
  const portionAmount = servingWeight ? parseAmount(servingWeight) : 0;
  const validPortion = !servingWeight || (portionAmount > 0 && portionAmount <= outputWeight);
  const hasValidIngredients = validIngredients.length > 0 && validIngredients.length === ingredients.length;
  const canSubmit = name.trim().length > 0 && hasValidIngredients && validPortion;

  const addIngredient = (item: Product) => {
    Keyboard.dismiss();
    setIngredients((current) => [...current, { key: nextKey, product: item, grams: '100' }]);
    setNextKey((current) => current + 1);
    setSearch('');
  };

  const submit = () => {
    if (!canSubmit) return;
    const factor = servingWeight ? portionAmount / outputWeight : 1;
    const savedMacros = {
      calories: round(macros.calories * factor),
      protein: round(macros.protein * factor),
      fat: round(macros.fat * factor),
      carbs: round(macros.carbs * factor),
    };
    const entryName = servingWeight
      ? `${name.trim()} · порция ${round(portionAmount)} г`
      : `${name.trim()} · весь рецепт`;
    onSubmit({ name: entryName, ...savedMacros });
  };

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
      <Text style={styles.hint}>Добавь сырые продукты и их вес. КБЖУ всего блюда считается как сумма ингредиентов.</Text>

      <Text style={styles.label}>Название блюда</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        maxLength={100}
        placeholder="Например, сырники"
        placeholderTextColor={palette.muted}
        accessibilityLabel="Название рецепта"
      />

      <Text style={styles.sectionTitle}>Ингредиенты</Text>
      {ingredients.map((item) => (
        <View key={item.key} style={styles.ingredient}>
          <View style={styles.ingredientInfo}>
            <Text style={styles.ingredientName}>{item.product.name}</Text>
            <Text style={styles.hint}>{formatMacros(item.product.per100g)} на 100 г</Text>
          </View>
          <TextInput
            style={styles.gramsInput}
            value={item.grams}
            onChangeText={(value) => {
              if (/^\d*(?:[.,]\d{0,2})?$/.test(value)) {
                setIngredients((current) => current.map((entry) => entry.key === item.key ? { ...entry, grams: value } : entry));
              }
            }}
            keyboardType="decimal-pad"
            maxLength={7}
            accessibilityLabel={`Вес ингредиента ${item.product.name} в граммах`}
          />
          <Text style={styles.unit}>г</Text>
          <Pressable
            onPress={() => setIngredients((current) => current.filter((entry) => entry.key !== item.key))}
            accessibilityRole="button"
            accessibilityLabel={`Удалить ${item.product.name}`}>
            <Text style={styles.remove}>×</Text>
          </Pressable>
        </View>
      ))}

      <Text style={styles.label}>Найти продукт в каталоге и добавить</Text>
      <TextInput
        style={styles.input}
        value={search}
        onChangeText={setSearch}
        placeholder="Например, мука или яйцо сырое"
        placeholderTextColor={palette.muted}
        autoCorrect={false}
        accessibilityLabel="Поиск ингредиента для рецепта"
      />
      <View style={styles.results}>
        {matches.map((item) => (
          <Pressable key={item.id} style={styles.result} onPress={() => addIngredient(item)} accessibilityRole="button">
            <View style={styles.resultInfo}>
              <Text style={styles.ingredientName}>{item.name}</Text>
              <Text style={styles.hint}>{formatMacros(item.per100g)} на 100 г</Text>
            </View>
            <Text style={styles.add}>＋</Text>
          </Pressable>
        ))}
      </View>
      {matches.length === 8 && <Text style={styles.hint}>Уточни поиск, чтобы увидеть другие продукты.</Text>}

      <View style={styles.summary}>
        <Text style={styles.sectionTitle}>Итого по ингредиентам</Text>
        <Text style={styles.total}>{formatMacros(macros)}</Text>
        <Text style={styles.hint}>Масса ингредиентов до готовки: {round(totalWeight)} г</Text>
      </View>

      <Text style={styles.label}>Вес готового блюда, г (необязательно)</Text>
      <TextInput
        style={styles.input}
        value={cookedWeight}
        onChangeText={(value) => {
          if (/^\d*(?:[.,]\d{0,2})?$/.test(value)) setCookedWeight(value);
        }}
        keyboardType="decimal-pad"
        maxLength={8}
        placeholder="Укажи после приготовления для КБЖУ на 100 г"
        placeholderTextColor={palette.muted}
        accessibilityLabel="Вес готового блюда в граммах"
      />
      {cookedWeight && cookedPer100g && <Text style={styles.total}>На 100 г готового: {formatMacros(cookedPer100g)}</Text>}
      <Text style={styles.hint}>Вода меняет вес и КБЖУ на 100 г, но не суммарное КБЖУ. Добавь масло и другие ингредиенты, если они используются.</Text>

      <Text style={styles.label}>Вес съеденной порции для дневника, г (необязательно)</Text>
      {!cookedWeight && <Text style={styles.hint}>Если вес готового блюда не указан, расчёт порции будет ориентироваться на сырой вес ингредиентов и будет приблизительным.</Text>}
      <TextInput
        style={styles.input}
        value={servingWeight}
        onChangeText={(value) => {
          if (/^\d*(?:[.,]\d{0,2})?$/.test(value)) setServingWeight(value);
        }}
        keyboardType="decimal-pad"
        maxLength={8}
        placeholder="Пусто — добавить весь рецепт"
        placeholderTextColor={palette.muted}
        accessibilityLabel="Вес порции для дневника в граммах"
      />
      {!validPortion && <Text style={styles.hint}>Вес порции должен быть не больше веса готового блюда.</Text>}
      {servingWeight && cookedPer100g && validPortion && <Text style={styles.total}>Порция: {formatMacros({
        calories: round(cookedPer100g.calories * portionAmount / 100),
        protein: round(cookedPer100g.protein * portionAmount / 100),
        fat: round(cookedPer100g.fat * portionAmount / 100),
        carbs: round(cookedPer100g.carbs * portionAmount / 100),
      })}</Text>}

      <Pressable
        style={[styles.primary, !canSubmit && styles.disabled]}
        disabled={!canSubmit}
        accessibilityRole="button"
        onPress={submit}>
        <Text style={styles.primaryText}>{servingWeight ? 'Добавить порцию в дневник' : 'Добавить весь рецепт в дневник'}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 9, paddingBottom: 8 },
  hint: { color: palette.muted, fontSize: 12, lineHeight: 17 },
  label: { color: palette.muted, fontSize: 13, marginTop: 3 },
  sectionTitle: { color: palette.text, fontSize: 16, fontWeight: '700' },
  input: { minHeight: 44, borderRadius: 12, paddingHorizontal: 12, color: palette.text, backgroundColor: palette.surfaceRaised },
  ingredient: { flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 12, backgroundColor: palette.surfaceRaised, padding: 9 },
  ingredientInfo: { flex: 1, gap: 3 },
  ingredientName: { color: palette.text, fontSize: 13, fontWeight: '600' },
  gramsInput: { width: 68, minHeight: 40, borderRadius: 9, paddingHorizontal: 8, color: palette.text, backgroundColor: palette.surface },
  unit: { color: palette.muted, fontSize: 12 },
  remove: { color: palette.muted, fontSize: 23, paddingHorizontal: 4 },
  results: { gap: 5 },
  result: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 9, borderRadius: 10, backgroundColor: palette.surfaceRaised },
  resultInfo: { flex: 1, gap: 3 },
  add: { color: '#bfdbfe', fontSize: 20, paddingHorizontal: 4 },
  summary: { gap: 4, padding: 12, marginTop: 2, borderRadius: 12, backgroundColor: palette.surfaceRaised },
  total: { color: palette.text, fontSize: 14, fontWeight: '700' },
  primary: { minHeight: 48, borderRadius: 14, backgroundColor: palette.blue, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  disabled: { opacity: 0.45 },
  primaryText: { color: '#fff', fontWeight: '700', textAlign: 'center' },
});
