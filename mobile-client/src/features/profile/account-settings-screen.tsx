import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { TrainingReminderSettings } from '@/features/notifications/training-reminder-settings';
import { Screen } from '@/shared/ui/screen';
import { palette } from '@/shared/theme/palette';
import { LocalAccountCard } from './local-account-card';

export default function AccountSettingsScreen() {
  return (
    <Screen title="Настройки профиля" rightAction={
      <Link href="/profile" dismissTo asChild>
        <Pressable style={styles.backButton} accessibilityRole="link" accessibilityLabel="Назад в профиль">
          <Text style={styles.backText}>Назад</Text>
        </Pressable>
      </Link>
    }>
      <View style={styles.section}>
        <Text style={styles.heading}>Аккаунт</Text>
        <Text style={styles.caption}>Имя, вход и синхронизация данных</Text>
        <LocalAccountCard initiallyExpanded />
      </View>
      <TrainingReminderSettings />
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: 5, marginBottom: 8 },
  heading: { color: palette.text, fontSize: 20, fontWeight: '700' },
  caption: { color: palette.muted, fontSize: 13, lineHeight: 19, marginBottom: 4 },
  backButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 },
  backText: { color: palette.blue, fontSize: 14, fontWeight: '700' },
});
