import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { dateKey } from './date';

export function useToday() {
  const [today, setToday] = useState(() => dateKey());
  useEffect(() => {
    const refresh = () => setToday(dateKey());
    const timer = setInterval(refresh, 60_000);
    const subscription = AppState.addEventListener('change', refresh);
    return () => { clearInterval(timer); subscription.remove(); };
  }, []);
  return today;
}
