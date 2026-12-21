import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { AccountApiError } from '@/data/account-api';
import type { FoodPhotoMode, FoodPhotoResult } from '@/data/food-photo-api';
import type { DishInput } from '@/domain/types';
import { palette } from '@/shared/theme/palette';
import { useAppStore } from '@/state/app-store';
import { DishForm } from './dish-form';
import { RecipeBuilder } from './recipe-builder';

async function encodeWebPhoto(uri: string): Promise<string> {
  const image = new window.Image();
  image.src = uri;
  await image.decode();
  const ratio = Math.min(1, 2000 / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Photo canvas unavailable');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.85).split(',')[1] ?? '';
}

function messageFor(error: unknown): string {
  if (error instanceof AccountApiError) {
    switch (error.status) {
      case 400: return 'Этот снимок не удалось прочитать. Выбери другое фото.';
      case 401: return 'Войди в аккаунт заново, чтобы распознать фото.';
      case 413: return 'Фото слишком большое. Попробуй сделать снимок меньшего размера.';
      case 429: return 'Достигнут лимит распознавания. Попробуй позже.';
      case 503: return 'Распознавание сейчас недоступно на сервере.';
      case 504: return 'Распознавание заняло слишком много времени. Попробуй ещё раз.';
    }
  }
  return 'Не удалось обработать фото. Проверь подключение или выбери другой снимок.';
}

export function FoodPhotoForm({ onSubmit }: { onSubmit: (dish: DishInput) => void }) {
  const { account } = useAppStore();
  const [mode, setMode] = useState<FoodPhotoMode>('meal');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<FoodPhotoResult | null>(null);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);

  async function pickPhoto(source: 'camera' | 'gallery') {
    if (active.current) return;
    const request = new AbortController();
    active.current = request;
    setError('');
    setBusy(true);
    try {
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (request.signal.aborted) return;
        if (!permission.granted) {
          setError('Камера недоступна. Разреши доступ в настройках устройства или выбери фото из галереи.');
          return;
        }
      }
      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ['images'],
        base64: Platform.OS !== 'web',
        quality: 0.75,
      };
      const selection = source === 'camera'
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
      if (selection.canceled) return;
      const asset = selection.assets[0];
      if (!asset) throw new Error('Photo was not selected');
      let base64 = asset.base64;
      if (Platform.OS === 'web') {
        try {
          if (!request.signal.aborted) base64 = await encodeWebPhoto(asset.uri);
        } finally {
          URL.revokeObjectURL(asset.uri);
        }
      }
      if (request.signal.aborted) return;
      if (!base64) throw new Error('Photo data unavailable');
      const recognized = await account.analyzeFoodPhoto(base64, mode, request.signal);
      if (request.signal.aborted) return;
      if (recognized.kind === 'unknown') {
        setError(mode === 'label'
          ? 'Не удалось прочитать КБЖУ на 100 г. Сними таблицу ближе, без бликов.'
          : 'Не удалось распознать продукты. Попробуй снять блюдо при хорошем свете.');
        return;
      }
      setResult(recognized);
    } catch (reason) {
      if (!request.signal.aborted) setError(messageFor(reason));
    } finally {
      if (active.current === request) {
        active.current = null;
        if (!request.signal.aborted) setBusy(false);
      }
    }
  }

  const cancel = () => {
    active.current?.abort();
    active.current = null;
    setBusy(false);
  };

  if (result?.kind === 'label' || result?.kind === 'meal') {
    return (
      <View style={styles.review}>
        <Pressable onPress={() => setResult(null)} accessibilityRole="button" style={styles.button}>
          <Text style={styles.buttonText}>Выбрать другое фото</Text>
        </Pressable>
        {result.kind === 'label'
          ? <DishForm photoLabel={result.label} onSubmit={onSubmit} />
          : <RecipeBuilder photoSuggestions={result.ingredients} onSubmit={onSubmit} />}
      </View>
    );
  }

  if (!account.serverConfigured || !account.username) {
    return <Text style={styles.hint}>{account.serverConfigured
      ? 'Войди в аккаунт в настройках профиля, чтобы распознавать фото.'
      : 'Распознавание фото пока не настроено для этой версии приложения.'}</Text>;
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Что на снимке?</Text>
      <View style={styles.modes}>
        {([['meal', 'Готовое блюдо'], ['label', 'Этикетка КБЖУ']] as const).map(([id, title]) => (
          <Pressable key={id} style={[styles.button, styles.mode, mode === id && styles.selected]}
            accessibilityRole="button" accessibilityState={{ selected: mode === id }} disabled={busy}
            onPress={() => { setError(''); setMode(id); }}>
            <Text style={styles.buttonText}>{title}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.hint}>{mode === 'meal'
        ? 'Сфотографируй блюдо целиком. Вес и продукты можно будет уточнить.'
        : 'Сними название продукта и таблицу КБЖУ на 100 г без бликов.'}</Text>
      <Text style={styles.hint}>Фото отправится в OpenAI для распознавания.</Text>
      {busy ? (
        <View style={styles.content} accessibilityLiveRegion="polite">
          <ActivityIndicator color={palette.accent} />
          <Text style={styles.hint}>Обрабатываем фото…</Text>
          <Pressable style={styles.button} onPress={cancel} accessibilityRole="button">
            <Text style={styles.buttonText}>Отмена</Text>
          </Pressable>
        </View>
      ) : (
        <>
          {Platform.OS !== 'web' && (
            <Pressable style={[styles.button, styles.primary]} onPress={() => void pickPhoto('camera')} accessibilityRole="button">
              <Text style={styles.buttonText}>Сфотографировать</Text>
            </Pressable>
          )}
          <Pressable style={[styles.button, Platform.OS === 'web' && styles.primary]} onPress={() => void pickPhoto('gallery')} accessibilityRole="button">
            <Text style={styles.buttonText}>Выбрать фото</Text>
          </Pressable>
        </>
      )}
      {error ? <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 12, paddingBottom: 8 },
  review: { flex: 1, minHeight: 0, gap: 10 },
  heading: { color: palette.text, fontSize: 17, fontWeight: '700' },
  hint: { color: palette.muted, fontSize: 14, lineHeight: 20 },
  error: { color: palette.orange, fontSize: 14, lineHeight: 20 },
  modes: { flexDirection: 'row', gap: 8 },
  mode: { flex: 1 },
  button: { minHeight: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.surfaceRaised, borderWidth: 1, borderColor: palette.border, borderRadius: 12, paddingHorizontal: 10 },
  selected: { backgroundColor: palette.accentSoft, borderColor: palette.accent },
  primary: { backgroundColor: palette.blue, borderColor: palette.blue },
  buttonText: { color: palette.text, fontWeight: '700', textAlign: 'center' },
});
