import { CalculationMethod, Coordinates, PrayerTimes } from 'adhan';
import type {
  ComputedPrayerState,
  EffectiveThemeMode,
  KerahatInfo,
  PrayerDayRecord,
  PrayerKey,
  ThemeModeSetting,
} from '../types/models';

const PRAYER_ORDER: PrayerKey[] = [
  'imsak',
  'gunes',
  'ogle',
  'ikindi',
  'aksam',
  'yatsi',
];

const PRAYER_LABELS: Record<PrayerKey, string> = {
  imsak: 'İmsak',
  gunes: 'Güneş',
  ogle: 'Öğle',
  ikindi: 'İkindi',
  aksam: 'Akşam',
  yatsi: 'Yatsı',
};

const TURKISH_HIJRI_MONTHS: Record<number, string> = {
  1: 'Muharrem',
  2: 'Safer',
  3: 'Rebiülevvel',
  4: 'Rebiülahir',
  5: 'Cemaziyelevvel',
  6: 'Cemaziyelahir',
  7: 'Recep',
  8: 'Şaban',
  9: 'Ramazan',
  10: 'Şevval',
  11: 'Zilkade',
  12: 'Zilhicce',
};

const TURKISH_GREGORIAN_MONTHS = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

const TURKISH_WEEKDAYS_SHORT = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const TURKISH_WEEKDAYS_LONG = [
  'Pazar',
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
];

export function pad2(n: number): string {
  return String(Math.floor(Math.abs(n))).padStart(2, '0');
}

export function formatDateISO(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function formatTurkishDateLong(date: Date): string {
  return `${date.getDate()} ${TURKISH_GREGORIAN_MONTHS[date.getMonth()]} ${date.getFullYear()}, ${TURKISH_WEEKDAYS_LONG[date.getDay()]}`;
}

export function formatMonthYearTR(year: number, month1Based: number): string {
  const monthIdx = Math.max(0, Math.min(11, month1Based - 1));
  return `${TURKISH_GREGORIAN_MONTHS[monthIdx]} ${year}`;
}

export function formatShortDayTR(dateIso: string): { day: number; weekday: string; isFriday: boolean } {
  const [y, m, d] = dateIso.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const dow = dt.getDay();
  return {
    day: d || dt.getDate(),
    weekday: TURKISH_WEEKDAYS_SHORT[dow],
    isFriday: dow === 5,
  };
}

/**
 * Parses an AlAdhan time string such as "05:14 (+03)" into clean "05:14".
 */
export function parseAlAdhanTime(raw: string): string {
  const match = raw.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return '00:00';
  const hh = Number(match[1]);
  const mm = Number(match[2]);
  return `${pad2(hh)}:${pad2(mm)}`;
}

export function timeStringToMinutes(hhmm: string): number {
  const [hh, mm] = parseAlAdhanTime(hhmm).split(':').map(Number);
  return (hh || 0) * 60 + (mm || 0);
}

export function minutesToTimeString(totalMinutes: number): string {
  const wrapped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const hh = Math.floor(wrapped / 60);
  const mm = wrapped % 60;
  return `${pad2(hh)}:${pad2(mm)}`;
}

export function applyMinuteOffset(hhmm: string, offsetMinutes: number): string {
  if (!offsetMinutes) return parseAlAdhanTime(hhmm);
  return minutesToTimeString(timeStringToMinutes(hhmm) + offsetMinutes);
}

export function formatTurkishHijri(
  day: string | number,
  monthNumber: number,
  year: string | number
): string {
  const monthName = TURKISH_HIJRI_MONTHS[monthNumber] ?? 'Hicri';
  return `${Number(day)} ${monthName} ${year}`;
}

export function getHijriFallbackString(date: Date): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    });
    const parts = formatter.formatToParts(date);
    const day = parts.find((p) => p.type === 'day')?.value ?? '1';
    const monthNum = Number(parts.find((p) => p.type === 'month')?.value ?? '1');
    const year = parts.find((p) => p.type === 'year')?.value ?? '';
    return formatTurkishHijri(day, monthNum, year);
  } catch {
    return '';
  }
}

