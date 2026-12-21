import { useMemo, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { DishInput, Macros, MeasureUnit, RecipeIngredient, SavedRecipe } from '@/domain/types';
import { palette } from '@/shared/theme/palette';
import { useAppStore } from '@/state/app-store';
import { products, type Product } from '../products';
import { measureLabel, measureToGrams, supportsVolumeMeasure } from '../volume';

type Props = { onSubmit: (dish: DishInput) => void; photoSuggestions?: string[] };
type Ingredient = {
  key: number;
  product: Product;
  quantity: string;
  unit: MeasureUnit;
  savedGrams?: number;
  originalQuantity?: number;
};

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

function snapshotProduct(ingredient: RecipeIngredient): Product {
  return { id: ingredient.productId, name: ingredient.productName, category: 'Мои продукты', per100g: ingredient.per100g };
}

function ingredientMacros(product: Product, grams: number): Macros {
  return {
    calories: product.per100g.calories * grams / 100,
    protein: product.per100g.protein * grams / 100,
    fat: product.per100g.fat * grams / 100,
    carbs: product.per100g.carbs * grams / 100,
  };
}

export function RecipeBuilder({ onSubmit, photoSuggestions }: Props) {
  const { customProducts, recipes, addRecipe, updateRecipe, removeRecipe } = useAppStore();
  const catalog = useMemo<Product[]>(() => [...products, ...customProducts], [customProducts]);
  const [view, setView] = useState<'builder' | 'saved'>('builder');
  const [name, setName] = useState(photoSuggestions ? 'Блюдо по фото' : '');
  const [search, setSearch] = useState('');
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [cookedWeight, setCookedWeight] = useState('');
  const [servingWeight, setServingWeight] = useState('');
  const [editingRecipeId, setEditingRecipeId] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState('');
  const [nextKey, setNextKey] = useState(0);

  const matches = useMemo(() => {
    const query = normalize(search);
    const words = photoSuggestions ? query.split(/\s+/).filter(Boolean) : [query];
    const found = query ? catalog.filter((item) => {
      const description = normalize(`${item.name} ${item.category}`);
      return words.every((word) => description.includes(word));
    }) : catalog;
    return found.slice(0, 8);
  }, [catalog, photoSuggestions, search]);

  const normalizedIngredients = ingredients.map((item) => {
    const quantity = parseAmount(item.quantity);
    const converted = measureToGrams(item.product.id, quantity, item.unit);
    const grams = converted ?? (
      item.savedGrams && quantity === item.originalQuantity ? item.savedGrams : null
    );
    return { ...item, amount: quantity, grams };
  });
  const validIngredients = normalizedIngredients.filter((item) =>
    Number.isFinite(item.amount) && item.amount > 0 && item.amount <= 10000
      && item.grams !== null && Number.isFinite(item.grams) && item.grams > 0 && item.grams <= 10000);
  const totalWeight = validIngredients.reduce((sum, item) => sum + (item.grams ?? 0), 0);
  const total = validIngredients.reduce((sum, item) => {
    const contribution = ingredientMacros(item.product, item.grams ?? 0);
    return {
      calories: sum.calories + contribution.calories,
      protein: sum.protein + contribution.protein,
      fat: sum.fat + contribution.fat,
      carbs: sum.carbs + contribution.carbs,
    };
  }, { calories: 0, protein: 0, fat: 0, carbs: 0 });
  const macros = { calories: round(total.calories), protein: round(total.protein), fat: round(total.fat), carbs: round(total.carbs) };
  const parsedCookedWeight = cookedWeight ? parseAmount(cookedWeight) : null;
  const validCookedWeight = parsedCookedWeight === null
    || (Number.isFinite(parsedCookedWeight) && parsedCookedWeight > 0 && parsedCookedWeight <= 100000);
  const outputWeight = parsedCookedWeight ?? totalWeight;
  const cookedPer100g = outputWeight > 0 ? {
    calories: round(total.calories * 100 / outputWeight),
    protein: round(total.protein * 100 / outputWeight),
    fat: round(total.fat * 100 / outputWeight),
    carbs: round(total.carbs * 100 / outputWeight),
  } : null;
  const portionAmount = servingWeight ? parseAmount(servingWeight) : 0;
  const validPortion = !servingWeight || (Number.isFinite(portionAmount) && portionAmount > 0 && portionAmount <= outputWeight);
  const portionMacros = servingWeight && validPortion ? {
    calories: round(total.calories * portionAmount / outputWeight),
    protein: round(total.protein * portionAmount / outputWeight),
    fat: round(total.fat * portionAmount / outputWeight),
    carbs: round(total.carbs * portionAmount / outputWeight),
  } : null;
  const hasValidIngredients = validIngredients.length > 0 && validIngredients.length === ingredients.length;
  const canSubmit = name.trim().length > 0 && hasValidIngredients && validCookedWeight && validPortion;

  const addIngredient = (item: Product) => {
    Keyboard.dismiss();
    setIngredients((current) => [...current, { key: nextKey, product: item, quantity: photoSuggestions ? '' : '100', unit: 'g' }]);
    setNextKey((current) => current + 1);
    setSearch('');
  };

  const loadRecipe = (recipe: SavedRecipe) => {
    setSaveMessage('');
    setEditingRecipeId(recipe.id);
    setName(recipe.name);
    setIngredients(recipe.ingredients.map((item, index) => {
      const currentProduct = catalog.find((product) => product.id === item.productId);
      return {
        key: index,
        product: currentProduct ?? snapshotProduct(item),
        quantity: String(item.quantity),
        unit: item.unit,
        savedGrams: item.grams,
        originalQuantity: item.quantity,
      };
    }));
    setCookedWeight(recipe.cookedWeight === null ? '' : String(recipe.cookedWeight));
    setServingWeight('');
    setNextKey(recipe.ingredients.length);
    setView('builder');
  };

  const startNewRecipe = () => {
    setSaveMessage('');
    setEditingRecipeId(null);
    setName('');
    setSearch('');
    setIngredients([]);
    setCookedWeight('');
    setServingWeight('');
    setView('builder');
  };

  const deleteRecipe = (id: string) => {
    removeRecipe(id);
    if (editingRecipeId === id) setEditingRecipeId(null);
  };

  const buildSavedIngredients = (): RecipeIngredient[] => validIngredients.map((item) => ({
    productId: item.product.id,
    productName: item.product.name,
    per100g: item.product.per100g,
    quantity: item.amount,
    unit: item.unit,
    grams: item.grams ?? 0,
  }));

  const saveReusableRecipe = () => {
    if (!name.trim() || !hasValidIngredients || !validCookedWeight) return;
    const recipe = {
      name: name.trim(),
      ingredients: buildSavedIngredients(),
      cookedWeight: parsedCookedWeight,
    };
    if (editingRecipeId) {
      updateRecipe(editingRecipeId, recipe);
      setSaveMessage('Изменения рецепта сохранены.');
    } else {
      setEditingRecipeId(addRecipe(recipe));
      setSaveMessage('Рецепт сохранён в «Мои рецепты».');
    }
  };

  const submitToDiary = () => {
    if (!canSubmit) return;
    const factor = servingWeight ? portionAmount / outputWeight : 1;
    const savedMacros = {
      calories: round(total.calories * factor),
      protein: round(total.protein * factor),
      fat: round(total.fat * factor),
      carbs: round(total.carbs * factor),
    };
    const entryName = photoSuggestions ? name.trim() : servingWeight
      ? `${name.trim()} · порция ${round(portionAmount)} г`
      : `${name.trim()} · весь рецепт`;
    onSubmit({ name: entryName, ...savedMacros });
  };

  if (view === 'saved') {
    return (
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <View style={styles.viewTabs}>
          <Pressable style={styles.secondaryButton} onPress={startNewRecipe} accessibilityRole="button">
            <Text style={styles.secondaryText}>Новый рецепт</Text>
          </Pressable>
        </View>
        {recipes.length === 0 && <Text style={styles.hint}>Сохранённых рецептов пока нет.</Text>}
        {recipes.map((recipe) => (
          <View key={recipe.id} style={styles.savedRecipe}>
            <Text style={styles.ingredientName}>{recipe.name}</Text>
            <Text style={styles.hint}>{recipe.ingredients.map((item) => `${item.productName} ${item.quantity} ${measureLabel(item.unit)}`).join(' · ')}</Text>
            {recipe.cookedWeight && <Text style={styles.hint}>Готовый вес: {round(recipe.cookedWeight)} г</Text>}
            <View style={styles.rowButtons}>
              <Pressable style={styles.smallButton} onPress={() => loadRecipe(recipe)} accessibilityRole="button">
                <Text style={styles.secondaryText}>Открыть</Text>
              </Pressable>
              <Pressable style={styles.deleteButton} onPress={() => deleteRecipe(recipe.id)} accessibilityRole="button" accessibilityLabel={`Удалить рецепт ${recipe.name}`}>
                <Text style={styles.deleteText}>Удалить</Text>
              </Pressable>
            </View>
          </View>
        ))}
      </ScrollView>
    );
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
      {!photoSuggestions && <View style={styles.viewTabs}>
        <Pressable style={styles.secondaryButton} onPress={() => setView('saved')} accessibilityRole="button">
          <Text style={styles.secondaryText}>Мои рецепты ({recipes.length})</Text>
        </Pressable>
        {editingRecipeId && <Text style={styles.hint}>Редактируется сохранённый рецепт</Text>}
      </View>}
      <Text style={styles.label}>Название блюда</Text>
      <TextInput style={styles.input} value={name} onChangeText={setName} maxLength={100} placeholder="Например, сырники" placeholderTextColor={palette.muted} accessibilityLabel="Название рецепта" />

      <Text style={styles.sectionTitle}>Ингредиенты</Text>
      {normalizedIngredients.map((item) => {
        const validAmount = Number.isFinite(item.amount) && item.amount > 0 && item.amount <= 10000;
        const valid = validAmount && item.grams !== null && Number.isFinite(item.grams) && item.grams > 0 && item.grams <= 10000;
        const validationMessage = !validAmount
          ? 'Укажи значение больше 0 и не больше 10 000.'
          : item.grams === null
            ? 'Неизвестный перевод в граммы. Выбери граммы.'
            : !valid ? 'Масса должна быть от 0 до 10 000 г.' : '';
        return (
          <View key={item.key} style={styles.ingredientBlock}>
            <View style={styles.ingredient}>
              <View style={styles.ingredientInfo}>
                <Text style={styles.ingredientName}>{item.product.name}</Text>
                <Text style={styles.hint}>{formatMacros(item.product.per100g)} на 100 г</Text>
                {item.unit !== 'g' && valid && <Text style={styles.hint}>Оценка: {round(item.grams ?? 0)} г</Text>}
              </View>
              {(supportsVolumeMeasure(item.product.id) || item.unit !== 'g') && (
                <View style={styles.unitControl}>
                  {([['g', 'г'], ['ml', 'мл'], ['tbsp', 'ст. л.'], ['tsp', 'ч. л.']] as const).map(([unit, label]) => (
                    <Pressable key={unit} style={[styles.unitButton, item.unit === unit && styles.unitActive]} onPress={() => setIngredients((current) => current.map((entry) => entry.key === item.key ? { ...entry, unit } : entry))} accessibilityRole="button" accessibilityState={{ selected: item.unit === unit }}>
                      <Text style={styles.unitText}>{label}</Text>
                    </Pressable>
                  ))}
                </View>
              )}
              <TextInput
                style={styles.gramsInput}
                value={item.quantity}
                onChangeText={(value) => {
                  if (/^\d*(?:[.,]\d{0,2})?$/.test(value)) {
                    setIngredients((current) => current.map((entry) => entry.key === item.key ? { ...entry, quantity: value } : entry));
                  }
                }}
                keyboardType="decimal-pad"
                maxLength={8}
                accessibilityLabel={`${item.unit === 'g' ? 'Вес' : 'Количество'} ингредиента ${item.product.name} в ${measureLabel(item.unit)}`}
              />
              <Text style={styles.unitText}>{measureLabel(item.unit)}</Text>
              <Pressable onPress={() => setIngredients((current) => current.filter((entry) => entry.key !== item.key))} accessibilityRole="button" accessibilityLabel={`Удалить ${item.product.name}`}>
                <Text style={styles.remove}>×</Text>
              </Pressable>
            </View>
            {!!validationMessage && <Text style={styles.error}>{validationMessage}</Text>}
          </View>
        );
      })}

      <Text style={styles.label}>Найти продукт в каталоге и добавить</Text>
      {photoSuggestions && (
        <View style={styles.results}>
          <Text style={styles.hint}>ИИ предложил продукты ниже. Выбери подходящие в каталоге и укажи съеденный вес каждого.</Text>
          <View style={styles.suggestions}>
            {photoSuggestions.map((item) => (
              <Pressable key={item} style={styles.smallButton} onPress={() => setSearch(item)} accessibilityRole="button">
                <Text style={styles.secondaryText}>{item}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}
      <TextInput style={styles.input} value={search} onChangeText={setSearch} placeholder="Например, мука или яйцо сырое" placeholderTextColor={palette.muted} autoCorrect={false} accessibilityLabel="Поиск ингредиента для рецепта" />
      <View style={styles.results}>
        {matches.length === 0 && <Text style={styles.hint}>Совпадений нет. Попробуй более короткое название.</Text>}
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

      <View style={styles.summary}>
        <Text style={styles.sectionTitle}>Итого по ингредиентам</Text>
        <Text style={styles.total}>{formatMacros(macros)}</Text>
        <Text style={styles.hint}>{photoSuggestions ? 'Вес порции' : 'Масса ингредиентов до готовки'}: {round(totalWeight)} г</Text>
      </View>

      {!photoSuggestions && (
        <>
          <Text style={styles.label}>Вес готового блюда, г (необязательно)</Text>
          <TextInput style={styles.input} value={cookedWeight} onChangeText={(value) => { if (/^\d*(?:[.,]\d{0,2})?$/.test(value)) setCookedWeight(value); }} keyboardType="decimal-pad" maxLength={8} placeholder="Укажи после приготовления для КБЖУ на 100 г" placeholderTextColor={palette.muted} accessibilityLabel="Вес готового блюда в граммах" />
          {!validCookedWeight && <Text style={styles.error}>Укажи вес готового блюда больше нуля.</Text>}
          {cookedWeight && cookedPer100g && <Text style={styles.total}>На 100 г готового: {formatMacros(cookedPer100g)}</Text>}
          <Text style={styles.hint}>Вода меняет вес и КБЖУ на 100 г, но не общий КБЖУ. Учти добавленное масло.</Text>

          <Text style={styles.label}>Вес съеденной порции для дневника, г (необязательно)</Text>
          {!cookedWeight && <Text style={styles.hint}>Если вес готового блюда не указан, расчёт порции будет ориентироваться на сырой вес ингредиентов и будет приблизительным.</Text>}
          <TextInput style={styles.input} value={servingWeight} onChangeText={(value) => { if (/^\d*(?:[.,]\d{0,2})?$/.test(value)) setServingWeight(value); }} keyboardType="decimal-pad" maxLength={8} placeholder="Пусто — добавить весь рецепт" placeholderTextColor={palette.muted} accessibilityLabel="Вес порции для дневника в граммах" />
          {!validPortion && <Text style={styles.error}>Вес порции должен быть не больше веса готового блюда.</Text>}
          {portionMacros && <Text style={styles.total}>Порция: {formatMacros(portionMacros)}</Text>}
        </>
      )}

      <View style={styles.rowButtons}>
        {!photoSuggestions && <Pressable style={[styles.secondaryButton, (!name.trim() || !hasValidIngredients || !validCookedWeight) && styles.disabled]} disabled={!name.trim() || !hasValidIngredients || !validCookedWeight} onPress={saveReusableRecipe} accessibilityRole="button">
          <Text style={styles.secondaryText}>{editingRecipeId ? 'Обновить рецепт' : 'Сохранить рецепт'}</Text>
        </Pressable>}
        <Pressable style={[styles.primary, !canSubmit && styles.disabled]} disabled={!canSubmit} accessibilityRole="button" onPress={submitToDiary}>
          <Text style={styles.primaryText}>{photoSuggestions || servingWeight ? 'Добавить порцию в дневник' : 'Добавить весь рецепт в дневник'}</Text>
        </Pressable>
      </View>
      {!!saveMessage && <Text style={styles.savedMessage}>{saveMessage}</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 9, paddingBottom: 8 },
  hint: { color: palette.muted, fontSize: 12, lineHeight: 17 },
  error: { color: '#fb7185', fontSize: 12 },
  savedMessage: { color: '#86efac', fontSize: 12, textAlign: 'center' },
  label: { color: palette.muted, fontSize: 13, marginTop: 3 },
  sectionTitle: { color: palette.text, fontSize: 16, fontWeight: '700' },
  input: { minHeight: 44, borderRadius: 12, paddingHorizontal: 12, color: palette.text, backgroundColor: palette.surfaceRaised },
  viewTabs: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  savedRecipe: { gap: 6, borderRadius: 12, backgroundColor: palette.surfaceRaised, padding: 11 },
  rowButtons: { flexDirection: 'row', alignItems: 'stretch', gap: 8, marginTop: 3 },
  secondaryButton: { minHeight: 42, borderRadius: 12, backgroundColor: palette.surfaceRaised, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  secondaryText: { color: palette.text, fontSize: 13, fontWeight: '700', textAlign: 'center' },
  smallButton: { minHeight: 38, borderRadius: 10, backgroundColor: palette.surface, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  deleteButton: { minHeight: 38, borderRadius: 10, backgroundColor: '#512d38', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  deleteText: { color: '#fecdd3', fontSize: 13, fontWeight: '600' },
  ingredient: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 12, backgroundColor: palette.surfaceRaised, padding: 8 },
  ingredientBlock: { gap: 3 },
  ingredientInfo: { flex: 1, gap: 3 },
  ingredientName: { color: palette.text, fontSize: 13, fontWeight: '600' },
  unitControl: { flexDirection: 'row', flexWrap: 'wrap', gap: 2, borderRadius: 9, padding: 2, backgroundColor: palette.surface },
  unitButton: { borderRadius: 7, minWidth: 29, paddingHorizontal: 3, paddingVertical: 6, alignItems: 'center' },
  unitActive: { backgroundColor: '#263f66' },
  unitText: { color: palette.muted, fontSize: 11 },
  gramsInput: { width: 58, minHeight: 38, borderRadius: 8, paddingHorizontal: 6, color: palette.text, backgroundColor: palette.surface },
  remove: { color: palette.muted, fontSize: 22, paddingHorizontal: 3 },
  results: { gap: 5 },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  result: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 9, borderRadius: 10, backgroundColor: palette.surfaceRaised },
  resultInfo: { flex: 1, gap: 3 },
  add: { color: '#bfdbfe', fontSize: 20, paddingHorizontal: 4 },
  summary: { gap: 4, padding: 12, marginTop: 2, borderRadius: 12, backgroundColor: palette.surfaceRaised },
  total: { color: palette.text, fontSize: 14, fontWeight: '700' },
  primary: { flex: 1, minHeight: 46, borderRadius: 12, backgroundColor: palette.blue, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 9 },
  disabled: { opacity: 0.45 },
  primaryText: { color: '#fff', fontSize: 13, fontWeight: '700', textAlign: 'center' },
});
