import {
  DailyPrayerKey,
  DailyPrayerLog,
  DhikrItem,
  KAZA_ORDER,
  KazaCounter,
  KazaPrayerKey,
} from '../types/models';
import { getDatabase } from './database';

// ---------- Dhikr Repository ----------

export async function getAllDhikrs(): Promise<DhikrItem[]> {
  const db = await getDatabase();
  return db.getAllAsync<DhikrItem>(
    'SELECT * FROM dhikr_items ORDER BY sort_order ASC, id ASC'
  );
}

export async function incrementDhikr(id: number): Promise<DhikrItem | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<DhikrItem>('SELECT * FROM dhikr_items WHERE id = ?', [id]);
  if (!row) return null;

  const nextCurrent = row.current_count + 1;
  const nextTotal = row.total_completed + 1;
  await db.runAsync(
    'UPDATE dhikr_items SET current_count = ?, total_completed = ? WHERE id = ?',
    [nextCurrent, nextTotal, id]
  );
  return { ...row, current_count: nextCurrent, total_completed: nextTotal };
}

export async function decrementDhikr(id: number): Promise<DhikrItem | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<DhikrItem>('SELECT * FROM dhikr_items WHERE id = ?', [id]);
  if (!row || row.current_count <= 0) return row ?? null;

  const nextCurrent = row.current_count - 1;
  const nextTotal = Math.max(0, row.total_completed - 1);
  await db.runAsync(
    'UPDATE dhikr_items SET current_count = ?, total_completed = ? WHERE id = ?',
    [nextCurrent, nextTotal, id]
  );
  return { ...row, current_count: nextCurrent, total_completed: nextTotal };
}

export async function resetDhikr(id: number): Promise<DhikrItem | null> {
  const db = await getDatabase();
  await db.runAsync('UPDATE dhikr_items SET current_count = 0 WHERE id = ?', [id]);
  return db.getFirstAsync<DhikrItem>('SELECT * FROM dhikr_items WHERE id = ?', [id]);
}

export async function createDhikr(params: {
  title: string;
  arabic_text?: string | null;
  target_count: number;
}): Promise<DhikrItem> {
  const db = await getDatabase();
  const maxRow = await db.getFirstAsync<{ m: number | null }>(
    'SELECT MAX(sort_order) as m FROM dhikr_items'
  );
  const sortOrder = (maxRow?.m ?? 0) + 1;
  const res = await db.runAsync(
    `INSERT INTO dhikr_items (title, arabic_text, target_count, current_count, total_completed, sort_order)
     VALUES (?, ?, ?, 0, 0, ?)`,
    [params.title.trim(), params.arabic_text?.trim() || null, Math.max(1, params.target_count), sortOrder]
  );
  const saved = await db.getFirstAsync<DhikrItem>('SELECT * FROM dhikr_items WHERE id = ?', [
    res.lastInsertRowId,
  ]);
  if (!saved) {
    throw new Error('Zikir kaydedilemedi.');
  }
  return saved;
}

export async function deleteDhikr(id: number): Promise<void> {
  const db = await getDatabase();
  const cnt = await db.getFirstAsync<{ c: number }>('SELECT COUNT(*) as c FROM dhikr_items');
  if (!cnt || cnt.c <= 1) return;
  await db.runAsync('DELETE FROM dhikr_items WHERE id = ?', [id]);
}

// ---------- Kaza Repository ----------

export async function getKazaCounters(): Promise<Record<KazaPrayerKey, KazaCounter>> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<KazaCounter>('SELECT * FROM kaza_counters');
  const now = Date.now();
  const map = {} as Record<KazaPrayerKey, KazaCounter>;
  for (const key of KAZA_ORDER) {
    const found = rows.find((r) => r.prayer_key === key);
    map[key] = found ?? {
      prayer_key: key,
      remaining_count: 0,
      completed_count: 0,
      updated_at: now,
    };
  }
  return map;
}

/**
 * Adjusts remaining count. When `delta < 0`, records the prayed kaza in `completed_count`.
 */
