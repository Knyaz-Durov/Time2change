import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useState } from 'react';
import { useAppStore } from '@/state/app-store';
import { palette } from '@/shared/theme/palette';
import { Screen } from '@/shared/ui/screen';
import { dateKey } from '@/shared/lib/date';
import type { SleepEntryDraft, SleepEntryFields } from '@/domain/sleep';
import type { SleepSession } from '@/domain/types';

function dateTime(value: string): string {
  return new Date(value).toLocaleString('ru-RU', {
    day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function SleepMomentFields({ label, fields, onChange }: {
  label: string;
  fields: SleepEntryFields;
  onChange: (fields: SleepEntryFields) => void;
}) {
  return (
    <View style={styles.event}>
      <Text style={styles.eventTime}>{label}</Text>
      <View style={styles.formRow}>
        <TextInput value={fields.date} placeholder="ДД.ММ.ГГГГ" accessibilityLabel={`Дата — ${label}`}
          inputMode="numeric" placeholderTextColor={palette.muted} style={[styles.input, styles.dateInput]}
          onChangeText={value => {
            const digits = value.replace(/\D/g, '').slice(0, 8);
            onChange({ ...fields, date: [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('.') });
          }} />
        <TextInput value={fields.time} placeholder="ЧЧ:ММ" accessibilityLabel={`Время — ${label}`}
          inputMode="numeric" placeholderTextColor={palette.muted} style={styles.input}
          onChangeText={value => {
            const digits = value.replace(/\D/g, '').slice(0, 4);
            onChange({ ...fields, time: [digits.slice(0, 2), digits.slice(2)].filter(Boolean).join(':') });
          }} />
      </View>
    </View>
  );
}

function ManualSleepEntry({ onClose }: { onClose: () => void }) {
  const { addSleepEntry } = useAppStore();
  const [draft, setDraft] = useState<SleepEntryDraft>(() => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const fields = (day: Date) => ({ date: dateKey(day).split('-').reverse().join('.'), time: '' });
    return { bedtime: fields(yesterday), wakeUp: fields(today) };
  });
  const [error, setError] = useState<string | null>(null);

  function change(key: keyof SleepEntryDraft, fields: SleepEntryFields) {
    setDraft(current => ({ ...current, [key]: fields }));
    setError(null);
  }

  function save() {
    const message = addSleepEntry(draft);
    if (message) setError(message);
    else onClose();
  }

  return (
    <View style={styles.manualForm}>
      <SleepMomentFields label="Засыпание" fields={draft.bedtime} onChange={fields => change('bedtime', fields)} />
      <SleepMomentFields label="Пробуждение" fields={draft.wakeUp} onChange={fields => change('wakeUp', fields)} />
      {error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
      <View style={styles.formRow}>
        <Pressable style={styles.saveButton} onPress={save} accessibilityRole="button">
          <Text style={styles.buttonText}>Сохранить</Text>
        </Pressable>
        <Pressable style={styles.cancelButton} onPress={onClose} accessibilityRole="button">
          <Text style={styles.cancelButtonText}>Отмена</Text>
        </Pressable>
      </View>
    </View>
  );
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
  const [enteringManually, setEnteringManually] = useState(false);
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
        {enteringManually ? <ManualSleepEntry onClose={() => setEnteringManually(false)} /> : (
          <Pressable style={styles.manualAction} onPress={() => setEnteringManually(true)} accessibilityRole="button">
            <Text style={styles.cancelButtonText}>Ввести время вручную</Text>
          </Pressable>
        )}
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
  manualAction: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  manualForm: { alignSelf: 'stretch', borderTopWidth: 1, borderTopColor: palette.border, paddingTop: 16, gap: 14 },
  formRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { flexGrow: 1, minWidth: 82, minHeight: 44, paddingHorizontal: 12, borderRadius: 10, backgroundColor: palette.surfaceRaised, color: palette.text, fontSize: 16, fontVariant: ['tabular-nums'] },
  dateInput: { minWidth: 128 },
  saveButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 10, backgroundColor: palette.blue },
  error: { fontSize: 14, color: palette.orange },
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
