import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { palette } from '@/shared/theme/palette';

export default function TabLayout() {
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarStyle: {
        height: 64 + bottom,
        paddingTop: 8,
        paddingBottom: Math.max(bottom, 6),
        backgroundColor: palette.surface,
        borderTopColor: palette.border,
        borderTopWidth: 1,
      },
      tabBarActiveTintColor: palette.accent,
      tabBarInactiveTintColor: palette.muted,
      tabBarLabelStyle: { fontSize: 11, fontWeight: '600', marginHorizontal: 0 },
      tabBarItemStyle: { borderRadius: 14 },
    }}>
      <Tabs.Screen name="index" options={{
        title: 'Главная',
        tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" style={{ color }} size={size} />,
      }} />
      <Tabs.Screen name="training" options={{
        title: 'Тренировки',
        tabBarIcon: ({ color, size }) => <Ionicons name="barbell-outline" style={{ color }} size={size} />,
      }} />
      <Tabs.Screen name="calendar" options={{
        title: 'Календарь',
        tabBarIcon: ({ color, size }) => <Ionicons name="calendar-outline" style={{ color }} size={size} />,
      }} />
      <Tabs.Screen name="sleep" options={{
        title: 'Сон',
        tabBarIcon: ({ color, size }) => <Ionicons name="moon-outline" style={{ color }} size={size} />,
      }} />
      <Tabs.Screen name="profile" options={{
        title: 'Профиль',
        popToTopOnBlur: true,
        tabBarIcon: ({ color, size }) => <Ionicons name="person-outline" style={{ color }} size={size} />,
      }} />
    </Tabs>
  );
}
