import assert from 'node:assert/strict';
import test from 'node:test';
import {
  RELIGIOUS_DAYS,
  getRamadanStatus,
  getUpcomingReligiousDays,
  gregorianToHijri,
  hijriToGregorian,
} from '../src/utils/hijriCalendar.ts';
import type { PrayerDayRecord } from '../src/types/models.ts';

function mockDay(dateIso: string, imsak: string, aksam: string): PrayerDayRecord {
  return {
    location_id: 1,
    date_iso: dateIso,
    hijri_date: '1 Ramazan 1448',
    imsak,
    gunes: '08:00',
    ogle: '13:20',
    ikindi: '16:00',
    aksam,
    yatsi: '20:00',
    source: 'aladhan_method13',
    updated_at: 1,
  };
}

test('gregorianToHijri and hijriToGregorian round-trip within ±1 day', () => {
  const samples = [
    { year: 2026, month: 12, day: 28 },
    { year: 2027, month: 2, day: 8 },
    { year: 2027, month: 5, day: 16 },
  ];

  for (const s of samples) {
    const h = gregorianToHijri(s.year, s.month, s.day);
    assert.ok(h.month >= 1 && h.month <= 12);
    assert.ok(h.day >= 1 && h.day <= 30);
    assert.ok(h.monthName.length > 0);

    const gBack = hijriToGregorian(h.year, h.month, h.day);
    const origMs = Date.UTC(s.year, s.month - 1, s.day);
    const backMs = Date.UTC(gBack.year, gBack.month - 1, gBack.day);
    const diffDays = Math.abs(backMs - origMs) / 86_400_000;
    assert.ok(diffDays <= 1, `Round-trip drift too large: ${diffDays} days`);
  }
});

test('RELIGIOUS_DAYS list is populated and getUpcomingReligiousDays filters sorted future days', () => {
  assert.ok(RELIGIOUS_DAYS.length >= 25);
  const upcoming = getUpcomingReligiousDays(new Date(2026, 11, 28, 12, 0, 0));
  assert.ok(upcoming.length > 0);
  assert.equal(upcoming[0].title, 'Miraç Kandili');
  assert.equal(upcoming[0].dateIso, '2027-01-04');
  assert.equal(upcoming[0].daysRemaining, 7);

  for (let i = 1; i < upcoming.length; i++) {
    assert.ok(upcoming[i].daysRemaining >= upcoming[i - 1].daysRemaining);
  }
});

test('getRamadanStatus handles outside Ramadan and inside Ramadan (Sahur/Iftar)', () => {
  // Outside Ramadan: 2026-12-28 -> next Ramadan starts 2027-02-08 (42 days)
  const outside = getRamadanStatus(new Date(2026, 11, 28, 12, 0, 0), null, null, 0);
  assert.equal(outside.isRamadan, false);
  assert.equal(outside.daysUntilNextRamadan, 42);

  // Inside Ramadan day 1, before iftar
  const day1 = mockDay('2027-02-08', '06:30', '18:30');
  const day2 = mockDay('2027-02-09', '06:29', '18:31');
  const beforeIftar = getRamadanStatus(new Date(2027, 1, 8, 16, 0, 0), day1, day2, 0);
  assert.equal(beforeIftar.isRamadan, true);
  assert.equal(beforeIftar.currentDayNumber, 1);
  assert.equal(beforeIftar.targetEvent, 'iftar');
  assert.equal(beforeIftar.remainingFormatted, '02:30:00');

  // Inside Ramadan day 1, after iftar -> countdown to tomorrow sahur
  const afterIftar = getRamadanStatus(new Date(2027, 1, 8, 22, 0, 0), day1, day2, 0);
  assert.equal(afterIftar.isRamadan, true);
  assert.equal(afterIftar.targetEvent, 'sahur');
  assert.equal(afterIftar.remainingFormatted, '08:29:00');
});
