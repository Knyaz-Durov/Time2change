import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRef, useState, type ElementRef } from 'react';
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
  const timeRef = useRef<ElementRef<typeof TextInput>>(null);
  return (
    <View style={styles.event}>
      <Text style={styles.eventTime}>{label}</Text>
      <View style={styles.formRow}>
        <TextInput value={fields.date} placeholder="ДД.ММ.ГГГГ" accessibilityLabel={`Дата — ${label}`}
          inputMode="numeric" placeholderTextColor={palette.muted} style={[styles.input, styles.dateInput]}
          returnKeyType="next" onSubmitEditing={() => timeRef.current?.focus()}
          onChangeText={value => {
            const digits = value.replace(/\D/g, '').slice(0, 8);
            onChange({ ...fields, date: [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('.') });
          }} />
        <TextInput ref={timeRef} value={fields.time} placeholder="ЧЧ:ММ" accessibilityLabel={`Время — ${label}`}
          inputMode="numeric" placeholderTextColor={palette.muted} style={styles.input}
          keyboardType="number-pad" returnKeyType="done"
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
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const dateText = (date: Date) => dateKey(date).split('-').reverse().join('.');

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
      <View style={styles.dateShortcuts}>
        <Pressable style={styles.shortcut} onPress={() => change('bedtime', { ...draft.bedtime, date: dateText(yesterday) })} accessibilityRole="button"><Text style={styles.shortcutText}>Вчера</Text></Pressable>
        <Pressable style={styles.shortcut} onPress={() => change('bedtime', { ...draft.bedtime, date: dateText(today) })} accessibilityRole="button"><Text style={styles.shortcutText}>Сегодня</Text></Pressable>
      </View>
      <SleepMomentFields label="Пробуждение" fields={draft.wakeUp} onChange={fields => change('wakeUp', fields)} />
      <View style={styles.dateShortcuts}>
        <Pressable style={styles.shortcut} onPress={() => change('wakeUp', { ...draft.wakeUp, date: dateText(yesterday) })} accessibilityRole="button"><Text style={styles.shortcutText}>Вчера</Text></Pressable>
        <Pressable style={styles.shortcut} onPress={() => change('wakeUp', { ...draft.wakeUp, date: dateText(today) })} accessibilityRole="button"><Text style={styles.shortcutText}>Сегодня</Text></Pressable>
      </View>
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
        <Text style={styles.prompt}>{active ? `Сон начался ${dateTime(active.startedAt)}` : history[0]?.endedAt ? `Последнее пробуждение ${dateTime(history[0].endedAt)}` : 'Записывай засыпание и пробуждение, чтобы видеть свой режим.'}</Text>
        <Pressable
          style={[styles.button, active && styles.wakeButton]}
          onPress={active ? endSleep : startSleep}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>{active ? 'Проснулся' : 'Заснул'}</Text>
        </Pressable>
        {enteringManually ? <ManualSleepEntry onClose={() => setEnteringManually(false)} /> : (
          <Pressable style={styles.manualAction} onPress={() => setEnteringManually(true)} accessibilityRole="button">
            <Text style={styles.cancelButtonText}>Ввести время вручную</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.historyHeading}>
        <Text style={styles.sectionTitle}>История сна</Text>
        <Text style={styles.historyCount}>{history.length}</Text>
      </View>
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
  actionCard: { alignItems: 'center', backgroundColor: palette.surface, borderColor: palette.border, borderWidth: 1, borderRadius: 22, paddingHorizontal: 20, paddingVertical: 24, gap: 12, marginBottom: 22 },
  prompt: { color: palette.muted, fontSize: 14, lineHeight: 21, textAlign: 'center' },
  button: { width: '100%', minHeight: 56, alignItems: 'center', justifyContent: 'center', borderRadius: 16, paddingHorizontal: 20, backgroundColor: palette.accent },
  wakeButton: { backgroundColor: palette.accentSoft },
  buttonText: { color: palette.onAccent, fontSize: 15, fontWeight: '700' },
  dateShortcuts: { flexDirection: 'row', gap: 7 },
  shortcut: { minHeight: 34, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 10, backgroundColor: palette.accentSoft },
  shortcutText: { color: palette.text, fontSize: 13, fontWeight: '600' },
  manualAction: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 12, backgroundColor: palette.surfaceRaised },
  manualForm: { alignSelf: 'stretch', borderTopWidth: 1, borderTopColor: palette.border, paddingTop: 16, gap: 16 },
  formRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { flexGrow: 1, minWidth: 82, minHeight: 50, paddingHorizontal: 14, borderRadius: 13, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surfaceRaised, color: palette.text, fontSize: 16, fontVariant: ['tabular-nums'] },
  dateInput: { minWidth: 128 },
  saveButton: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 20, borderRadius: 13, backgroundColor: palette.accent },
  error: { fontSize: 14, color: palette.orange },
  historyHeading: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  sectionTitle: { color: palette.text, fontSize: 19, fontWeight: '700' },
  historyCount: { color: palette.muted, fontSize: 12, backgroundColor: palette.surfaceRaised, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 10 },
  row: { padding: 17, marginBottom: 10, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border, borderRadius: 17, gap: 14 },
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
