import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Dish } from '@/domain/types';
import { palette } from '@/shared/theme/palette';
import { useAppStore } from '@/state/app-store';

type Props = { dishes: readonly Dish[]; onEdit?: (dish: Dish) => void };

export function DishEntries({ dishes, onEdit }: Props) {
  const { removeDish } = useAppStore();

  return (
    <View style={styles.list}>
      {dishes.map((dish) => (
        <View key={dish.id} style={styles.item}>
          <Text style={styles.name}>{dish.name}</Text>
          <Text style={styles.macros}>{dish.calories} ккал · Б {dish.protein} · Ж {dish.fat} · У {dish.carbs}</Text>
          <View style={styles.actions}>
            {onEdit && (
              <Pressable onPress={() => onEdit(dish)} accessibilityRole="button" accessibilityLabel={`Изменить ${dish.name}`}>
                <Text style={styles.edit}>Изменить</Text>
              </Pressable>
            )}
            <Pressable onPress={() => removeDish(dish.id)} accessibilityRole="button" accessibilityLabel={`Удалить ${dish.name}`}>
              <Text style={styles.remove}>Удалить</Text>
            </Pressable>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 8 },
  item: { backgroundColor: palette.surfaceRaised, borderRadius: 12, paddingHorizontal: 12, paddingTop: 12 },
  name: { color: palette.text, fontSize: 15, fontWeight: '700' },
  macros: { color: palette.muted, fontSize: 13, marginTop: 4 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 16, marginTop: 2 },
  edit: { color: '#bfdbfe', fontSize: 13, fontWeight: '600', paddingVertical: 11 },
  remove: { color: '#f7768e', fontSize: 13, fontWeight: '600', paddingVertical: 11 },
});
