import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { palette } from '@/shared/theme/palette';

type Props = { message: string; onRetry?: () => void; loading?: boolean };
export function StorageStatus({ message, onRetry, loading }: Props) {
  return (
    <View style={styles.container}>
      {loading && <ActivityIndicator color={palette.blue} />}
      <Text style={styles.text}>{message}</Text>
      {onRetry && <Pressable onPress={onRetry} accessibilityRole="button"><Text style={styles.retry}>Повторить</Text></Pressable>}
    </View>
  );
}
const styles = StyleSheet.create({
  container: { backgroundColor: palette.background, padding: 24, gap: 12 },
  text: { color: palette.text, textAlign: 'center' },
  retry: { color: palette.blue, textAlign: 'center', padding: 8 },
});
