import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { apiOrigin, isSession, type Session } from './account-api';

const SESSION_KEY = 'time2change.session.v1';

export async function loadSession(): Promise<Session | null> {
  if (Platform.OS === 'web' || !apiOrigin) return null;
  const raw = await SecureStore.getItemAsync(SESSION_KEY);
  if (raw === null) return null;
  const value: unknown = JSON.parse(raw);
  return isSession(value) ? value : null;
}

export async function storeSession(session: Session | null): Promise<void> {
  // The web session only lives in the mounted provider.
  if (Platform.OS === 'web') return;
  if (session) await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));
  else await SecureStore.deleteItemAsync(SESSION_KEY);
}
