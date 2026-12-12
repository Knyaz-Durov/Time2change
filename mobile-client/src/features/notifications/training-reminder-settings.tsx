import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { WEEKDAYS } from '@/domain/training-plan';
import { palette } from '@/shared/theme/palette';
import { useAppStore } from '@/state/app-store';
import { remindersSupported, useTrainingReminders, validTime } from './training-reminders';

export function TrainingReminderSettings() {
  const { preferences, status, busy, save, retry } = useTrainingReminders();
  const { trainingWeekdays } = useAppStore();
  const [draft, setDraft] = useState<{ hour: string; minute: string } | null>(null);
  const [settingsError, setSettingsError] = useState(false);
  const [savedHour, savedMinute] = (preferences?.time ?? '').split(':');
  const hour = draft?.hour ?? savedHour;
  const minute = draft?.minute ?? savedMinute;
  const time = `${hour.padStart(2, '0')}:${(minute ?? '').padStart(2, '0')}`;
  const valid = !!hour && !!minute && validTime(time);
  const days = WEEKDAYS.filter(({ day }) => trainingWeekdays.includes(day)).map(({ short }) => short).join(', ');

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.title}>Напоминания о тренировках</Text>
        {remindersSupported && <Switch accessibilityLabel="Напоминания о тренировках" value={!!preferences?.enabled}
          disabled={!preferences || busy} onValueChange={enabled => { if (preferences) void save({ ...preferences, enabled }); }} />}
      </View>
      {!remindersSupported ? <Text style={styles.caption}>Напоминания доступны в приложении на Android и iOS.</Text> : <>
        <Text style={styles.caption}>{days ? `Дни по плану: ${days}` : 'Выбери дни в настройках тренировок, чтобы получать напоминания.'}</Text>
        {preferences && <>
          <View style={styles.row}>
            <Text style={styles.label}>Время напоминания о тренировке</Text>
            <View style={styles.clock}>
              <TextInput value={hour} onChangeText={value => setDraft({ hour: value.replace(/\D/g, ''), minute })}
                style={styles.input} selectTextOnFocus keyboardType="number-pad" maxLength={2} accessibilityLabel="Часы напоминания" />
              <Text style={styles.separator}>:</Text>
              <TextInput value={minute} onChangeText={value => setDraft({ hour, minute: value.replace(/\D/g, '') })}
                style={styles.input} selectTextOnFocus keyboardType="number-pad" maxLength={2} accessibilityLabel="Минуты напоминания" />
            </View>
          </View>
          <Text style={styles.caption}>По местному времени устройства.</Text>
          {draft && <>
            {!valid && <Text style={styles.caption}>Часы — от 0 до 23, минуты — от 0 до 59.</Text>}
            <Pressable style={styles.action} accessibilityRole="button" disabled={!valid || busy}
              onPress={async () => { if (await save({ ...preferences, time })) setDraft(null); }}>
              <Text style={[styles.actionText, (!valid || busy) && styles.disabled]}>Сохранить время</Text>
            </Pressable>
          </>}
        </>}
        {status === 'blocked' && <>
          <Text style={styles.caption}>Разреши уведомления о тренировках в настройках устройства.</Text>
          <Pressable style={styles.action} accessibilityRole="button" onPress={() => {
            setSettingsError(false);
            void Linking.openSettings().catch(() => setSettingsError(true));
          }}><Text style={styles.actionText}>Открыть настройки устройства</Text></Pressable>
          {settingsError && <Text style={styles.caption}>Открой системные настройки уведомлений для Time2change.</Text>}
        </>}
        {status === 'error' && <>
          <Text style={styles.caption}>Не удалось применить настройки напоминаний.</Text>
          <Pressable style={styles.action} accessibilityRole="button" onPress={retry}><Text style={styles.actionText}>Повторить проверку</Text></Pressable>
        </>}
      </>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 18, gap: 10, backgroundColor: palette.surface, borderRadius: 20, borderWidth: 1, borderColor: palette.border },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { flex: 1, fontSize: 17, fontWeight: '700', color: palette.text },
  caption: { color: palette.muted, fontSize: 13, lineHeight: 19 },
  label: { flex: 1, color: palette.text, fontSize: 15 },
  clock: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  separator: { color: palette.muted },
  input: { minWidth: 48, minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: palette.border, textAlign: 'center', color: palette.text, backgroundColor: palette.surfaceRaised, fontSize: 18, fontVariant: ['tabular-nums'] },
  action: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  actionText: { color: palette.blue, fontWeight: '600' },
  disabled: { color: palette.muted },
});
