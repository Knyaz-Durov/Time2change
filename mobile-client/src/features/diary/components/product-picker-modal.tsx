import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { palette } from '@/shared/theme/palette';
import { useAppStore } from '@/state/app-store';
import { products, portionMacros, type Product } from '../products';

type Props = { visible: boolean; onClose: () => void };

function normalizeSearch(text: string) {
  return text.trim().toLowerCase().replace(/ё/g, 'е');
}

export function ProductPickerModal({ visible, onClose }: Props) {
  const { addDish } = useAppStore();
  const [query, setQuery] = useState('');
  const [grams, setGrams] = useState<Record<string, string>>({});
  const [added, setAdded] = useState('');
  const normalizedQuery = normalizeSearch(query);
  const filtered = useMemo(() => products.filter((product) =>
    normalizeSearch(product.name).includes(normalizedQuery)), [normalizedQuery]);

  const addProduct = (product: Product, amount: number, macros: ReturnType<typeof portionMacros>) => {
    if (!macros) return;
    const name = `${product.name} · ${amount} г`;
    addDish({ name, ...macros });
    setAdded(`Добавлено: ${name}`);
    setGrams((current) => ({ ...current, [product.id]: '100' }));
  };

  const close = () => {
    setAdded('');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close} statusBarTranslucent>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Закрыть каталог" />
        <View style={styles.panel}>
          <View style={styles.header}>
            <Text style={styles.title}>Быстро добавить</Text>
            <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Закрыть"><Text style={styles.close}>✕</Text></Pressable>
          </View>
          <Text style={styles.caption}>Выберите продукт и укажите вес порции</Text>
          <TextInput value={query} onChangeText={setQuery} placeholder="Поиск продуктов" placeholderTextColor={palette.muted} style={styles.search} />
          {added !== '' && <Text style={styles.feedback} accessibilityLiveRegion="polite">{added}</Text>}
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.list}>
            {filtered.map((product) => {
              const input = grams[product.id] ?? '100';
              const amount = /^\d+$/.test(input.trim()) ? Number(input) : NaN;
              const macros = portionMacros(product.per100g, amount);
              return (
                <View key={product.id} style={styles.product}>
                  <View style={styles.productHeading}>
                    <View style={styles.productInfo}>
                      <Text style={styles.productName}>{product.name}</Text>
                      <Text style={styles.nutrition}>
                        {macros
                          ? `${macros.calories} ккал · Б ${macros.protein} · Ж ${macros.fat} · У ${macros.carbs}`
                          : 'Введите вес от 1 до 3000 г'}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => addProduct(product, amount, macros)}
                      disabled={!macros}
                      style={[styles.add, !macros && styles.disabled]}
                      accessibilityRole="button"
                      accessibilityState={{ disabled: !macros }}
                      accessibilityLabel={`Добавить ${product.name}`}>
                      <Text style={styles.addText}>＋</Text>
                    </Pressable>
                  </View>
                  <View style={styles.portionRow}>
                    <Text style={styles.category}>{product.category} · КБЖУ на выбранный вес</Text>
                    <TextInput
                      value={input}
                      onChangeText={(text) => setGrams((current) => ({ ...current, [product.id]: text }))}
                      keyboardType="number-pad"
                      style={styles.grams}
                      accessibilityLabel={`Вес ${product.name} в граммах`}
                    />
                    <Text style={styles.unit}>г</Text>
                  </View>
                </View>
              );
            })}
            {filtered.length === 0 && <Text style={styles.empty}>Ничего не найдено</Text>}
            <Text style={styles.source}>КБЖУ рассчитано на указанный вес. Состав может отличаться в зависимости от марки и приготовления.</Text>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', backgroundColor: '#000000aa', padding: 16 },
  panel: { backgroundColor: palette.surface, borderRadius: 22, padding: 18, maxWidth: 470, width: '100%', maxHeight: '88%', alignSelf: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: palette.text, fontWeight: '700', fontSize: 22 },
  close: { color: palette.muted, fontSize: 22, padding: 4 },
  caption: { color: palette.muted, fontSize: 13, marginTop: 5, marginBottom: 12 },
  search: { color: palette.text, backgroundColor: palette.surfaceRaised, borderRadius: 12, paddingHorizontal: 13, height: 46, marginBottom: 10 },
  list: { gap: 9, paddingBottom: 10 },
  product: { borderRadius: 14, backgroundColor: palette.surfaceRaised, padding: 12 },
  productHeading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  productInfo: { flex: 1 },
  productName: { color: palette.text, fontSize: 14, fontWeight: '700' },
  nutrition: { color: palette.muted, fontSize: 12, marginTop: 4 },
  add: { width: 36, height: 36, borderRadius: 18, backgroundColor: palette.blue, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.4 },
  feedback: { color: palette.green, marginBottom: 10 },
  addText: { color: '#fff', fontSize: 23, lineHeight: 26 },
  portionRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8, justifyContent: 'flex-end' },
  category: { color: palette.muted, fontSize: 11, flex: 1 },
  grams: { width: 54, color: palette.text, textAlign: 'right', padding: 4, borderBottomWidth: 1, borderBottomColor: palette.border },
  unit: { color: palette.muted, marginLeft: 5 },
  empty: { color: palette.muted, textAlign: 'center', padding: 24 },
  source: { color: palette.muted, fontSize: 11, lineHeight: 16, marginTop: 8 },
});
