import type { PropsWithChildren, ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View, type DimensionValue } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { palette } from '@/shared/theme/palette';

type Props = PropsWithChildren<{ title: string; rightAction?: ReactNode }>;
export function Screen({ title, rightAction, children }: Props) {
  const content = (
    <>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        {rightAction}
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.container}>{children}</View>
      </ScrollView>
    </>
  );

  if (Platform.OS === 'web') {
    return <View style={[styles.screen, styles.webSafeArea]}>{content}</View>;
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {content}
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.background },
  webSafeArea: { paddingTop: 'env(safe-area-inset-top)' as DimensionValue },
  header: { minHeight: 62, borderBottomWidth: 1, borderBottomColor: '#272b33', paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { color: palette.text, fontSize: 15, fontWeight: '600' },
  content: { paddingHorizontal: 14, paddingTop: 20, paddingBottom: 28 },
  container: { width: '100%', maxWidth: 430, alignSelf: 'center' },
});
