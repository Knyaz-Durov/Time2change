import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';
import { useAppStore } from '@/state/app-store';
import { palette } from '@/shared/theme/palette';
import { Screen } from '@/shared/ui/screen';
import type { SleepSession } from '@/domain/types';

function dateTime(value: string): string {
  return new Date(value).toLocaleString('ru-RU', {
    day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function SleepRow({ session, deleting, onDeleteRequest, onDeleteConfirm, onDeleteCancel }: {
  session: SleepSession;
  deleting: boolean;
  onDeleteRequest: () => void;
  onDeleteConfirm: () => void;
  onDeleteCancel: () => void;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.event}>
        <Text style={styles.eventLabel}>Заснул</Text>
        <Text style={styles.eventTime}>{dateTime(session.startedAt)}</Text>
      </View>
      <View style={styles.event}>
        <Text style={styles.eventLabel}>Проснулся</Text>
        <Text style={styles.eventTime}>{session.endedAt ? dateTime(session.endedAt) : 'Ожидает отметки'}</Text>
      </View>
      {deleting ? (
        <View style={styles.confirmation} accessibilityLiveRegion="polite">
          <Text style={styles.confirmationText}>Удалить эту запись сна?</Text>
          <View style={styles.confirmationActions}>
            <Pressable style={styles.deleteButton} onPress={onDeleteConfirm} accessibilityRole="button" accessibilityLabel="Подтвердить удаление записи сна">
              <Text style={styles.deleteButtonText}>Удалить</Text>
            </Pressable>
            <Pressable style={styles.cancelButton} onPress={onDeleteCancel} accessibilityRole="button" accessibilityLabel="Отменить удаление записи сна">
              <Text style={styles.cancelButtonText}>Отмена</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable style={styles.removeAction} onPress={onDeleteRequest} accessibilityRole="button" accessibilityLabel={`Удалить запись сна от ${dateTime(session.startedAt)}`}>
          <Text style={styles.removeActionText}>Удалить запись</Text>
        </Pressable>
      )}
    </View>
  );
}

export function SleepScreen() {
  const { sleepSessions, startSleep, endSleep, removeSleepSession } = useAppStore();
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const active = sleepSessions.find((session) => session.endedAt === null) ?? null;
  const history = [...sleepSessions].sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt));

  return (
    <Screen title="Сон">
      <View style={styles.actionCard}>
        <Text style={styles.prompt}>{active ? 'Когда проснёшься, отметь это здесь' : 'Отметь сон, когда ложишься и когда просыпаешься'}</Text>
        <Pressable
          style={[styles.button, active && styles.wakeButton]}
          onPress={active ? endSleep : startSleep}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>{active ? 'Проснулся' : 'Заснул'}</Text>
        </Pressable>
        {active && <Text style={styles.activeTime}>Сон начался: {dateTime(active.startedAt)}</Text>}
      </View>

      <Text style={styles.sectionTitle}>Записи</Text>
      {history.length ? history.map((session) => <SleepRow
        key={session.id}
        session={session}
        deleting={pendingDeleteId === session.id}
        onDeleteRequest={() => setPendingDeleteId(session.id)}
        onDeleteConfirm={() => { removeSleepSession(session.id); setPendingDeleteId(null); }}
        onDeleteCancel={() => setPendingDeleteId(null)}
      />) : (
        <Text style={styles.empty}>Нажми «Заснул», когда ляжешь спать. Утром добавь отметку пробуждения.</Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  actionCard: { alignItems: 'center', backgroundColor: palette.surface, borderRadius: 20, paddingHorizontal: 20, paddingVertical: 24, gap: 12, marginBottom: 22 },
  prompt: { color: palette.muted, fontSize: 14, lineHeight: 21, textAlign: 'center' },
  button: { minWidth: 180, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 13, paddingHorizontal: 20, backgroundColor: palette.blue },
  wakeButton: { backgroundColor: '#b7791f' },
  buttonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  activeTime: { color: palette.muted, fontSize: 13, textAlign: 'center' },
  sectionTitle: { color: palette.text, fontSize: 19, fontWeight: '700', marginBottom: 10 },
  row: { padding: 15, marginBottom: 9, backgroundColor: palette.surface, borderRadius: 14, gap: 14 },
  confirmation: { borderTopWidth: 1, borderTopColor: palette.border, paddingTop: 12, gap: 10 },
  confirmationText: { color: palette.text, fontSize: 14, fontWeight: '600' },
  confirmationActions: { flexDirection: 'row', gap: 8 },
  removeAction: { alignSelf: 'flex-start', minHeight: 40, justifyContent: 'center', paddingHorizontal: 2 },
  removeActionText: { color: palette.muted, fontSize: 14, fontWeight: '600' },
  deleteButton: { minHeight: 40, justifyContent: 'center', borderRadius: 10, paddingHorizontal: 14, backgroundColor: '#7f1d1d' },
  deleteButtonText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  cancelButton: { minHeight: 40, justifyContent: 'center', borderRadius: 10, paddingHorizontal: 14, backgroundColor: palette.surfaceRaised },
  cancelButtonText: { color: palette.text, fontSize: 14, fontWeight: '600' },
  event: { gap: 4 },
  eventLabel: { color: palette.muted, fontSize: 12, fontWeight: '600' },
  eventTime: { color: palette.text, fontSize: 15, fontWeight: '600' },
  empty: { color: palette.muted, padding: 14, backgroundColor: palette.surface, borderRadius: 14, lineHeight: 20 },
});
