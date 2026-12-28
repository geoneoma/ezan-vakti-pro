import * as SQLite from 'expo-sqlite';
import { DEFAULT_LOCATION } from '../data/turkeyLocations';
import { PRAYER_ORDER, PrayerKey } from '../types/models';
import { SCHEMA_SQL } from './schema';

const DB_NAME = 'ezan_vakti.db';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function seedDefaults(db: SQLite.SQLiteDatabase): Promise<void> {
  // 1. Seed default location (İstanbul / Fatih) if none exist
  const locRow = await db.getFirstAsync<{ cnt: number }>('SELECT COUNT(*) as cnt FROM locations');
  if (!locRow || locRow.cnt === 0) {
    await db.runAsync(
      `INSERT INTO locations (name, district, latitude, longitude, is_active, is_gps, diyanet_ilce_id)
       VALUES (?, ?, ?, ?, 1, 0, NULL)`,
      [
        DEFAULT_LOCATION.city,
        DEFAULT_LOCATION.district,
        DEFAULT_LOCATION.latitude,
        DEFAULT_LOCATION.longitude,
      ]
    );
  }

  // 2. Seed default alarm_rules for all 6 prayer times
  for (const key of PRAYER_ORDER) {
    const defaultSound = key === 'gunes' ? 'soft_bell' : 'ezan_chime';
    const defaultPreEnabled = key === 'gunes' ? 0 : 0;
    await db.runAsync(
      `INSERT OR IGNORE INTO alarm_rules
        (prayer_key, notify_at_time, sound_type, custom_sound_uri, custom_sound_name, pre_notify_enabled, pre_notify_minutes, auto_dnd_enabled, auto_dnd_minutes)
       VALUES (?, 1, ?, NULL, NULL, ?, 15, 0, 20)`,
      [key, defaultSound, defaultPreEnabled]
    );
  }

  // 3. Seed default kaza_counters (for Phase 2 readiness)
  const kazaKeys = ['sabah', 'ogle', 'ikindi', 'aksam', 'yatsi', 'vitir'];
  const now = Date.now();
  for (const key of kazaKeys) {
    await db.runAsync(
      `INSERT OR IGNORE INTO kaza_counters (prayer_key, remaining_count, completed_count, updated_at)
       VALUES (?, 0, 0, ?)`,
      [key, now]
    );
  }

  // 4. Seed default app_settings
  const defaults: Record<string, string> = {
    theme_mode: 'auto_prayer',
    kerahat_enabled: '1',
    kerahat_minutes: '45',
    minute_offset: '0',
    ongoing_notification_enabled: '0',
    flip_to_silence_enabled: '1',
  };

  for (const [k, v] of Object.entries(defaults)) {
    await db.runAsync(`INSERT OR IGNORE INTO app_settings (key, value) VALUES (?, ?)`, [k, v]);
  }

  // 5. Seed classic dhikr items on first launch
  const dhikrRow = await db.getFirstAsync<{ cnt: number }>('SELECT COUNT(*) as cnt FROM dhikr_items');
  if (!dhikrRow || dhikrRow.cnt === 0) {
    const defaultDhikrs: { title: string; arabic: string; target: number }[] = [
      { title: 'Sübhanallah', arabic: 'سُبْحَانَ اللّٰهِ', target: 33 },
      { title: 'Elhamdülillah', arabic: 'اَلْحَمْدُ لِلّٰهِ', target: 33 },
      { title: 'Allahu Ekber', arabic: 'اَللّٰهُ اَكْبَرُ', target: 33 },
      { title: 'Lâ ilâhe illallah', arabic: 'لَا إِلٰهَ إِلَّا اللّٰهُ', target: 100 },
      { title: 'Salavat-ı Şerife', arabic: 'اَللّٰهُمَّ صَلِّ عَلٰى مُحَمَّدٍ', target: 100 },
      { title: 'Estağfirullah', arabic: 'أَسْتَغْفِرُ اللّٰهَ الْعَظِيمَ', target: 100 },
    ];
    for (let i = 0; i < defaultDhikrs.length; i++) {
      const item = defaultDhikrs[i];
      await db.runAsync(
        `INSERT INTO dhikr_items (title, arabic_text, target_count, current_count, total_completed, sort_order)
         VALUES (?, ?, ?, 0, 0, ?)`,
        [item.title, item.arabic, item.target, i + 1]
      );
    }
  }

  // Ensure at least one location is marked active
  const activeRow = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM locations WHERE is_active = 1 LIMIT 1'
  );
  if (!activeRow) {
    const first = await db.getFirstAsync<{ id: number }>('SELECT id FROM locations LIMIT 1');
    if (first) {
      await db.runAsync('UPDATE locations SET is_active = 1 WHERE id = ?', [first.id]);
    }
  }
}

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await db.execAsync('PRAGMA foreign_keys = ON;');
      await db.execAsync(SCHEMA_SQL);
      await seedDefaults(db);
      return db;
    })();
  }
  return dbPromise;
}

export function isPrayerKey(value: string): value is PrayerKey {
  return PRAYER_ORDER.includes(value as PrayerKey);
}
