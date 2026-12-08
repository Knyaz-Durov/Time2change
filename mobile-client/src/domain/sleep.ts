import type { SleepSession } from './types';

export type SleepEntryFields = { date: string; time: string };
export type SleepEntryDraft = { bedtime: SleepEntryFields; wakeUp: SleepEntryFields };

function localTimestamp({ date, time }: SleepEntryFields): number {
  const dateParts = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(date);
  const timeParts = /^(\d{2}):(\d{2})$/.exec(time);
  if (!dateParts || !timeParts) return NaN;
  const [, day, month, year] = dateParts.map(Number);
  const [, hour, minute] = timeParts.map(Number);
  const local = new Date(year, month - 1, day, hour, minute);
  // Date normalizes impossible calendar dates and skipped local times at DST transitions.
  if (local.getFullYear() !== year || local.getMonth() !== month - 1 || local.getDate() !== day
    || local.getHours() !== hour || local.getMinutes() !== minute) return NaN;
  return local.getTime();
}

type SleepEntryResult = { error: string } | { interval: { startedAt: string; endedAt: string } };

export function readSleepEntry(draft: SleepEntryDraft, history: readonly SleepSession[], now = Date.now()): SleepEntryResult {
  const start = localTimestamp(draft.bedtime);
  const end = localTimestamp(draft.wakeUp);
  if (!Number.isFinite(start)) return { error: 'Проверь дату и время засыпания.' };
  if (!Number.isFinite(end)) return { error: 'Проверь дату и время пробуждения.' };
  if (end <= start) return { error: 'Пробуждение должно быть позже засыпания. Проверь обе даты.' };
  if (end > now) return { error: 'Нельзя записать сон в будущем.' };
  const overlaps = history.some(session => Date.parse(session.startedAt) < end
    && (session.endedAt === null || start < Date.parse(session.endedAt)));
  if (overlaps) return { error: 'Это время пересекается с другой записью сна.' };
  return { interval: { startedAt: new Date(start).toISOString(), endedAt: new Date(end).toISOString() } };
}
