import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { AccountApiError, canonicalUsername, validPassword, validUsername, type AuthMode } from '@/data/account-api';
import { palette } from '@/shared/theme/palette';
import { useAppStore } from '@/state/app-store';
import type { SyncStatus } from '@/state/use-account-data';

const syncLabels: Record<SyncStatus, string> = {
  idle: '',
  pending: 'Ожидает синхронизации',
  syncing: 'Синхронизация…',
  synced: 'Синхронизировано',
  offline: 'Сервер недоступен. Записи сохранены на устройстве.',
  conflict: 'На сервере другая версия. Обе копии сохранены, синхронизация приостановлена.',
  expired: 'Сессия истекла. Войди снова для синхронизации.',
  'too-large': 'Превышен размер данных для синхронизации. Записи сохранены на устройстве.',
};

function authError(error: unknown): string {
  if (error instanceof AccountApiError) {
    if (error.status === 401) return 'Неверный ник или пароль.';
    if (error.status === 409) return 'Этот ник уже занят.';
    if (error.status === 429) return 'Слишком много попыток. Попробуй позже.';
    if (error.status === 400) return 'Проверь ник и пароль.';
  }
  return 'Не удалось войти. Проверь подключение и повтори.';
}

export function LocalAccountCard({ initiallyExpanded = false }: { initiallyExpanded?: boolean }) {
  const { nickname, updateNickname, account } = useAppStore();
  const [expanded, setExpanded] = useState(initiallyExpanded);
  const [draft, setDraft] = useState<string | null>(null);
  const [mode, setMode] = useState<AuthMode | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [confirmImport, setConfirmImport] = useState(false);

  const toggleAccount = () => {
    if (expanded) {
      setPassword('');
      setMode(null);
      setDraft(null);
      setConfirmImport(false);
    }
    setExpanded(!expanded);
  };

  const openAuth = (nextMode: AuthMode) => {
    const suggestion = canonicalUsername(account.username ?? nickname ?? '');
    setUsername((nextMode === 'register' && validUsername(suggestion)) || account.username ? suggestion : '');
    setPassword('');
    setDraft(null);
    setMessage('');
    setMode(nextMode);
  };

  const saveNickname = () => {
    if (draft && draft.trim()) updateNickname(draft.trim());
    setDraft(null);
  };

  const submitAuth = async () => {
    if (!mode || busy) return;
    const canonical = canonicalUsername(username);
    if (!validUsername(canonical)) {
      setMessage('Ник: от 3 до 32 символов. Подойдут русские и латинские буквы, цифры и . _ -');
      return;
    }
    if (!validPassword(password)) {
      setMessage('Пароль: от 8 до 128 символов.');
      return;
    }
    setMessage('');
    setBusy(true);
    try {
      await account.signIn(mode, { username: canonical, password });
      setMode(null);
    } catch (error) {
      setMessage(authError(error));
    } finally {
      setPassword('');
      setBusy(false);
    }
  };

  const signOut = async () => {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      await account.signOut();
    } catch {
      setMessage('Не удалось выйти. Попробуй ещё раз.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.nicknameRow}>
        <Text style={styles.nickname}>{nickname ?? account.username ?? 'Гость'}</Text>
      </View>
      {!initiallyExpanded && <Pressable
        style={styles.accountAction}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityHint="Открывает вход и синхронизацию аккаунта"
        onPress={toggleAccount}
      ><Text style={styles.caption}>{expanded ? 'Скрыть аккаунт и синхронизацию' : 'Аккаунт и синхронизация'}</Text></Pressable>}

      {expanded && <>
        <Text style={styles.caption}>Вход нужен только для синхронизации между устройствами. В гостевом режиме записи хранятся на этом устройстве.</Text>
        {draft === null ? (
          <View style={styles.actions}>
            {!account.username && account.serverConfigured && !mode && <>
              <Action label="Войти" onPress={() => openAuth('login')} />
              <Action label="Создать аккаунт" onPress={() => openAuth('register')} />
            </>}
            <Action label="Изменить имя" onPress={() => setDraft(nickname ?? account.username ?? '')} />
          </View>
        ) : (
          <>
            <TextInput style={styles.input} accessibilityLabel="Никнейм" value={draft} onChangeText={setDraft} maxLength={32} placeholder="Никнейм" placeholderTextColor={palette.muted} returnKeyType="done" onSubmitEditing={saveNickname} />
            <View style={styles.actions}>
              <Action label="Сохранить" onPress={saveNickname} />
              <Action label="Отмена" onPress={() => setDraft(null)} />
            </View>
          </>
        )}
        {account.username && !!syncLabels[account.syncStatus] && <Text style={styles.caption} accessibilityLiveRegion="polite">{syncLabels[account.syncStatus]}</Text>}
        {mode && account.serverConfigured ? (
          <>
            <TextInput style={styles.input} accessibilityLabel="Ник для входа" value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} autoComplete="username" maxLength={64} placeholder="Ник" placeholderTextColor={palette.muted} editable={!busy && !account.username} />
            <TextInput style={styles.input} accessibilityLabel="Пароль" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} maxLength={256} placeholder="Пароль" placeholderTextColor={palette.muted} returnKeyType="go" editable={!busy} onSubmitEditing={submitAuth} />
            <View style={styles.actions}>
              <Action label={busy ? 'Подключение…' : mode === 'login' ? 'Войти' : 'Создать аккаунт'} disabled={busy} onPress={submitAuth} />
              <Action label="Отмена" disabled={busy} onPress={() => { setPassword(''); setMessage(''); setMode(null); }} />
            </View>
          </>
        ) : (
          <View style={styles.actions}>
            {!account.username && <>
              <Action label="Войти" onPress={() => account.serverConfigured ? openAuth('login') : setMessage('Сервер аккаунтов не настроен.')} />
              {account.serverConfigured && <Action label="Создать аккаунт" onPress={() => openAuth('register')} />}
            </>}
            {account.username && <>
              {account.syncStatus === 'expired'
                ? <Action label="Войти снова" onPress={() => openAuth('login')} />
                : <Action label="Синхронизировать" disabled={busy || account.syncStatus === 'syncing'} onPress={account.syncNow} />}
              <Action label="Выйти" disabled={busy} onPress={signOut} />
            </>}
          </View>
        )}
        {!!message && <Text style={styles.caption} accessibilityLiveRegion="polite">{message}</Text>}
        {account.canImportGuest && (confirmImport ? (
          <>
            <Text style={styles.caption}>Скопировать гостевой дневник в этот аккаунт?</Text>
            <View style={styles.actions}>
              <Action label="Скопировать" disabled={busy} onPress={() => { setConfirmImport(false); account.importGuest(); }} />
              <Action label="Отмена" onPress={() => setConfirmImport(false)} />
            </View>
          </>
        ) : <Action label="Перенести записи гостя" disabled={busy} onPress={() => setConfirmImport(true)} />)}
      </>}
    </View>
  );
}

function Action({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable style={[styles.button, disabled && styles.disabled]} accessibilityRole="button" disabled={disabled} accessibilityState={{ disabled }} onPress={onPress}>
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: palette.surface, borderColor: palette.border, borderWidth: 1, borderRadius: 18, padding: 16, marginBottom: 16, gap: 8 },
  caption: { color: palette.muted, fontSize: 13, lineHeight: 19 },
  nicknameRow: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  accountAction: { minHeight: 32, justifyContent: 'center' },
  nickname: { color: palette.text, fontSize: 18, fontWeight: '700' },
  input: { color: palette.text, fontSize: 16, backgroundColor: palette.surfaceRaised, borderRadius: 12, paddingHorizontal: 12, minHeight: 44 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  button: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', backgroundColor: palette.surfaceRaised, borderRadius: 12, paddingHorizontal: 14 },
  buttonText: { color: palette.text, fontSize: 14, fontWeight: '700' },
  disabled: { opacity: 0.5 },
});
