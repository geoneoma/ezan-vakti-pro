import { savePrayerDaysBatch } from '../db/repositories';
import { LocationItem, PrayerDayRecord } from '../types/models';
import {
  computeOfflineMonth,
  formatTurkishHijri,
  pad2,
  parseAlAdhanTime,
} from '../utils/prayerMath';

interface AlAdhanDayResponse {
  timings: {
    Fajr: string;
    Sunrise: string;
    Dhuhr: string;
    Asr: string;
    Maghrib: string;
    Isha: string;
  };
  date: {
    gregorian: {
      date: string; // DD-MM-YYYY
    };
    hijri: {
      day: string;
      month: {
        number: number;
      };
      year: string;
    };
  };
}

interface AlAdhanCalendarResponse {
  code: number;
  data: AlAdhanDayResponse[];
}

function gregorianDdMmYyyyToIso(ddMmYyyy: string): string {
  const parts = ddMmYyyy.split('-');
  if (parts.length !== 3) return ddMmYyyy;
  const [dd, mm, yyyy] = parts;
  return `${yyyy}-${pad2(Number(mm))}-${pad2(Number(dd))}`;
}

export async function fetchAlAdhanMonth(
  locationId: number,
  latitude: number,
  longitude: number,
  year: number,
  month1Based: number,
  timeoutMs = 10000
): Promise<PrayerDayRecord[]> {
  const url = `https://api.aladhan.com/v1/calendar/${year}/${month1Based}?latitude=${latitude}&longitude=${longitude}&method=13`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`AlAdhan API HTTP ${response.status}`);
    }

    const json = (await response.json()) as AlAdhanCalendarResponse;
    if (!json || !Array.isArray(json.data) || json.data.length === 0) {
      throw new Error('AlAdhan API boş veri döndürdü.');
    }

    const now = Date.now();
    return json.data.map((item) => ({
      location_id: locationId,
      date_iso: gregorianDdMmYyyyToIso(item.date.gregorian.date),
      hijri_date: formatTurkishHijri(
        item.date.hijri.day,
        item.date.hijri.month.number,
        item.date.hijri.year
      ),
      imsak: parseAlAdhanTime(item.timings.Fajr),
      gunes: parseAlAdhanTime(item.timings.Sunrise),
      ogle: parseAlAdhanTime(item.timings.Dhuhr),
      ikindi: parseAlAdhanTime(item.timings.Asr),
      aksam: parseAlAdhanTime(item.timings.Maghrib),
      yatsi: parseAlAdhanTime(item.timings.Isha),
      source: 'aladhan_method13',
      updated_at: now,
    }));
  } finally {
    clearTimeout(timer);
  }
}

export interface SyncMonthResult {
  days: PrayerDayRecord[];
  source: 'aladhan_method13' | 'adhan_offline';
}

export async function syncSingleMonthPrayerTimes(
  location: LocationItem,
  year: number,
  month1Based: number
): Promise<SyncMonthResult> {
  try {
    const apiDays = await fetchAlAdhanMonth(
      location.id,
      location.latitude,
      location.longitude,
      year,
      month1Based
    );
    await savePrayerDaysBatch(apiDays);
    return { days: apiDays, source: 'aladhan_method13' };
  } catch {
    const offlineDays = computeOfflineMonth(
      location.id,
      location.latitude,
      location.longitude,
      year,
      month1Based
    );
    await savePrayerDaysBatch(offlineDays);
    return { days: offlineDays, source: 'adhan_offline' };
  }
}

export interface SyncTwoMonthsResult {
  source: 'aladhan_method13' | 'adhan_offline';
  totalDaysSaved: number;
  usedFallback: boolean;
}

/**
 * Fetches current month + next month from AlAdhan API (method=13, Diyanet) in parallel.
 * Falls back cleanly to adhan CalculationMethod.Turkey() when offline or timed out.
 */
export async function syncTwoMonthsPrayerTimes(
  location: LocationItem,
  referenceDate: Date = new Date()
): Promise<SyncTwoMonthsResult> {
  const curYear = referenceDate.getFullYear();
  const curMonth = referenceDate.getMonth() + 1;
  const nextDate = new Date(curYear, curMonth, 1);
  const nextYear = nextDate.getFullYear();
  const nextMonth = nextDate.getMonth() + 1;

  const [curResult, nextResult] = await Promise.allSettled([
    fetchAlAdhanMonth(location.id, location.latitude, location.longitude, curYear, curMonth),
    fetchAlAdhanMonth(location.id, location.latitude, location.longitude, nextYear, nextMonth),
  ]);

  let usedFallback = false;
  const combined: PrayerDayRecord[] = [];

  if (curResult.status === 'fulfilled') {
    combined.push(...curResult.value);
  } else {
    usedFallback = true;
    combined.push(
      ...computeOfflineMonth(location.id, location.latitude, location.longitude, curYear, curMonth)
    );
  }

  if (nextResult.status === 'fulfilled') {
    combined.push(...nextResult.value);
  } else {
    usedFallback = true;
    combined.push(
      ...computeOfflineMonth(
        location.id,
        location.latitude,
        location.longitude,
        nextYear,
        nextMonth
      )
    );
  }

  await savePrayerDaysBatch(combined);

  return {
    source: usedFallback ? 'adhan_offline' : 'aladhan_method13',
    totalDaysSaved: combined.length,
    usedFallback,
  };
}