export async function adjustKazaCounter(
  key: KazaPrayerKey,
  delta: number
): Promise<KazaCounter> {
  const db = await getDatabase();
  const existing = await db.getFirstAsync<KazaCounter>(
    'SELECT * FROM kaza_counters WHERE prayer_key = ?',
    [key]
  );
  const currentRemaining = existing?.remaining_count ?? 0;
  const currentCompleted = existing?.completed_count ?? 0;

  let nextRemaining = currentRemaining + delta;
  let nextCompleted = currentCompleted;
  if (delta < 0) {
    const prayed = Math.min(currentRemaining, Math.abs(delta));
    nextRemaining = Math.max(0, currentRemaining - prayed);
    nextCompleted = currentCompleted + prayed;
  } else {
    nextRemaining = Math.max(0, nextRemaining);
  }

  const now = Date.now();
  await db.runAsync(
    `INSERT INTO kaza_counters (prayer_key, remaining_count, completed_count, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(prayer_key) DO UPDATE SET
       remaining_count = excluded.remaining_count,
       completed_count = excluded.completed_count,
       updated_at = excluded.updated_at`,
    [key, nextRemaining, nextCompleted, now]
  );
  return {
    prayer_key: key,
    remaining_count: nextRemaining,
    completed_count: nextCompleted,
    updated_at: now,
  };
}

export async function setKazaRemaining(
  key: KazaPrayerKey,
  remainingCount: number
): Promise<KazaCounter> {
  const db = await getDatabase();
  const existing = await db.getFirstAsync<KazaCounter>(
    'SELECT * FROM kaza_counters WHERE prayer_key = ?',
    [key]
  );
  const safeRemaining = Math.max(0, Math.floor(remainingCount));
  const completed = existing?.completed_count ?? 0;
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO kaza_counters (prayer_key, remaining_count, completed_count, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(prayer_key) DO UPDATE SET
       remaining_count = excluded.remaining_count,
       updated_at = excluded.updated_at`,
    [key, safeRemaining, completed, now]
  );
  return {
    prayer_key: key,
    remaining_count: safeRemaining,
    completed_count: completed,
    updated_at: now,
  };
}

export async function addKazaDaysToAll(days: number): Promise<void> {
  const safeDays = Math.max(0, Math.floor(days));
  if (safeDays === 0) return;
  const db = await getDatabase();
  const now = Date.now();
  await db.withTransactionAsync(async () => {
    for (const key of KAZA_ORDER) {
      await db.runAsync(
        `INSERT INTO kaza_counters (prayer_key, remaining_count, completed_count, updated_at)
         VALUES (?, ?, 0, ?)
         ON CONFLICT(prayer_key) DO UPDATE SET
           remaining_count = kaza_counters.remaining_count + excluded.remaining_count,
           updated_at = excluded.updated_at`,
        [key, safeDays, now]
      );
    }
  });
}

// ---------- Daily Prayer Log Repository ----------

export async function getDailyLog(dateIso: string): Promise<DailyPrayerLog> {
  const db = await getDatabase();
  const found = await db.getFirstAsync<DailyPrayerLog>(
    'SELECT * FROM daily_prayer_logs WHERE date_iso = ?',
    [dateIso]
  );
  return (
    found ?? {
      date_iso: dateIso,
      sabah: 0,
      ogle: 0,
      ikindi: 0,
      aksam: 0,
      yatsi: 0,
    }
  );
}

export async function getDailyLogsRange(
  startIso: string,
  endIso: string
): Promise<DailyPrayerLog[]> {
  const db = await getDatabase();
  return db.getAllAsync<DailyPrayerLog>(
    `SELECT * FROM daily_prayer_logs
     WHERE date_iso >= ? AND date_iso <= ?
     ORDER BY date_iso ASC`,
    [startIso, endIso]
  );
}

export async function toggleDailyPrayer(
  dateIso: string,
  prayer: DailyPrayerKey
): Promise<DailyPrayerLog> {
  const db = await getDatabase();
  const current = await getDailyLog(dateIso);
  const nextVal = current[prayer] === 1 ? 0 : 1;
  const updated: DailyPrayerLog = { ...current, [prayer]: nextVal };

  await db.runAsync(
    `INSERT INTO daily_prayer_logs (date_iso, sabah, ogle, ikindi, aksam, yatsi)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(date_iso) DO UPDATE SET
       sabah = excluded.sabah,
       ogle = excluded.ogle,
       ikindi = excluded.ikindi,
       aksam = excluded.aksam,
       yatsi = excluded.yatsi`,
    [
      updated.date_iso,
      updated.sabah,
      updated.ogle,
      updated.ikindi,
      updated.aksam,
      updated.yatsi,
    ]
  );
  return updated;
}
