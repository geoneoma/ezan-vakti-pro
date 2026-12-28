import { getDatabase } from './database';

export interface QuranAyah {
  numberInSurah: number;
  arabic: string;
  diyanet: string;
  yazir: string;
  audioUrl: string | null;
}

export interface CachedSurahPayload {
  surahNumber: number;
  nameTr: string;
  nameAr: string;
  ayahs: QuranAyah[];
  fetchedAt: number;
}

export interface QuranBookmark {
  id: number;
  surah_number: number;
  ayah_number: number;
  note: string | null;
  updated_at: number;
}

export interface LastReadPosition {
  surahNumber: number;
  ayahNumber: number;
}

export async function getCachedSurah(surahNumber: number): Promise<CachedSurahPayload | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ payload_json: string }>(
    'SELECT payload_json FROM quran_cache WHERE surah_number = ?',
    [surahNumber]
  );
  if (!row) return null;
  try {
    return JSON.parse(row.payload_json) as CachedSurahPayload;
  } catch {
    return null;
  }
}

export async function saveCachedSurah(payload: CachedSurahPayload): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO quran_cache (surah_number, payload_json, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(surah_number) DO UPDATE SET
       payload_json = excluded.payload_json,
       updated_at = excluded.updated_at`,
    [payload.surahNumber, JSON.stringify(payload), Date.now()]
  );
}

export async function getCachedSurahNumbers(): Promise<number[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ surah_number: number }>(
    'SELECT surah_number FROM quran_cache ORDER BY surah_number ASC'
  );
  return rows.map((r) => r.surah_number);
}

export async function deleteCachedSurah(surahNumber: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM quran_cache WHERE surah_number = ?', [surahNumber]);
}

export async function getAllBookmarks(): Promise<QuranBookmark[]> {
  const db = await getDatabase();
  return db.getAllAsync<QuranBookmark>(
    'SELECT * FROM quran_bookmarks ORDER BY updated_at DESC'
  );
}

export async function upsertBookmark(
  surahNumber: number,
  ayahNumber: number,
  note: string | null = null
): Promise<QuranBookmark> {
  const db = await getDatabase();
  const existing = await db.getFirstAsync<QuranBookmark>(
    'SELECT * FROM quran_bookmarks WHERE surah_number = ? AND ayah_number = ? LIMIT 1',
    [surahNumber, ayahNumber]
  );
  const now = Date.now();
  if (existing) {
    await db.runAsync(
      'UPDATE quran_bookmarks SET note = ?, updated_at = ? WHERE id = ?',
      [note, now, existing.id]
    );
    return { ...existing, note, updated_at: now };
  }
  const res = await db.runAsync(
    'INSERT INTO quran_bookmarks (surah_number, ayah_number, note, updated_at) VALUES (?, ?, ?, ?)',
    [surahNumber, ayahNumber, note, now]
  );
  return {
    id: res.lastInsertRowId,
    surah_number: surahNumber,
    ayah_number: ayahNumber,
    note,
    updated_at: now,
  };
}

export async function deleteBookmark(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM quran_bookmarks WHERE id = ?', [id]);
}

export async function getLastRead(): Promise<LastReadPosition | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM app_settings WHERE key = 'quran_last_read' LIMIT 1"
  );
  if (!row) return null;
  try {
    const parsed = JSON.parse(row.value) as Partial<LastReadPosition>;
    if (
      typeof parsed.surahNumber === 'number' &&
      parsed.surahNumber >= 1 &&
      parsed.surahNumber <= 114
    ) {
      return {
        surahNumber: parsed.surahNumber,
        ayahNumber: typeof parsed.ayahNumber === 'number' ? parsed.ayahNumber : 1,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function saveLastRead(surahNumber: number, ayahNumber: number): Promise<void> {
  const db = await getDatabase();
  const payload = JSON.stringify({ surahNumber, ayahNumber });
  await db.runAsync(
    `INSERT INTO app_settings (key, value) VALUES ('quran_last_read', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [payload]
  );
}
