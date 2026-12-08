import { Stack } from 'expo-router';
import { DarkTheme, ThemeProvider } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { palette } from '@/shared/theme/palette';
import { TrainingRemindersProvider } from '@/features/notifications/training-reminders';
import { AppStoreProvider } from '@/state/app-store';

const appTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: palette.background,
    card: palette.background,
    text: palette.text,
    border: palette.border,
    primary: palette.blue,
  },
};

export default function RootLayout() {
  return (
    <AppStoreProvider>
      <TrainingRemindersProvider>
        <ThemeProvider value={appTheme}>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
          </Stack>
          <StatusBar style="light" />
        </ThemeProvider>
      </TrainingRemindersProvider>
    </AppStoreProvider>
  );
}
