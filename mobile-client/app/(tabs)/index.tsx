import { useState } from 'react';
import { Link } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AddDishModal } from '@/components/food/add-dish-modal';
import { DishListModal } from '@/components/food/dish-list-modal';
import { MacroCard } from '@/components/food/macro-card';
import { palette } from '@/constants/app-theme';
import { useDishes } from '@/state/dishes';

export default function HomeScreen() {
  const { totals, goals } = useDishes();
  const [activeModal, setActiveModal] = useState<'add' | 'list' | null>(null);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.logo}>Главная</Text>
        <Link href="/profile" asChild>
          <Pressable style={styles.profileButton} accessibilityLabel="Открыть профиль">
            <Ionicons name="person" color="#d1d5db" size={18} />
          </Pressable>
        </Link>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.container}>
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
        </View>
      </ScrollView>
      <AddDishModal visible={activeModal === 'add'} onClose={() => setActiveModal(null)} />
      <DishListModal visible={activeModal === 'list'} onClose={() => setActiveModal(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.background },
  header: {
    minHeight: 62,
    borderBottomWidth: 1,
    borderBottomColor: '#272b33',
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logo: { color: palette.text, fontSize: 15, fontWeight: '600' },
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
  content: { paddingHorizontal: 14, paddingTop: 20, paddingBottom: 28 },
  container: { width: '100%', maxWidth: 430, alignSelf: 'center' },
  heading: { color: '#f9fafb', fontSize: 28, lineHeight: 34, fontWeight: '700', marginBottom: 18 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 6 },
  button: { minHeight: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  listButton: { flex: 1, backgroundColor: palette.surface, borderColor: palette.border, borderWidth: 1 },
  addButton: { flex: 1.25, backgroundColor: palette.blue },
  listButtonText: { color: '#d1d5db', fontSize: 14, fontWeight: '700' },
  addButtonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
