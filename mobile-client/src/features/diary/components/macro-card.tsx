import { StyleSheet, Text, View } from 'react-native';
import { palette } from '@/shared/theme/palette';

type Props = {
  title: string;
  value: number;
  color: string;
  goal?: number;
};

export function MacroCard({ title, value, color, goal }: Props) {
  return (
    <View style={styles.card}>
      <Text style={[styles.value, { color }]}>{title}: {value}{goal !== undefined && ` / ${goal}`}</Text>
      {goal !== undefined && (
        <View style={styles.track}>
          <View style={[styles.fill, { backgroundColor: color, width: `${goal > 0 ? Math.min(value / goal * 100, 100) : 0}%` }]} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.surface,
    borderColor: palette.border,
    borderWidth: 1,
    borderRadius: 18,
    minHeight: 72,
    paddingHorizontal: 16,
    paddingTop: 15,
    paddingBottom: 12,
    marginBottom: 12,
  },
  value: { fontSize: 16, fontWeight: '700' },
  track: {
    height: 6,
    borderRadius: 6,
    backgroundColor: '#30343d',
    marginTop: 13,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: 6 },
});
