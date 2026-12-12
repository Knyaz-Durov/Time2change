import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { palette } from '@/shared/theme/palette';

type Props = { message: string; onRetry?: () => void; loading?: boolean };
export function StorageStatus({ message, onRetry, loading }: Props) {
  return (
    <View style={styles.screen}>
      <View style={styles.container}>
        <View style={styles.mark}>
          {loading ? <ActivityIndicator color={palette.accent} /> : <Text style={styles.markText}>!</Text>}
        </View>
        <Text style={styles.text}>{message}</Text>
        {onRetry && (
          <Pressable style={styles.retryButton} onPress={onRetry} accessibilityRole="button">
            <Text style={styles.retry}>Повторить</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', backgroundColor: palette.background, padding: 24 },
  container: { width: '100%', maxWidth: 380, alignSelf: 'center', alignItems: 'center', padding: 24, gap: 14, borderRadius: 22, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface },
  mark: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: palette.accentSoft },
  markText: { color: palette.accent, fontSize: 20, fontWeight: '800' },
  text: { color: palette.text, textAlign: 'center', fontSize: 15, lineHeight: 22 },
  retryButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 12, backgroundColor: palette.accentSoft },
  retry: { color: palette.accent, textAlign: 'center', fontWeight: '700' },
});
