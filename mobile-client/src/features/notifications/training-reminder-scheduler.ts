import {
  AndroidImportance, IosAuthorizationStatus, SchedulableTriggerInputTypes, cancelScheduledNotificationAsync,
  getAllScheduledNotificationsAsync, getPermissionsAsync, requestPermissionsAsync, scheduleNotificationAsync,
  setNotificationChannelAsync, setNotificationHandler, type NotificationPermissionsStatus,
} from 'expo-notifications';
import { Platform } from 'react-native';
import type { Weekday } from '@/domain/types';

const channelId = 'training-reminders';
const prefix = 'time2change:training:v1:';

setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

async function hasPermission(request: boolean) {
  if (Platform.OS === 'android') {
    const channel = await setNotificationChannelAsync(channelId, {
      name: 'Напоминания о тренировках', importance: AndroidImportance.DEFAULT, sound: 'default',
    });
    if (channel?.importance === AndroidImportance.NONE) return false;
  }
  const allowed = (permissions: NotificationPermissionsStatus) => permissions.granted
    || permissions.ios?.status === IosAuthorizationStatus.PROVISIONAL;
  const permissions = await getPermissionsAsync();
  if (allowed(permissions)) return true;
  if (!request || !permissions.canAskAgain) return false;
  return allowed(await requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } }));
}

export function requestTrainingPermission() {
  return hasPermission(true);
}

async function reconcile(enabled: boolean, time: string, days: readonly Weekday[]) {
  const allowed = enabled && await hasPermission(false);
  const desired = new Map<string, Weekday>((allowed ? days : []).map(day => [`${prefix}${day}:${time}`, day] as const));
  const scheduled = await getAllScheduledNotificationsAsync();
  for (const { identifier } of scheduled) {
    if (!identifier.startsWith(prefix)) continue;
    if (!desired.delete(identifier)) await cancelScheduledNotificationAsync(identifier);
  }
  const [hour, minute] = time.split(':').map(Number);
  for (const [identifier, day] of desired) {
    await scheduleNotificationAsync({
      identifier,
      content: { title: 'Пора на тренировку', body: 'Сегодня тренировочный день по твоему плану.', sound: 'default' },
      trigger: { type: SchedulableTriggerInputTypes.WEEKLY, weekday: day + 1, hour, minute, channelId },
    });
  }
  return enabled && !allowed ? 'blocked' as const : 'ready' as const;
}

// A plan change or a workspace switch can arrive while a native schedule update is in flight.
let queue = Promise.resolve();
export function syncTrainingReminders(enabled: boolean, time: string, days: readonly Weekday[]) {
  const operation = queue.then(() => reconcile(enabled, time, days));
  queue = operation.then(() => {}, () => {});
  return operation;
}
