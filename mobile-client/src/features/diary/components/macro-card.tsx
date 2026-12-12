import { StyleSheet, Text, View } from 'react-native';
import { palette } from '@/shared/theme/palette';

type Props = {
  title: string;
  value: number;
  color: string;
  goal?: number;
};

export function MacroCard({ title, value, color, goal }: Props) {
  const progress = goal && goal > 0 ? Math.min(value / goal, 1) : 0;

  return (
    <View style={styles.card}>
      <View style={[styles.indicator, { backgroundColor: color }]} />
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.value}>{Math.round(value)}<Text style={styles.unit}> г</Text></Text>
      {goal !== undefined && <Text style={styles.goal}>из {goal} г</Text>}
      {goal !== undefined && (
        <View style={styles.track}>
          <View style={[styles.fill, { backgroundColor: color, width: `${progress * 100}%` }]} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, minWidth: 0, minHeight: 116, padding: 13, borderRadius: 16, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, overflow: 'hidden' },
  indicator: { width: 22, height: 3, borderRadius: 2, marginBottom: 10 },
  title: { color: palette.muted, fontSize: 12, fontWeight: '600' },
  value: { color: palette.text, fontSize: 21, lineHeight: 26, fontWeight: '700', marginTop: 4, fontVariant: ['tabular-nums'] },
  unit: { color: palette.muted, fontSize: 12, fontWeight: '500' },
  goal: { color: palette.muted, fontSize: 11, marginTop: 1 },
  track: { height: 3, borderRadius: 2, marginTop: 10, backgroundColor: palette.surfaceRaised, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 2 },
});
