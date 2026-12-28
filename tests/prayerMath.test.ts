import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyMinuteOffset,
  computeKerahatState,
  computeOfflineDay,
  computeOfflineMonth,
  formatCountdown,
  formatTurkishHijri,
  getEffectiveThemeMode,
  getPrayerState,
  parseAlAdhanTime,
} from '../src/utils/prayerMath.ts';
import type { PrayerDayRecord } from '../src/types/models.ts';

function sampleDay(dateIso: string): PrayerDayRecord {
  return {
    location_id: 1,
    date_iso: dateIso,
    hijri_date: '19 Recep 1448',
    imsak: '06:45',
    gunes: '08:15',
    ogle: '13:10',
    ikindi: '15:35',
    aksam: '17:55',
    yatsi: '19:20',
    source: 'aladhan_method13',
    updated_at: 1,
  };
}

test('parseAlAdhanTime strips timezone suffixes', () => {
  assert.equal(parseAlAdhanTime('05:14 (+03)'), '05:14');
  assert.equal(parseAlAdhanTime('6:05 (EEST)'), '06:05');
  assert.equal(parseAlAdhanTime(' 19:42 '), '19:42');
});

test('applyMinuteOffset shifts times cleanly including midnight wrap', () => {
  assert.equal(applyMinuteOffset('06:45', 2), '06:47');
  assert.equal(applyMinuteOffset('06:45', -3), '06:42');
  assert.equal(applyMinuteOffset('00:02', -5), '23:57');
  assert.equal(applyMinuteOffset('23:58', 5), '00:03');
});

test('formatTurkishHijri produces Turkish month names', () => {
  assert.equal(formatTurkishHijri('01', 9, '1448'), '1 Ramazan 1448');
  assert.equal(formatTurkishHijri(15, 7, 1448), '15 Recep 1448');
});

test('computeOfflineDay and computeOfflineMonth compute valid chronological Istanbul times', () => {
  const day = computeOfflineDay(1, 41.0151, 28.9795, new Date(2026, 5, 15, 12, 0, 0));
  assert.match(day.imsak, /^\d{2}:\d{2}$/);
  assert.match(day.gunes, /^\d{2}:\d{2}$/);
  assert.match(day.ogle, /^\d{2}:\d{2}$/);
  assert.match(day.ikindi, /^\d{2}:\d{2}$/);
  assert.match(day.aksam, /^\d{2}:\d{2}$/);
  assert.match(day.yatsi, /^\d{2}:\d{2}$/);
  assert.ok(day.imsak < day.gunes);
  assert.ok(day.gunes < day.ogle);
  assert.ok(day.ogle < day.ikindi);
  assert.ok(day.ikindi < day.aksam);
  assert.ok(day.aksam < day.yatsi);

  const month = computeOfflineMonth(1, 41.0151, 28.9795, 2026, 12);
  assert.equal(month.length, 31);
  assert.equal(month[0].date_iso, '2026-12-01');
  assert.equal(month[30].date_iso, '2026-12-31');
});

test('getPrayerState handles daytime, pre-imsak (01:30), and post-yatsi (23:15)', () => {
  const today = sampleDay('2026-12-28');
  const tomorrow = { ...sampleDay('2026-12-29'), imsak: '06:46' };

  // Daytime: 14:00 (between Öğle 13:10 and İkindi 15:35)
  const daytime = getPrayerState(today, tomorrow, new Date(2026, 11, 28, 14, 0, 0), 45, 0);
  assert.equal(daytime.currentKey, 'ogle');
  assert.equal(daytime.nextKey, 'ikindi');
  assert.equal(daytime.nextIsTomorrow, false);
  assert.equal(daytime.remainingFormatted, '01:35:00');
  assert.ok(daytime.progress > 0 && daytime.progress < 1);

  // Pre-İmsak: 01:30
  const preImsak = getPrayerState(today, tomorrow, new Date(2026, 11, 28, 1, 30, 0), 45, 0);
  assert.equal(preImsak.currentKey, 'yatsi');
  assert.equal(preImsak.nextKey, 'imsak');
  assert.equal(preImsak.nextIsTomorrow, false);
  assert.equal(preImsak.remainingFormatted, '05:15:00');
  assert.ok(preImsak.progress > 0 && preImsak.progress < 1);

  // Post-Yatsı: 23:15
  const postYatsi = getPrayerState(today, tomorrow, new Date(2026, 11, 28, 23, 15, 0), 45, 0);
  assert.equal(postYatsi.currentKey, 'yatsi');
  assert.equal(postYatsi.nextKey, 'imsak');
  assert.equal(postYatsi.nextIsTomorrow, true);
  assert.equal(postYatsi.nextTime, '06:46');
  assert.equal(postYatsi.remainingFormatted, '07:31:00');
  assert.ok(postYatsi.progress > 0 && postYatsi.progress < 1);
});

test('computeKerahatState detects Israk, Zeval, Isfirar and inactive moments', () => {
  const times = {
    imsak: '06:45',
    gunes: '08:15',
    ogle: '13:10',
    ikindi: '15:35',
    aksam: '17:55',
    yatsi: '19:20',
  };

  const israk = computeKerahatState(times, new Date(2026, 11, 28, 8, 30, 0), 45);
  assert.equal(israk.isActive, true);
  assert.equal(israk.type, 'israk');
  assert.equal(israk.remainingMinutes, 30);

  const zeval = computeKerahatState(times, new Date(2026, 11, 28, 12, 40, 0), 45);
  assert.equal(zeval.isActive, true);
  assert.equal(zeval.type, 'zeval');
  assert.equal(zeval.remainingMinutes, 30);

  const isfirar = computeKerahatState(times, new Date(2026, 11, 28, 17, 40, 0), 45);
  assert.equal(isfirar.isActive, true);
  assert.equal(isfirar.type, 'isfirar');
  assert.equal(isfirar.remainingMinutes, 15);

  const normal = computeKerahatState(times, new Date(2026, 11, 28, 11, 0, 0), 45);
  assert.equal(normal.isActive, false);
  assert.equal(normal.type, null);
});

test('getEffectiveThemeMode switches automatically between Sunrise and Maghrib', () => {
  const today = sampleDay('2026-12-28');
  assert.equal(
    getEffectiveThemeMode('auto_prayer', today, new Date(2026, 11, 28, 7, 30, 0), 0),
    'dark'
  );
  assert.equal(
    getEffectiveThemeMode('auto_prayer', today, new Date(2026, 11, 28, 12, 0, 0), 0),
    'light'
  );
  assert.equal(
    getEffectiveThemeMode('auto_prayer', today, new Date(2026, 11, 28, 18, 0, 0), 0),
    'dark'
  );
  assert.equal(
    getEffectiveThemeMode('dark', today, new Date(2026, 11, 28, 12, 0, 0), 0),
    'dark'
  );
  assert.equal(
    getEffectiveThemeMode('light', today, new Date(2026, 11, 28, 22, 0, 0), 0),
    'light'
  );
});

test('formatCountdown formats HH:MM:SS cleanly', () => {
  assert.equal(formatCountdown((1 * 3600 + 42 * 60 + 18) * 1000), '01:42:18');
  assert.equal(formatCountdown(0), '00:00:00');
  assert.equal(formatCountdown(-5000), '00:00:00');
});
