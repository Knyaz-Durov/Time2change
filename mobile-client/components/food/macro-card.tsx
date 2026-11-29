import { StyleSheet, Text, View } from 'react-native';
import { palette } from '@/constants/app-theme';

type Props = {
  title: string;
  value: number;
  color: string;
  progress: number;
};

export function MacroCard({ title, value, color, progress }: Props) {
  return (
    <View style={styles.card}>
      <Text style={[styles.value, { color }]}>{title}: {value} / 100</Text>
      <View style={styles.track}>
        <View style={[styles.fill, { backgroundColor: color, width: `${Math.min(progress, 100)}%` }]} />
      </View>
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
