import type { PropsWithChildren } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { palette } from '@/shared/theme/palette';

type Props = PropsWithChildren<{ title: string; caption?: string; onClose: () => void }>;

export function WorkoutModal({ title, caption, onClose, children }: Props) {
  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessible={false} />
        <View style={styles.panel} accessibilityViewIsModal>
          <View style={styles.header}>
            <View style={styles.heading}>
              <Text style={styles.title}>{title}</Text>
              {!!caption && <Text style={workoutStyles.caption}>{caption}</Text>}
            </View>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Закрыть" hitSlop={8}>
              <Text style={styles.close}>✕</Text>
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', padding: 16, backgroundColor: '#000000aa' },
  panel: { backgroundColor: palette.surface, borderRadius: 22, padding: 18, width: '100%', maxWidth: 470, maxHeight: '92%', alignSelf: 'center', gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  heading: { flex: 1, gap: 3 },
  title: { color: palette.text, fontSize: 21, fontWeight: '700' },
  close: { color: palette.muted, fontSize: 22, padding: 4 },
  content: { gap: 12, paddingBottom: 4 },
});

export const workoutStyles = StyleSheet.create({
  caption: { color: palette.muted, fontSize: 13, lineHeight: 19 },
  input: { minHeight: 44, borderRadius: 12, paddingHorizontal: 10, color: palette.text, backgroundColor: palette.surfaceRaised },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  field: { flexBasis: 105, flexGrow: 1, gap: 4 },
  action: { minHeight: 44, paddingHorizontal: 12, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.surfaceRaised },
  actionText: { color: palette.text, fontWeight: '700', textAlign: 'center' },
  primary: { backgroundColor: palette.blue },
  disabled: { opacity: 0.45 },
  link: { color: '#bfdbfe', fontSize: 14, fontWeight: '600', paddingVertical: 8 },
  danger: { color: '#fca5a5', fontSize: 14, fontWeight: '600', paddingVertical: 8 },
});
