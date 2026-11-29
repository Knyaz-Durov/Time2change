import type { PropsWithChildren, ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { palette } from '@/shared/theme/palette';

type Props = PropsWithChildren<{ title: string; rightAction?: ReactNode }>;
export function Screen({ title, rightAction, children }: Props) {
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        {rightAction}
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.container}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.background },
  header: { minHeight: 62, borderBottomWidth: 1, borderBottomColor: '#272b33', paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { color: palette.text, fontSize: 15, fontWeight: '600' },
  content: { paddingHorizontal: 14, paddingTop: 20, paddingBottom: 28 },
  container: { width: '100%', maxWidth: 430, alignSelf: 'center' },
});
