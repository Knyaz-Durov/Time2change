import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { palette } from '@/constants/app-theme';
import { useDishes } from '@/state/dishes';

type Props = { visible: boolean; onClose: () => void };

export function DishListModal({ visible, onClose }: Props) {
  const { dishes } = useDishes();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Закрыть список" />
        <View style={styles.panel}>
          <View style={styles.header}>
            <Text style={styles.heading}>Список добавленных</Text>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Закрыть">
              <Text style={styles.close}>✕</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.list}>
            {dishes.length === 0 ? (
              <Text style={styles.empty}>Пока ничего не добавлено</Text>
            ) : dishes.map((dish, index) => (
              <View key={dish.id} style={styles.item}>
                <Text style={styles.name}>{index + 1}. {dish.name}</Text>
                <Text style={styles.macros}>
                  К: {dish.calories}  Б: {dish.protein}  Ж: {dish.fat}  У: {dish.carbs}
                </Text>
              </View>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', backgroundColor: '#000000aa', padding: 18 },
  panel: { backgroundColor: palette.surface, borderRadius: 22, padding: 20, maxWidth: 430, width: '100%', maxHeight: '75%', alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  heading: { color: palette.text, fontSize: 21, fontWeight: '700' },
  close: { color: palette.muted, fontSize: 22, paddingHorizontal: 5 },
  list: { gap: 10 },
  empty: { color: palette.muted, fontSize: 15, paddingVertical: 16 },
  item: { backgroundColor: palette.surfaceRaised, borderRadius: 14, padding: 14 },
  name: { color: palette.text, fontSize: 16, fontWeight: '700', marginBottom: 6 },
  macros: { color: palette.muted, fontSize: 14 },
});
