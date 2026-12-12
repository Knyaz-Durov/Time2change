import type { PropsWithChildren, ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View, type DimensionValue } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { palette } from '@/shared/theme/palette';

type Props = PropsWithChildren<{ title: string; rightAction?: ReactNode }>;
export function Screen({ title, rightAction, children }: Props) {
  const content = (
    <>
      <View style={styles.header}>
        <View style={styles.headerInner}>
          <Text style={styles.title}>{title}</Text>
          {rightAction}
        </View>
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.container}>{children}</View>
      </ScrollView>
    </>
  );

  if (Platform.OS === 'web') {
    return <View style={[styles.screen, styles.webSafeArea]}>{content}</View>;
  }

  return <SafeAreaView style={styles.screen} edges={['top']}>{content}</SafeAreaView>;
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.background },
  webSafeArea: { paddingTop: 'env(safe-area-inset-top)' as DimensionValue },
  header: { minHeight: 66, borderBottomWidth: 1, borderBottomColor: palette.border, paddingHorizontal: 20, justifyContent: 'center', backgroundColor: palette.background },
  headerInner: { width: '100%', maxWidth: 460, minHeight: 54, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { color: palette.text, fontSize: 20, letterSpacing: -0.3, fontWeight: '700' },
  content: { paddingHorizontal: 16, paddingTop: 18, paddingBottom: 32 },
  container: { width: '100%', maxWidth: 460, alignSelf: 'center', gap: 4 },
});
