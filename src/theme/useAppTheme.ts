import { useMemo } from 'react';
import { useAppStore } from '../store/useAppStore';
import { getEffectiveThemeMode } from '../utils/prayerMath';
import { getPalette, ThemePalette } from './colors';

export function useAppTheme(nowOverride?: Date): ThemePalette {
  const themeMode = useAppStore((s) => s.settings.theme_mode);
  const minuteOffset = useAppStore((s) => s.settings.minute_offset);
  const todayTimes = useAppStore((s) => s.todayTimes);

  return useMemo(() => {
    const now = nowOverride ?? new Date();
    const effective = getEffectiveThemeMode(themeMode, todayTimes, now, minuteOffset);
    return getPalette(effective);
  }, [themeMode, minuteOffset, todayTimes, nowOverride?.getMinutes()]);
}
