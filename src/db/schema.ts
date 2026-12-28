export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS locations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  district TEXT NOT NULL,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 0,
  is_gps INTEGER NOT NULL DEFAULT 0,
  diyanet_ilce_id TEXT NULL
);

CREATE TABLE IF NOT EXISTS prayer_times_cache (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  location_id INTEGER NOT NULL,
  date_iso TEXT NOT NULL,
  hijri_date TEXT NOT NULL,
  imsak TEXT NOT NULL,
  gunes TEXT NOT NULL,
  ogle TEXT NOT NULL,
  ikindi TEXT NOT NULL,
  aksam TEXT NOT NULL,
  yatsi TEXT NOT NULL,
  source TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(location_id, date_iso),
  FOREIGN KEY(location_id) REFERENCES locations(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_prayer_times_loc_date
  ON prayer_times_cache(location_id, date_iso);

CREATE TABLE IF NOT EXISTS alarm_rules (
  prayer_key TEXT PRIMARY KEY,
  notify_at_time INTEGER NOT NULL DEFAULT 1,
  sound_type TEXT NOT NULL DEFAULT 'ezan_chime',
  custom_sound_uri TEXT NULL,
  custom_sound_name TEXT NULL,
  pre_notify_enabled INTEGER NOT NULL DEFAULT 0,
  pre_notify_minutes INTEGER NOT NULL DEFAULT 15,
  auto_dnd_enabled INTEGER NOT NULL DEFAULT 0,
  auto_dnd_minutes INTEGER NOT NULL DEFAULT 20
);

CREATE TABLE IF NOT EXISTS daily_prayer_logs (
  date_iso TEXT PRIMARY KEY,
  sabah INTEGER NOT NULL DEFAULT 0,
  ogle INTEGER NOT NULL DEFAULT 0,
  ikindi INTEGER NOT NULL DEFAULT 0,
  aksam INTEGER NOT NULL DEFAULT 0,
  yatsi INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS kaza_counters (
  prayer_key TEXT PRIMARY KEY,
  remaining_count INTEGER NOT NULL DEFAULT 0,
  completed_count INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS dhikr_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  arabic_text TEXT NULL,
  target_count INTEGER NOT NULL DEFAULT 33,
  current_count INTEGER NOT NULL DEFAULT 0,
  total_completed INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS quran_bookmarks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  surah_number INTEGER NOT NULL,
  ayah_number INTEGER NOT NULL,
  note TEXT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS quran_cache (
  surah_number INTEGER PRIMARY KEY,
  payload_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;
