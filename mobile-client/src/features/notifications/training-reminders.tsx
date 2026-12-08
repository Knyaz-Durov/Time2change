import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { AppState, Platform } from 'react-native';
import type { Weekday } from '@/domain/types';
import { useAppStore } from '@/state/app-store';

const storageKey = 'time2change:training-reminders:v1';
export const remindersSupported = Platform.OS === 'android' || Platform.OS === 'ios';
export const validTime = (time: string) => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time);
type Preferences = { enabled: boolean; time: string };
const defaults: Preferences = { enabled: false, time: '18:00' };

type State = {
  preferences: Preferences | null;
  status: 'ready' | 'blocked' | 'error';
  busy: boolean;
  save: (next: Preferences) => Promise<boolean>;
  retry: () => void;
};
const Context = createContext<State | null>(null);

async function loadPreferences(): Promise<Preferences> {
  const raw = await AsyncStorage.getItem(storageKey);
  if (!raw) return defaults;
  try {
    const saved = JSON.parse(raw);
    if (typeof saved?.enabled === 'boolean' && typeof saved.time === 'string' && validTime(saved.time)) {
      return { enabled: saved.enabled, time: saved.time };
    }
  } catch {
    // A truncated preference record can be replaced when the user next saves.
  }
  return defaults;
}

export function TrainingRemindersProvider({ children }: PropsWithChildren) {
  const { trainingWeekdays } = useAppStore();
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const [status, setStatus] = useState<State['status']>('ready');
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const [revision, setRevision] = useState(0);
  const retry = useCallback(() => setRevision(r => r + 1), []);
  // Snapshots from account sync can contain new arrays with the same weekdays.
  const daysKey = [...trainingWeekdays].sort().join(',');

  useEffect(() => {
    if (!remindersSupported || preferences) return;
    let current = true;
    loadPreferences().then(value => { if (current) setPreferences(value); }, () => { if (current) setStatus('error'); });
    return () => { current = false; };
  }, [preferences, revision]);

  useEffect(() => {
    if (!remindersSupported) return;
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') retry(); });
    return () => subscription.remove();
  }, [retry]);

  useEffect(() => {
    if (!remindersSupported || !preferences) return;
    let current = true;
    const days = daysKey ? daysKey.split(',').map(Number) as Weekday[] : [];
    async function sync() {
      const scheduler = await import('./training-reminder-scheduler');
      if (!current || !preferences) return;
      const result = await scheduler.syncTrainingReminders(preferences.enabled, preferences.time, days);
      if (current) setStatus(result);
    }
    void sync().catch(() => { if (current) setStatus('error'); });
    return () => { current = false; };
  }, [daysKey, preferences, revision]);

  async function save(next: Preferences) {
    if (!preferences || saving.current || !validTime(next.time)) return false;
    saving.current = true;
    setBusy(true);
    try {
      if (next.enabled && !preferences.enabled) {
        const scheduler = await import('./training-reminder-scheduler');
        await scheduler.requestTrainingPermission();
      }
      await AsyncStorage.setItem(storageKey, JSON.stringify(next));
      setPreferences(next);
      return true;
    } catch {
      setStatus('error');
      return false;
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return <Context.Provider value={{ preferences, status, busy, save, retry }}>{children}</Context.Provider>;
}

export function useTrainingReminders() {
  const value = useContext(Context);
  if (!value) throw new Error('TrainingRemindersProvider is missing');
  return value;
}
