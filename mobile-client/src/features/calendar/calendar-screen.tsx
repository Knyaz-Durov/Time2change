import { useMemo, useState } from 'react';
import { dateKey } from '@/shared/lib/date';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/shared/ui/screen';
import { palette } from '@/shared/theme/palette';
import { useAppStore } from '@/state/app-store';

const monthNames = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];


export default function CalendarScreen() {
  const { dishes, totalsForDate } = useAppStore();
  const [visibleMonth, setVisibleMonth] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(() => dateKey(new Date()));
  const days = useMemo(() => {
    const year = visibleMonth.getFullYear();
    const month = visibleMonth.getMonth();
    const offset = (new Date(year, month, 1).getDay() + 6) % 7;
    const count = new Date(year, month + 1, 0).getDate();
    return [...Array(offset).fill(null), ...Array.from({ length: count }, (_, index) => index + 1)];
  }, [visibleMonth]);
  const loggedDates = new Set(dishes.map((dish) => dish.date));
  const totals = totalsForDate(selectedDate);
  const changeMonth = (amount: number) => setVisibleMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1));
  const selected = new Date(`${selectedDate}T12:00:00`);

  return (
    <Screen title="Календарь">
      <View style={styles.monthHeader}>
        <Pressable onPress={() => changeMonth(-1)} style={styles.arrow}><Text style={styles.arrowText}>‹</Text></Pressable>
        <Text style={styles.monthTitle}>{monthNames[visibleMonth.getMonth()]} {visibleMonth.getFullYear()}</Text>
        <Pressable onPress={() => changeMonth(1)} style={styles.arrow}><Text style={styles.arrowText}>›</Text></Pressable>
      </View>
      <View style={styles.grid}>
        {weekdays.map((day) => <Text key={day} style={styles.weekday}>{day}</Text>)}
        {days.map((day, index) => {
          if (!day) return <View key={`empty-${index}`} style={styles.dayCell} />;
          const date = dateKey(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), day));
          const isSelected = selectedDate === date;
          return (
            <Pressable key={date} onPress={() => setSelectedDate(date)} style={styles.dayCell}>
              <View style={[styles.day, isSelected && styles.selectedDay]}>
                <Text style={[styles.dayText, isSelected && styles.selectedDayText]}>{day}</Text>
                {loggedDates.has(date) && <View style={[styles.dot, isSelected && styles.selectedDot]} />}
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>{selected.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}</Text>
        {loggedDates.has(selectedDate) ? (
          <>
            <Text style={styles.calories}>{totals.calories} ккал</Text>
            <Text style={styles.macros}>Белок {totals.protein} г · Жиры {totals.fat} г · Углеводы {totals.carbs} г</Text>
          </>
        ) : <Text style={styles.empty}>Записей за этот день пока нет</Text>}
      </View>
      <Text style={styles.note}>При добавлении блюда оно записывается на текущую дату. История сохраняется на устройстве.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  monthHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  monthTitle: { color: palette.text, fontSize: 20, fontWeight: '700' },
  arrow: { width: 42, height: 42, borderRadius: 21, backgroundColor: palette.surface, alignItems: 'center', justifyContent: 'center' },
  arrowText: { color: palette.text, fontSize: 30, lineHeight: 34 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: palette.surface, borderColor: palette.border, borderWidth: 1, borderRadius: 18, padding: 8 },
  weekday: { width: '14.2857%', textAlign: 'center', color: palette.muted, fontSize: 12, paddingVertical: 8 },
  dayCell: { width: '14.2857%', height: 48, alignItems: 'center', justifyContent: 'center' },
  day: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  selectedDay: { backgroundColor: palette.blue },
  dayText: { color: palette.text, fontSize: 15 },
  selectedDayText: { color: '#fff', fontWeight: '700' },
  dot: { position: 'absolute', bottom: 3, width: 4, height: 4, borderRadius: 2, backgroundColor: palette.green },
  selectedDot: { backgroundColor: '#fff' },
  summaryCard: { backgroundColor: palette.surface, borderColor: palette.border, borderWidth: 1, borderRadius: 18, padding: 18, marginTop: 16 },
  summaryTitle: { color: palette.text, fontSize: 17, fontWeight: '700', marginBottom: 8, textTransform: 'capitalize' },
  calories: { color: palette.orange, fontSize: 24, fontWeight: '700', marginBottom: 5 },
  macros: { color: palette.muted, fontSize: 14, lineHeight: 21 },
  empty: { color: palette.muted, fontSize: 14, paddingVertical: 4 },
  note: { color: palette.muted, fontSize: 12, lineHeight: 18, marginTop: 12 },
});