export function formatDateTimeHHMM(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function formatCountdown(remainingMs: number): string {
  const safeSec = Math.max(0, Math.floor(remainingMs / 1000));
  const hrs = Math.floor(safeSec / 3600);
  const mins = Math.floor((safeSec % 3600) / 60);
  const secs = safeSec % 60;
  return `${pad2(hrs)}:${pad2(mins)}:${pad2(secs)}`;
}

/**
 * Computes a single day using adhan CalculationMethod.Turkey().
 */
export function computeOfflineDay(
  locationId: number,
  latitude: number,
  longitude: number,
  date: Date
): PrayerDayRecord {
  const coords = new Coordinates(latitude, longitude);
  const params = CalculationMethod.Turkey();
  const pt = new PrayerTimes(coords, date, params);

  return {
    location_id: locationId,
    date_iso: formatDateISO(date),
    hijri_date: getHijriFallbackString(date),
    imsak: formatDateTimeHHMM(pt.fajr),
    gunes: formatDateTimeHHMM(pt.sunrise),
    ogle: formatDateTimeHHMM(pt.dhuhr),
    ikindi: formatDateTimeHHMM(pt.asr),
    aksam: formatDateTimeHHMM(pt.maghrib),
    yatsi: formatDateTimeHHMM(pt.isha),
    source: 'adhan_offline',
    updated_at: Date.now(),
  };
}

/**
 * Computes an entire calendar month offline using adhan CalculationMethod.Turkey().
 */
export function computeOfflineMonth(
  locationId: number,
  latitude: number,
  longitude: number,
  year: number,
  month1Based: number
): PrayerDayRecord[] {
  const daysInMonth = new Date(year, month1Based, 0).getDate();
  const results: PrayerDayRecord[] = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(year, month1Based - 1, d, 12, 0, 0);
    results.push(computeOfflineDay(locationId, latitude, longitude, dt));
  }
  return results;
}

export function buildDateAtTime(baseDate: Date, hhmm: string): Date {
  const [hh, mm] = parseAlAdhanTime(hhmm).split(':').map(Number);
  return new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate(),
    hh || 0,
    mm || 0,
    0,
    0
  );
}

export function getAdjustedDayTimes(
  day: PrayerDayRecord,
  minuteOffset = 0
): Record<PrayerKey, string> {
  return {
    imsak: applyMinuteOffset(day.imsak, minuteOffset),
    gunes: applyMinuteOffset(day.gunes, minuteOffset),
    ogle: applyMinuteOffset(day.ogle, minuteOffset),
    ikindi: applyMinuteOffset(day.ikindi, minuteOffset),
    aksam: applyMinuteOffset(day.aksam, minuteOffset),
    yatsi: applyMinuteOffset(day.yatsi, minuteOffset),
  };
}

export function computeKerahatState(
  adjustedTimes: Record<PrayerKey, string>,
  now: Date,
  kerahatMinutes = 45
): KerahatInfo {
  const durationMs = Math.max(15, Math.min(60, kerahatMinutes)) * 60 * 1000;
  const nowMs = now.getTime();

  const gunesMs = buildDateAtTime(now, adjustedTimes.gunes).getTime();
  const ogleMs = buildDateAtTime(now, adjustedTimes.ogle).getTime();
  const aksamMs = buildDateAtTime(now, adjustedTimes.aksam).getTime();

  // 1. İşrak kerahati: Güneş -> Güneş + kerahatMinutes
  const israkEnd = gunesMs + durationMs;
  if (nowMs >= gunesMs && nowMs < israkEnd) {
    return {
      isActive: true,
      type: 'israk',
      label: 'Kerahat Vakti (Güneş Doğuşu)',
      description: 'Güneşin doğuşundan sonraki kerahet süresindesiniz.',
      startTime: adjustedTimes.gunes,
      endTime: minutesToTimeString(timeStringToMinutes(adjustedTimes.gunes) + kerahatMinutes),
      remainingMinutes: Math.max(1, Math.ceil((israkEnd - nowMs) / 60000)),
    };
  }

  // 2. Zeval kerahati: Öğle - kerahatMinutes -> Öğle
  const zevalStart = ogleMs - durationMs;
  if (nowMs >= zevalStart && nowMs < ogleMs) {
    return {
      isActive: true,
      type: 'zeval',
      label: 'Kerahat Vakti (İstiva / Zeval)',
      description: 'Öğle namazı öncesi güneşin tepe noktasında olduğu vakit.',
      startTime: minutesToTimeString(timeStringToMinutes(adjustedTimes.ogle) - kerahatMinutes),
      endTime: adjustedTimes.ogle,
      remainingMinutes: Math.max(1, Math.ceil((ogleMs - nowMs) / 60000)),
    };
  }

  // 3. İsfirar kerahati: Akşam - kerahatMinutes -> Akşam
  const isfirarStart = aksamMs - durationMs;
  if (nowMs >= isfirarStart && nowMs < aksamMs) {
    return {
      isActive: true,
      type: 'isfirar',
      label: 'Kerahat Vakti (Güneş Batışı)',
      description: 'Akşam ezanı öncesi güneşin sarardığı kerahet süresi.',
      startTime: minutesToTimeString(timeStringToMinutes(adjustedTimes.aksam) - kerahatMinutes),
      endTime: adjustedTimes.aksam,
      remainingMinutes: Math.max(1, Math.ceil((aksamMs - nowMs) / 60000)),
    };
  }

  return {
    isActive: false,
    type: null,
    label: '',
    description: '',
    startTime: '',
    endTime: '',
    remainingMinutes: 0,
  };
}

