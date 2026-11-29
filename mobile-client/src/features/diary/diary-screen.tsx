import { useState } from 'react';
import { Link } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/shared/ui/screen';

import { AddDishModal } from '@/features/diary/components/add-dish-modal';
import { DishListModal } from '@/features/diary/components/dish-list-modal';
import { MacroCard } from '@/features/diary/components/macro-card';
import { ProductPickerModal } from '@/features/diary/components/product-picker-modal';
import { palette } from '@/shared/theme/palette';
import { useAppStore } from '@/state/app-store';

export default function HomeScreen() {
  const { totals, goals } = useAppStore();
  const [activeModal, setActiveModal] = useState<'add' | 'list' | 'products' | null>(null);

  return (
    <>
      <Screen title="Главная" rightAction={
        <Link href="/profile" asChild>
          <Pressable style={styles.profileButton} accessibilityLabel="Открыть профиль">
            <Ionicons name="person" color="#d1d5db" size={18} />
          </Pressable>
        </Link>
      }>
        <Text style={styles.heading}>Сегодня употреблено:</Text>
        <MacroCard title="Калории" value={totals.calories} goal={goals.calories} color={palette.orange} progress={totals.calories} />
        <MacroCard title="Белок" value={totals.protein} goal={goals.protein} color="#93c5fd" progress={totals.protein} />
        <MacroCard title="Жиры" value={totals.fat} goal={goals.fat} color={palette.green} progress={totals.fat} />
        <MacroCard title="Углеводы" value={totals.carbs} goal={goals.carbs} color={palette.yellow} progress={totals.carbs} />
        <View style={styles.actions}>
          <Pressable style={[styles.button, styles.listButton]} onPress={() => setActiveModal('list')}>
            <Text style={styles.listButtonText}>Список добавленных</Text>
          </Pressable>
          <Pressable style={[styles.button, styles.addButton]} onPress={() => setActiveModal('add')}>
            <Text style={styles.addButtonText}>Добавить</Text>
          </Pressable>
        </View>
          <Pressable style={styles.productButton} onPress={() => setActiveModal('products')}>
            <Ionicons name="search" color="#bfdbfe" size={18} />
            <Text style={styles.productButtonText}>Быстро добавить продукт</Text>
          </Pressable>
      </Screen>
      <AddDishModal visible={activeModal === 'add'} onClose={() => setActiveModal(null)} />
      <DishListModal visible={activeModal === 'list'} onClose={() => setActiveModal(null)} />
      <ProductPickerModal visible={activeModal === 'products'} onClose={() => setActiveModal(null)} />
    </>
  );
}

const styles = StyleSheet.create({
  profileButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: { color: '#f9fafb', fontSize: 28, lineHeight: 34, fontWeight: '700', marginBottom: 18 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 6 },
  button: { minHeight: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  listButton: { flex: 1, backgroundColor: palette.surface, borderColor: palette.border, borderWidth: 1 },
  addButton: { flex: 1.25, backgroundColor: palette.blue },
  listButtonText: { color: '#d1d5db', fontSize: 14, fontWeight: '700' },
  addButtonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  productButton: { minHeight: 46, borderRadius: 14, backgroundColor: '#263248', marginTop: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  productButtonText: { color: '#bfdbfe', fontSize: 14, fontWeight: '700' },
});
