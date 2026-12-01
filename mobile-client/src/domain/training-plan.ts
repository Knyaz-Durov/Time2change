import type { PlannedExercise, TrainingDay, Weekday, WorkoutPrograms } from './types';

export const WEEKDAYS = [
  { day: 1, short: 'Пн', label: 'Понедельник' },
  { day: 2, short: 'Вт', label: 'Вторник' },
  { day: 3, short: 'Ср', label: 'Среда' },
  { day: 4, short: 'Чт', label: 'Четверг' },
  { day: 5, short: 'Пт', label: 'Пятница' },
  { day: 6, short: 'Сб', label: 'Суббота' },
  { day: 0, short: 'Вс', label: 'Воскресенье' },
] as const;

export const DEFAULT_WORKOUT_PROGRAMS: WorkoutPrograms = {
  1: {
    title: 'Грудь + плечи',
    exercises: [
      { id: 'mon-incline-dumbbell', name: 'Жим гантелей на наклонной скамье', sets: 3, reps: '8–12' },
      { id: 'mon-barbell-bench', name: 'Жим штанги лёжа', sets: 3, reps: '8–10' },
      { id: 'mon-dumbbell-fly', name: 'Разведения гантелей лёжа', sets: 2, reps: '12–15' },
      { id: 'mon-lateral-raise', name: 'Махи гантелями в стороны', sets: 3, reps: '12–20' },
      { id: 'mon-pushdown', name: 'Разгибание рук на верхнем блоке', sets: 2, reps: '10–15' },
    ],
  },
  2: {
    title: 'Спина + бицепс',
    exercises: [
      { id: 'tue-pull-up', name: 'Подтягивания', sets: 3, reps: 'максимум', note: '2 повтора в запасе' },
      { id: 'tue-lat-pulldown', name: 'Тяга верхнего блока', sets: 3, reps: '8–12' },
      { id: 'tue-cable-row', name: 'Горизонтальная тяга блока', sets: 3, reps: '8–12' },
      { id: 'tue-dumbbell-row', name: 'Тяга гантели одной рукой с опорой', sets: 2, reps: '10–12' },
      { id: 'tue-dumbbell-curl', name: 'Сгибания гантелей на бицепс', sets: 3, reps: '10–12' },
    ],
  },
  4: {
    title: 'Верх груди + плечи',
    exercises: [
      { id: 'thu-incline-barbell', name: 'Жим штанги под наклоном', sets: 3, reps: '6–10' },
      { id: 'thu-seated-dumbbell', name: 'Жим гантелей сидя', sets: 3, reps: '8–12' },
      { id: 'thu-cable-fly', name: 'Сведения рук в блоке', sets: 2, reps: '12–15' },
      { id: 'thu-lateral-raise', name: 'Махи гантелями в стороны', sets: 3, reps: '12–20' },
      { id: 'thu-reverse-fly', name: 'Обратные разведения гантелей', sets: 2, reps: '12–15' },
    ],
  },
  5: {
    title: 'Руки',
    exercises: [
      { id: 'fri-barbell-curl', name: 'Подъём штанги на бицепс', sets: 3, reps: '8–12' },
      { id: 'fri-hammer-curl', name: 'Молотковые сгибания', sets: 3, reps: '10–12' },
      { id: 'fri-pushdown', name: 'Разгибание рук на верхнем блоке', sets: 3, reps: '10–15' },
      { id: 'fri-dumbbell-extension', name: 'Французский жим с гантелью', sets: 2, reps: '10–12' },
      { id: 'fri-preacher-curl', name: 'Сгибание рук с опорой', sets: 2, reps: '12–15' },
    ],
  },
  6: {
    title: 'Ноги + пресс',
    exercises: [
      { id: 'sat-split-squat', name: 'Болгарские выпады', sets: 3, reps: '10–12' },
      { id: 'sat-leg-extension', name: 'Разгибания ног', sets: 3, reps: '12–15' },
      { id: 'sat-hip-thrust', name: 'Ягодичный мост со штангой', sets: 3, reps: '10–15' },
      { id: 'sat-calf-raise', name: 'Подъёмы на носки', sets: 3, reps: '15–20' },
      { id: 'sat-knee-raise', name: 'Подъёмы коленей в висе', sets: 3, reps: '10–15' },
      { id: 'sat-crunch', name: 'Скручивания', sets: 2, reps: '15–20' },
    ],
  },
};

export const DEFAULT_TRAINING_WEEKDAYS = WEEKDAYS.map(({ day }) => day).filter((day) => DEFAULT_WORKOUT_PROGRAMS[day]);
export function plannedExerciseNames(programs: WorkoutPrograms): string[] {
  return [...new Set(WEEKDAYS.flatMap(({ day }) => programs[day]?.exercises.map(({ name }) => name) ?? []))];
}

export const MAX_WORKOUT_SETS = 30;

export function isPlannedExercise(value: unknown): value is PlannedExercise {
  if (!value || typeof value !== 'object') return false;
  const { id, name, sets, reps, note } = value as Partial<PlannedExercise>;
  if (typeof id !== 'string' || id.length === 0 || typeof name !== 'string' || name.trim().length === 0
    || typeof sets !== 'number' || !Number.isInteger(sets) || sets < 1 || sets > MAX_WORKOUT_SETS
    || typeof reps !== 'string' || (note !== undefined && typeof note !== 'string')) return false;
  if (reps === 'максимум') return true;
  const match = /^(\d+)(?:\s*[-–—]\s*(\d+))?$/.exec(reps);
  if (!match) return false;
  const min = Number(match[1]);
  const max = Number(match[2] ?? match[1]);
  return Number.isSafeInteger(min) && Number.isSafeInteger(max) && min > 0 && max >= min;
}

export function isWorkoutProgram(value: unknown): value is NonNullable<WorkoutPrograms[Weekday]> {
  if (!value || typeof value !== 'object') return false;
  const { title, exercises } = value as { title?: unknown; exercises?: unknown };
  return typeof title === 'string' && Array.isArray(exercises) && exercises.every(isPlannedExercise)
    && (exercises.length === 0 || title.trim().length > 0)
    && new Set(exercises.map(({ id }) => id)).size === exercises.length;
}

export function isWeekday(value: unknown): value is Weekday {
  return WEEKDAYS.some(({ day }) => day === value);
}

export function trainingForDate(
  date: string, trainingWeekdays: readonly Weekday[], programs: WorkoutPrograms, override?: TrainingDay,
) {
  const weekday = new Date(`${date}T12:00:00`).getDay() as Weekday;
  const scheduledDayType: TrainingDay = trainingWeekdays.includes(weekday) ? 'training' : 'rest';
  const dayType = override ?? scheduledDayType;
  return { scheduledDayType, dayType, workout: dayType === 'training' ? programs[weekday] : undefined };
}
