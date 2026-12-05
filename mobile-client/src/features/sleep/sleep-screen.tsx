import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppStore } from '@/state/app-store';
import { palette } from '@/shared/theme/palette';
import { Screen } from '@/shared/ui/screen';
import type { SleepSession } from '@/domain/types';

const minute = 60_000;

function durationLabel(milliseconds: number): string {
  const minutes = Math.max(0, Math.floor(milliseconds / minute));
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return hours > 0 ? `${hours} ч ${String(remainder).padStart(2, '0')} мин` : `${remainder} мин`;
}

function dateTime(value: string): string {
  return new Date(value).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function SleepRow({ session, now }: { session: SleepSession; now: number }) {
  const startedAt = Date.parse(session.startedAt);
  const endedAt = session.endedAt ? Date.parse(session.endedAt) : now;
  return (
    <View style={styles.row}>
      <View style={styles.rowHeading}>
        <Text style={styles.rowTitle}>{dateTime(session.startedAt)}</Text>
        <Text style={styles.rowDuration}>{durationLabel(endedAt - startedAt)}</Text>
      </View>
      <Text style={styles.muted}>{session.endedAt ? `Пробуждение · ${dateTime(session.endedAt)}` : 'Сон ещё не завершён'}</Text>
    </View>
  );
}

export function SleepScreen() {
  const { sleepSessions, startSleep, endSleep } = useAppStore();
  const [now, setNow] = useState(0);
  const active = sleepSessions.find((session) => session.endedAt === null) ?? null;
  const activeId = active?.id;

  useEffect(() => {
    const initialUpdate = setTimeout(() => setNow(Date.now()), 0);
    if (!activeId) return () => clearTimeout(initialUpdate);
    const timer = setInterval(() => setNow(Date.now()), minute);
    return () => {
      clearTimeout(initialUpdate);
      clearInterval(timer);
    };
  }, [activeId]);

  const history = [...sleepSessions].filter((session) => session.endedAt !== null).sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt));
  const recentWeek = history.filter((session) => now - Date.parse(session.startedAt) <= 7 * 24 * 60 * minute);
  const average = recentWeek.length
    ? recentWeek.reduce((sum, session) => sum + Date.parse(session.endedAt!) - Date.parse(session.startedAt), 0) / recentWeek.length
    : null;

  return (
    <Screen title="Сон">
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>ТРЕКЕР СНА</Text>
        <Text style={styles.duration}>{active ? durationLabel(now - Date.parse(active.startedAt)) : '—'}</Text>
        <Text style={styles.muted}>{active ? `Сон начался · ${dateTime(active.startedAt)}` : 'Отмечай начало и конец сна вручную'}</Text>
        <Pressable style={[styles.button, active && styles.wakeButton]} onPress={active ? endSleep : startSleep} accessibilityRole="button">
          <Text style={styles.buttonText}>{active ? 'Проснулся' : 'Лёг спать'}</Text>
        </Pressable>
      </View>

      <View style={styles.summary}>
        <Text style={styles.sectionTitle}>Последние 7 дней</Text>
        <Text style={styles.summaryValue}>{average === null ? 'Пока нет записей' : `В среднем ${durationLabel(average)} · ${recentWeek.length} ${recentWeek.length === 1 ? 'ночь' : recentWeek.length < 5 ? 'ночи' : 'ночей'}`}</Text>
      </View>

      <Text style={styles.sectionTitle}>История</Text>
      {history.length ? history.slice(0, 30).map((session) => <SleepRow key={session.id} session={session} now={now} />) : (
        <Text style={styles.empty}>Заверши первую запись сна, и здесь появится история.</Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', backgroundColor: palette.surface, borderRadius: 20, paddingHorizontal: 20, paddingVertical: 28, gap: 12, marginBottom: 20 },
  eyebrow: { color: palette.muted, fontSize: 11, letterSpacing: 1.4, fontWeight: '700' },
  duration: { color: palette.text, fontSize: 38, fontWeight: '700', fontVariant: ['tabular-nums'] },
  muted: { color: palette.muted, fontSize: 13, textAlign: 'center' },
  button: { minWidth: 180, alignItems: 'center', borderRadius: 13, paddingHorizontal: 20, paddingVertical: 13, marginTop: 6, backgroundColor: palette.blue },
  wakeButton: { backgroundColor: '#b7791f' },
  buttonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  summary: { backgroundColor: palette.surface, borderRadius: 15, padding: 16, gap: 8, marginBottom: 22 },
  sectionTitle: { color: palette.text, fontSize: 17, fontWeight: '700', marginBottom: 10 },
  summaryValue: { color: palette.muted, fontSize: 14 },
  row: { padding: 15, marginBottom: 9, backgroundColor: palette.surface, borderRadius: 14, gap: 7 },
  rowHeading: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  rowTitle: { color: palette.text, fontSize: 14, fontWeight: '600' },
  rowDuration: { color: palette.green, fontSize: 14, fontWeight: '700' },
  empty: { color: palette.muted, padding: 14, backgroundColor: palette.surface, borderRadius: 14, lineHeight: 20 },
});
