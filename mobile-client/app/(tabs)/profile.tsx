import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { palette } from '@/constants/app-theme';
import { useDishes } from '@/state/dishes';

export default function ProfileScreen() {
  const { dishes, totals } = useDishes();

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}><Text style={styles.headerText}>Профиль</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.container}>
          <Text style={styles.heading}>Профиль</Text>
          <View style={styles.card}>
            <Text style={styles.label}>Добавлено блюд</Text>
            <Text style={styles.value}>{dishes.length}</Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.label}>Сегодня</Text>
            <Text style={styles.summary}>
              Калории: {totals.calories}{'\n'}
              Белок: {totals.protein}  Жиры: {totals.fat}  Углеводы: {totals.carbs}
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.background },
  header: { minHeight: 62, justifyContent: 'center', paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#272b33' },
  headerText: { color: palette.text, fontSize: 15, fontWeight: '600' },
  content: { padding: 14, paddingTop: 20 },
  container: { width: '100%', maxWidth: 430, alignSelf: 'center' },
  heading: { color: palette.text, fontSize: 28, fontWeight: '700', marginBottom: 18 },
  card: { backgroundColor: palette.surface, borderColor: palette.border, borderWidth: 1, borderRadius: 18, padding: 18, marginBottom: 12 },
  label: { color: palette.muted, fontSize: 14, marginBottom: 8 },
  value: { color: palette.text, fontSize: 28, fontWeight: '700' },
  summary: { color: palette.text, fontSize: 16, lineHeight: 27 },
});