export function getPrayerState(
  today: PrayerDayRecord,
  tomorrow: PrayerDayRecord,
  now: Date,
  kerahatMinutes = 45,
  minuteOffset = 0
): ComputedPrayerState {
  const adjustedToday = getAdjustedDayTimes(today, minuteOffset);
  const adjustedTomorrow = getAdjustedDayTimes(tomorrow, minuteOffset);

  const nowMs = now.getTime();
  const todayDates = PRAYER_ORDER.map((key) => ({
    key,
    time: adjustedToday[key],
    ms: buildDateAtTime(now, adjustedToday[key]).getTime(),
  }));

  const tomorrowDateObj = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const yesterdayDateObj = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);

  let currentKey: PrayerKey = 'yatsi';
  let currentTime = adjustedToday.yatsi;
  let currentStartMs = buildDateAtTime(yesterdayDateObj, adjustedToday.yatsi).getTime();

  let nextKey: PrayerKey = 'imsak';
  let nextTime = adjustedTomorrow.imsak;
  let nextStartMs = buildDateAtTime(tomorrowDateObj, adjustedTomorrow.imsak).getTime();
  let nextIsTomorrow = true;

  if (nowMs < todayDates[0].ms) {
    // Before today's İmsak (e.g., 01:30 AM)
    currentKey = 'yatsi';
    currentTime = adjustedToday.yatsi;
    currentStartMs = buildDateAtTime(yesterdayDateObj, adjustedToday.yatsi).getTime();

    nextKey = 'imsak';
    nextTime = todayDates[0].time;
    nextStartMs = todayDates[0].ms;
    nextIsTomorrow = false;
  } else {
    let found = false;
    for (let i = 0; i < todayDates.length - 1; i++) {
      if (nowMs >= todayDates[i].ms && nowMs < todayDates[i + 1].ms) {
        currentKey = todayDates[i].key;
        currentTime = todayDates[i].time;
        currentStartMs = todayDates[i].ms;

        nextKey = todayDates[i + 1].key;
        nextTime = todayDates[i + 1].time;
        nextStartMs = todayDates[i + 1].ms;
        nextIsTomorrow = false;
        found = true;
        break;
      }
    }

    if (!found) {
      // After today's Yatsı (e.g., 23:15 PM)
      const last = todayDates[todayDates.length - 1];
      currentKey = last.key;
      currentTime = last.time;
      currentStartMs = last.ms;

      nextKey = 'imsak';
      nextTime = adjustedTomorrow.imsak;
      nextStartMs = buildDateAtTime(tomorrowDateObj, adjustedTomorrow.imsak).getTime();
      nextIsTomorrow = true;
    }
  }

  const remainingMs = Math.max(0, nextStartMs - nowMs);
  const totalIntervalMs = Math.max(1, nextStartMs - currentStartMs);
  const elapsedMs = Math.max(0, nowMs - currentStartMs);
  const progress = Math.max(0, Math.min(1, elapsedMs / totalIntervalMs));

  return {
    currentKey,
    currentLabel: PRAYER_LABELS[currentKey],
    currentTime,
    nextKey,
    nextLabel: PRAYER_LABELS[nextKey],
    nextTime,
    nextIsTomorrow,
    remainingMs,
    remainingFormatted: formatCountdown(remainingMs),
    progress,
    kerahat: computeKerahatState(adjustedToday, now, kerahatMinutes),
    adjustedTimes: adjustedToday,
  };
}

export function getEffectiveThemeMode(
  settingMode: ThemeModeSetting,
  todayTimes: PrayerDayRecord | null,
  now: Date,
  minuteOffset = 0
): EffectiveThemeMode {
  if (settingMode === 'dark') return 'dark';
  if (settingMode === 'light') return 'light';

  if (!todayTimes) {
    const hour = now.getHours();
    return hour >= 6 && hour < 19 ? 'light' : 'dark';
  }

  const gunes = applyMinuteOffset(todayTimes.gunes, minuteOffset);
  const aksam = applyMinuteOffset(todayTimes.aksam, minuteOffset);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const gunesMinutes = timeStringToMinutes(gunes);
  const aksamMinutes = timeStringToMinutes(aksam);

  return nowMinutes >= gunesMinutes && nowMinutes < aksamMinutes ? 'light' : 'dark';
}
