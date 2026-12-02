import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Dish, DishInput } from '@/domain/types';
import { palette } from '@/shared/theme/palette';
import { useAppStore } from '@/state/app-store';
import { DishForm } from './dish-form';
import { ProductPicker } from './product-picker';
import { RecipeBuilder } from './recipe-builder';

type Props = { date: string; dish?: Dish; onClose: () => void };

export function AddDishModal({ date, dish, onClose }: Props) {
  const { addDish, updateDish } = useAppStore();
  const [tab, setTab] = useState<'catalog' | 'recipe' | 'custom'>('catalog');
  const submit = (entry: DishInput) => {
    if (dish) updateDish(dish.id, entry);
    else addDish(date, entry);
    onClose();
  };
  const showCatalog = !dish && (tab === 'catalog' || tab === 'recipe');

  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Закрыть окно" />
        <View style={[styles.panel, showCatalog && styles.catalogPanel]}>
          <View style={styles.header}>
            <View style={styles.titleBlock}>
              <Text style={styles.title}>{dish ? 'Изменить запись' : 'Добавить еду'}</Text>
              <Text style={styles.date}>{new Date(`${date}T12:00:00`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}</Text>
            </View>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Закрыть" hitSlop={8}>
              <Text style={styles.close}>✕</Text>
            </Pressable>
          </View>
          {!dish && (
            <View style={styles.tabs}>
              {([['catalog', 'Каталог'], ['recipe', 'Рецепт'], ['custom', 'Своё']] as const).map(([id, label]) => (
                <Pressable
                  key={id}
                  style={[styles.tab, tab === id && styles.active]}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: tab === id }}
                  onPress={() => setTab(id)}>
                  <Text style={styles.tabText}>{label}</Text>
                </Pressable>
              ))}
            </View>
          )}
          {tab === 'catalog' && !dish
            ? <ProductPicker onSubmit={submit} />
            : tab === 'recipe' && !dish
              ? <RecipeBuilder onSubmit={submit} />
              : <DishForm initial={dish} onSubmit={submit} />}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', padding: 16, backgroundColor: '#000000aa' },
  panel: { backgroundColor: palette.surface, borderRadius: 22, padding: 18, width: '100%', maxWidth: 470, maxHeight: '92%', alignSelf: 'center', gap: 12 },
  catalogPanel: { height: '88%' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  titleBlock: { flex: 1, gap: 3 },
  title: { color: palette.text, fontSize: 22, fontWeight: '700' },
  date: { color: palette.muted, fontSize: 13 },
  close: { color: palette.muted, fontSize: 22, padding: 4 },
  tabs: { flexDirection: 'row', gap: 8 },
  tab: { flex: 1, borderRadius: 12, paddingVertical: 10, alignItems: 'center', backgroundColor: palette.surfaceRaised },
  active: { backgroundColor: '#263f66' },
  tabText: { color: palette.text, fontWeight: '700' },
});
