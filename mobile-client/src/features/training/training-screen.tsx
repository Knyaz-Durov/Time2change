import { Link } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { Screen } from '@/shared/ui/screen';
import { TodayWorkout } from './today-workout';
import { workoutStyles } from './workout-modal';

export default function TrainingScreen() {
  return (
    <Screen title="Тренировки" rightAction={
      <Link href="/training/settings" asChild>
        <Pressable style={workoutStyles.action} accessibilityRole="link">
          <Text style={workoutStyles.actionText}>Настройки</Text>
        </Pressable>
      </Link>
    }>
      <TodayWorkout />
    </Screen>
  );
}
