import type { PrayerDayRecord } from '../types/models';

export const TURKISH_HIJRI_MONTHS_LIST = [
  'Muharrem',
  'Safer',
  'Rebiülevvel',
  'Rebiülahir',
  'Cemaziyelevvel',
  'Cemaziyelahir',
  'Recep',
  'Şaban',
  'Ramazan',
  'Şevval',
  'Zilkade',
  'Zilhicce',
] as const;

export interface HijriDate {
  day: number;
  month: number; // 1..12
  year: number;
  monthName: string;
}

export interface GregorianDate {
  day: number;
  month: number; // 1..12
  year: number;
}

/**
 * Converts a Gregorian calendar date to Julian Day Number (integer at noon).
 */
function gregorianToJdn(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

function jdnToGregorian(jdn: number): GregorianDate {
  const a = jdn + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);

  const day = e - Math.floor((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * Math.floor(m / 10);
  const year = 100 * b + d - 4800 + Math.floor(m / 10);
  return { year, month, day };
}

/**
 * Offline tabular Islamic (Kuwaiti) algorithm: Gregorian -> Hijri.
 */
export function gregorianToHijri(year: number, month: number, day: number): HijriDate {
  const jdn = gregorianToJdn(year, month, day);
  let l = jdn - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const hMonth = Math.floor((24 * l) / 709);
  const hDay = l - Math.floor((709 * hMonth) / 24);
  const hYear = 30 * n + j - 30;

  const safeMonth = Math.max(1, Math.min(12, hMonth));
  return {
    day: hDay,
    month: safeMonth,
    year: hYear,
    monthName: TURKISH_HIJRI_MONTHS_LIST[safeMonth - 1],
  };
}

/**
 * Offline tabular Islamic (Kuwaiti) algorithm: Hijri -> Gregorian.
 */
export function hijriToGregorian(hYear: number, hMonth: number, hDay: number): GregorianDate {
  const jdn =
    Math.floor((11 * hYear + 3) / 30) +
    354 * hYear +
    30 * hMonth -
    Math.floor((hMonth - 1) / 2) +
    hDay +
    1948440 -
    385;
  return jdnToGregorian(jdn);
}

export interface ReligiousDay {
  id: string;
  dateIso: string; // YYYY-MM-DD
  title: string;
  category: 'kandil' | 'bayram' | 'ramazan' | 'dini';
  hijriLabel: string;
}

/**
 * Diyanet-aligned Turkish religious days for 2026–2028.
 */
export const RELIGIOUS_DAYS: ReligiousDay[] = [
  // 2026
  { id: '2026-mirac', dateIso: '2026-01-15', title: 'Miraç Kandili', category: 'kandil', hijriLabel: '26 Recep 1447' },
  { id: '2026-berat', dateIso: '2026-02-02', title: 'Berat Kandili', category: 'kandil', hijriLabel: '14 Şaban 1447' },
  { id: '2026-ramazan', dateIso: '2026-02-19', title: 'Ramazan Başlangıcı', category: 'ramazan', hijriLabel: '1 Ramazan 1447' },
  { id: '2026-kadir', dateIso: '2026-03-16', title: 'Kadir Gecesi', category: 'kandil', hijriLabel: '26 Ramazan 1447' },
  { id: '2026-r-bayram', dateIso: '2026-03-20', title: 'Ramazan Bayramı (1. Gün)', category: 'bayram', hijriLabel: '1 Şevval 1447' },
  { id: '2026-k-arefe', dateIso: '2026-05-26', title: 'Kurban Bayramı Arefesi', category: 'dini', hijriLabel: '9 Zilhicce 1447' },
  { id: '2026-k-bayram', dateIso: '2026-05-27', title: 'Kurban Bayramı (1. Gün)', category: 'bayram', hijriLabel: '10 Zilhicce 1447' },
  { id: '2026-hicri', dateIso: '2026-06-16', title: 'Hicri Yılbaşı (1448)', category: 'dini', hijriLabel: '1 Muharrem 1448' },
  { id: '2026-asure', dateIso: '2026-06-25', title: 'Aşure Günü', category: 'dini', hijriLabel: '10 Muharrem 1448' },
  { id: '2026-mevlid', dateIso: '2026-08-24', title: 'Mevlid Kandili', category: 'kandil', hijriLabel: '11 Rebiülevvel 1448' },
  { id: '2026-ucaylar', dateIso: '2026-12-10', title: 'Üç Ayların Başlangıcı', category: 'dini', hijriLabel: '1 Recep 1448' },
  { id: '2026-regaib', dateIso: '2026-12-10', title: 'Regaib Kandili', category: 'kandil', hijriLabel: '1 Recep 1448' },

  // 2027
  { id: '2027-mirac', dateIso: '2027-01-04', title: 'Miraç Kandili', category: 'kandil', hijriLabel: '26 Recep 1448' },
  { id: '2027-berat', dateIso: '2027-01-22', title: 'Berat Kandili', category: 'kandil', hijriLabel: '14 Şaban 1448' },
  { id: '2027-ramazan', dateIso: '2027-02-08', title: 'Ramazan Başlangıcı', category: 'ramazan', hijriLabel: '1 Ramazan 1448' },
  { id: '2027-kadir', dateIso: '2027-03-05', title: 'Kadir Gecesi', category: 'kandil', hijriLabel: '26 Ramazan 1448' },
  { id: '2027-r-bayram', dateIso: '2027-03-09', title: 'Ramazan Bayramı (1. Gün)', category: 'bayram', hijriLabel: '1 Şevval 1448' },
  { id: '2027-k-arefe', dateIso: '2027-05-15', title: 'Kurban Bayramı Arefesi', category: 'dini', hijriLabel: '9 Zilhicce 1448' },
  { id: '2027-k-bayram', dateIso: '2027-05-16', title: 'Kurban Bayramı (1. Gün)', category: 'bayram', hijriLabel: '10 Zilhicce 1448' },
  { id: '2027-hicri', dateIso: '2027-06-06', title: 'Hicri Yılbaşı (1449)', category: 'dini', hijriLabel: '1 Muharrem 1449' },
  { id: '2027-asure', dateIso: '2027-06-15', title: 'Aşure Günü', category: 'dini', hijriLabel: '10 Muharrem 1449' },
  { id: '2027-mevlid', dateIso: '2027-08-14', title: 'Mevlid Kandili', category: 'kandil', hijriLabel: '11 Rebiülevvel 1449' },
  { id: '2027-ucaylar', dateIso: '2027-11-30', title: 'Üç Ayların Başlangıcı', category: 'dini', hijriLabel: '1 Recep 1449' },
  { id: '2027-regaib', dateIso: '2027-12-02', title: 'Regaib Kandili', category: 'kandil', hijriLabel: '3 Recep 1449' },

  // 2028
  { id: '2028-mirac', dateIso: '2027-12-25', title: 'Miraç Kandili (1449)', category: 'kandil', hijriLabel: '26 Recep 1449' },
  { id: '2028-berat', dateIso: '2028-01-12', title: 'Berat Kandili', category: 'kandil', hijriLabel: '14 Şaban 1449' },
  { id: '2028-ramazan', dateIso: '2028-01-28', title: 'Ramazan Başlangıcı', category: 'ramazan', hijriLabel: '1 Ramazan 1449' },
  { id: '2028-kadir', dateIso: '2028-02-22', title: 'Kadir Gecesi', category: 'kandil', hijriLabel: '26 Ramazan 1449' },
  { id: '2028-r-bayram', dateIso: '2028-02-26', title: 'Ramazan Bayramı (1. Gün)', category: 'bayram', hijriLabel: '1 Şevval 1449' },
  { id: '2028-k-arefe', dateIso: '2028-05-04', title: 'Kurban Bayramı Arefesi', category: 'dini', hijriLabel: '9 Zilhicce 1449' },
  { id: '2028-k-bayram', dateIso: '2028-05-05', title: 'Kurban Bayramı (1. Gün)', category: 'bayram', hijriLabel: '10 Zilhicce 1449' },
  { id: '2028-hicri', dateIso: '2028-05-25', title: 'Hicri Yılbaşı (1450)', category: 'dini', hijriLabel: '1 Muharrem 1450' },
  { id: '2028-asure', dateIso: '2028-06-03', title: 'Aşure Günü', category: 'dini', hijriLabel: '10 Muharrem 1450' },
  { id: '2028-mevlid', dateIso: '2028-08-02', title: 'Mevlid Kandili', category: 'kandil', hijriLabel: '11 Rebiülevvel 1450' },
];

export interface RamadanPeriod {
  year: number;
  startIso: string;
  endIso: string;
  days: number;
}

export const RAMADAN_PERIODS: RamadanPeriod[] = [
  { year: 2026, startIso: '2026-02-19', endIso: '2026-03-19', days: 29 },
  { year: 2027, startIso: '2027-02-08', endIso: '2027-03-08', days: 29 },
  { year: 2028, startIso: '2028-01-28', endIso: '2028-02-25', days: 29 },
];

function parseIsoStartOfDay(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

function pad2(n: number): string {
  return String(Math.floor(Math.abs(n))).padStart(2, '0');
}

function toIsoDate(dt: Date): string {
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
}

function parseTimeWithOffset(hhmm: string, offsetMinutes: number): { h: number; m: number } {
  const match = hhmm.trim().match(/^(\d{1,2}):(\d{2})/);
  const baseMin = (Number(match?.[1] ?? 0) * 60 + Number(match?.[2] ?? 0)) + offsetMinutes;
  const wrapped = ((baseMin % 1440) + 1440) % 1440;
  return { h: Math.floor(wrapped / 60), m: wrapped % 60 };
}

function formatCountdownMs(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${pad2(hrs)}:${pad2(mins)}:${pad2(secs)}`;
}

export interface UpcomingReligiousDay extends ReligiousDay {
  daysRemaining: number;
}

export function getUpcomingReligiousDays(now: Date): UpcomingReligiousDay[] {
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dayMs = 86_400_000;

  return RELIGIOUS_DAYS.map((item) => {
    const itemMs = parseIsoStartOfDay(item.dateIso).getTime();
    const daysRemaining = Math.round((itemMs - todayStart) / dayMs);
    return { ...item, daysRemaining };
  })
    .filter((item) => item.daysRemaining >= 0)
    .sort((a, b) => a.daysRemaining - b.daysRemaining);
}

export interface RamadanStatus {
  isRamadan: boolean;
  currentDayNumber: number | null;
  targetEvent: 'iftar' | 'sahur' | null;
  targetTimeLabel: string | null;
  remainingMs: number;
  remainingFormatted: string | null;
  nextRamadan: RamadanPeriod | null;
  daysUntilNextRamadan: number | null;
  activePeriod: RamadanPeriod | null;
}

export function getRamadanStatus(
  now: Date,
  todayTimes: PrayerDayRecord | null,
  tomorrowTimes: PrayerDayRecord | null,
  minuteOffset = 0
): RamadanStatus {
  const todayIso = toIsoDate(now);
  const todayStartMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dayMs = 86_400_000;

  const activePeriod =
    RAMADAN_PERIODS.find((p) => todayIso >= p.startIso && todayIso <= p.endIso) ?? null;

  if (activePeriod) {
    const startMs = parseIsoStartOfDay(activePeriod.startIso).getTime();
    const currentDayNumber = Math.floor((todayStartMs - startMs) / dayMs) + 1;

    let targetEvent: 'iftar' | 'sahur' | null = null;
    let targetTimeLabel: string | null = null;
    let remainingMs = 0;

    if (todayTimes) {
      const imsakHM = parseTimeWithOffset(todayTimes.imsak, minuteOffset);
      const aksamHM = parseTimeWithOffset(todayTimes.aksam, minuteOffset);

      const imsakDt = new Date(now.getFullYear(), now.getMonth(), now.getDate(), imsakHM.h, imsakHM.m);
      const aksamDt = new Date(now.getFullYear(), now.getMonth(), now.getDate(), aksamHM.h, aksamHM.m);

      if (now.getTime() < imsakDt.getTime()) {
        targetEvent = 'sahur';
        targetTimeLabel = `${pad2(imsakHM.h)}:${pad2(imsakHM.m)}`;
        remainingMs = imsakDt.getTime() - now.getTime();
      } else if (now.getTime() < aksamDt.getTime()) {
        targetEvent = 'iftar';
        targetTimeLabel = `${pad2(aksamHM.h)}:${pad2(aksamHM.m)}`;
        remainingMs = aksamDt.getTime() - now.getTime();
      } else if (tomorrowTimes) {
        const nextImsakHM = parseTimeWithOffset(tomorrowTimes.imsak, minuteOffset);
        const nextImsakDt = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate() + 1,
          nextImsakHM.h,
          nextImsakHM.m
        );
        targetEvent = 'sahur';
        targetTimeLabel = `${pad2(nextImsakHM.h)}:${pad2(nextImsakHM.m)}`;
        remainingMs = nextImsakDt.getTime() - now.getTime();
      }
    }

    return {
      isRamadan: true,
      currentDayNumber,
      targetEvent,
      targetTimeLabel,
      remainingMs,
      remainingFormatted: targetEvent ? formatCountdownMs(remainingMs) : null,
      nextRamadan: activePeriod,
      daysUntilNextRamadan: 0,
      activePeriod,
    };
  }

  const nextRamadan = RAMADAN_PERIODS.find((p) => p.startIso > todayIso) ?? null;
  const daysUntilNextRamadan = nextRamadan
    ? Math.round((parseIsoStartOfDay(nextRamadan.startIso).getTime() - todayStartMs) / dayMs)
    : null;

  return {
    isRamadan: false,
    currentDayNumber: null,
    targetEvent: null,
    targetTimeLabel: null,
    remainingMs: 0,
    remainingFormatted: null,
    nextRamadan,
    daysUntilNextRamadan,
    activePeriod: null,
  };
}
