import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { palette } from '@/shared/theme/palette';

const NICKNAME_KEY = 'time2change:profile-nickname:v1';
const MAX_NICKNAME_LENGTH = 32;

export function LocalAccountCard() {
  const [nickname, setNickname] = useState<string | null>(null);
  const [loadStatus, setLoadStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(NICKNAME_KEY).then((value) => {
      if (!active) return;
      setNickname(value?.trim() || null);
      setLoadStatus('ready');
    }).catch(() => {
      if (active) setLoadStatus('error');
    });
    return () => { active = false; };
  }, [loadAttempt]);

  const nextNickname = draft?.trim() ?? '';
  const canSave = nextNickname.length > 0 && nextNickname.length <= MAX_NICKNAME_LENGTH && !saving;
  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    setSaveError(false);
    try {
      await AsyncStorage.setItem(NICKNAME_KEY, nextNickname);
      setNickname(nextNickname);
      setDraft(null);
    } catch {
      setSaveError(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.card}>
      {loadStatus === 'loading' && <Text style={styles.caption}>Загружаем никнейм…</Text>}
      {loadStatus === 'error' && (
        <>
          <Text style={styles.caption} accessibilityLiveRegion="polite">Не удалось загрузить никнейм.</Text>
          <Pressable
            style={styles.secondary}
            accessibilityRole="button"
            onPress={() => {
              setLoadStatus('loading');
              setLoadAttempt((attempt) => attempt + 1);
            }}>
            <Text style={styles.buttonText}>Повторить</Text>
          </Pressable>
        </>
      )}
      {loadStatus === 'ready' && (draft === null ? (
        <Pressable
          style={styles.nicknameAction}
          accessibilityRole="button"
          accessibilityHint="Открывает редактирование никнейма"
          onPress={() => setDraft(nickname ?? '')}>
          <Text style={styles.nickname}>{nickname ?? 'Гость'}</Text>
        </Pressable>
      ) : (
        <>
          <Text style={styles.caption}>Никнейм</Text>
          <TextInput
            style={styles.input}
            accessibilityLabel="Никнейм"
            value={draft}
            onChangeText={setDraft}
            placeholder="Как к вам обращаться?"
            placeholderTextColor={palette.muted}
            maxLength={MAX_NICKNAME_LENGTH}
            autoCorrect={false}
            editable={!saving}
            returnKeyType="done"
            onSubmitEditing={save}
          />
          {saveError && (
            <Text style={styles.caption} accessibilityLiveRegion="polite">
              Не удалось сохранить никнейм. Попробуйте ещё раз.
            </Text>
          )}
          <View style={styles.actions}>
            <Pressable
              style={[styles.primary, !canSave && styles.disabled]}
              accessibilityRole="button"
              accessibilityState={{ disabled: !canSave, busy: saving }}
              disabled={!canSave}
              onPress={save}>
              <Text style={styles.buttonText}>{saving ? 'Сохраняем…' : 'Сохранить'}</Text>
            </Pressable>
            <Pressable
              style={styles.secondary}
              accessibilityRole="button"
              disabled={saving}
              onPress={() => {
                setSaveError(false);
                setDraft(null);
              }}>
              <Text style={styles.buttonText}>Отмена</Text>
            </Pressable>
          </View>
        </>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: palette.surface, borderColor: palette.border, borderWidth: 1, borderRadius: 18, padding: 16, marginBottom: 16, gap: 8 },
  caption: { color: palette.muted, fontSize: 13, lineHeight: 19 },
  nicknameAction: { minHeight: 44, justifyContent: 'center' },
  nickname: { color: palette.text, fontSize: 18, fontWeight: '700' },
  input: { color: palette.text, fontSize: 16, backgroundColor: palette.surfaceRaised, borderRadius: 12, paddingHorizontal: 12, minHeight: 44 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  primary: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', backgroundColor: '#263f66', borderRadius: 12, paddingHorizontal: 14 },
  secondary: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', backgroundColor: palette.surfaceRaised, borderRadius: 12, paddingHorizontal: 14 },
  buttonText: { color: palette.text, fontSize: 14, fontWeight: '700' },
  disabled: { opacity: 0.5 },
});
