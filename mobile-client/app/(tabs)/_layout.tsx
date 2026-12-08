import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { palette } from '@/shared/theme/palette';

export default function TabLayout() {
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarStyle: { backgroundColor: palette.background, borderTopColor: palette.border },
      tabBarActiveTintColor: palette.blue,
      tabBarInactiveTintColor: palette.muted,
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
