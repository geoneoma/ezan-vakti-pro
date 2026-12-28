import {
  AlarmRule,
  AppSettings,
  LocationItem,
  PRAYER_ORDER,
  PrayerDayRecord,
  PrayerKey,
  ThemeModeSetting,
} from '../types/models';
import { getDatabase } from './database';

export async function getAllLocations(): Promise<LocationItem[]> {
  const db = await getDatabase();
  return db.getAllAsync<LocationItem>('SELECT * FROM locations ORDER BY is_active DESC, is_gps DESC, id ASC');
}

export async function getActiveLocation(): Promise<LocationItem | null> {
  const db = await getDatabase();
  return db.getFirstAsync<LocationItem>('SELECT * FROM locations WHERE is_active = 1 LIMIT 1');
}

export async function setActiveLocation(locationId: number): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE locations SET is_active = 0');
    await db.runAsync('UPDATE locations SET is_active = 1 WHERE id = ?', [locationId]);
  });
}

export async function upsertLocation(params: {
  name: string;
  district: string;
  latitude: number;
  longitude: number;
  is_gps: boolean;
  setActive?: boolean;
}): Promise<LocationItem> {
  const db = await getDatabase();

  let existing: LocationItem | null = null;
  if (params.is_gps) {
    existing = await db.getFirstAsync<LocationItem>(
      'SELECT * FROM locations WHERE is_gps = 1 LIMIT 1'
    );
  } else {
    existing = await db.getFirstAsync<LocationItem>(
      'SELECT * FROM locations WHERE name = ? AND district = ? AND is_gps = 0 LIMIT 1',
      [params.name, params.district]
    );
  }

  let targetId: number;
  if (existing) {
    await db.runAsync(
      'UPDATE locations SET name = ?, district = ?, latitude = ?, longitude = ? WHERE id = ?',
      [params.name, params.district, params.latitude, params.longitude, existing.id]
    );
    targetId = existing.id;
  } else {
    const res = await db.runAsync(
      `INSERT INTO locations (name, district, latitude, longitude, is_active, is_gps, diyanet_ilce_id)
       VALUES (?, ?, ?, ?, 0, ?, NULL)`,
      [params.name, params.district, params.latitude, params.longitude, params.is_gps ? 1 : 0]
    );
    targetId = res.lastInsertRowId;
  }

  if (params.setActive !== false) {
    await setActiveLocation(targetId);
  }

  const saved = await db.getFirstAsync<LocationItem>('SELECT * FROM locations WHERE id = ?', [
    targetId,
  ]);
  if (!saved) {
    throw new Error('Konum kaydedilemedi.');
  }
  return saved;
}

export async function deleteLocation(locationId: number): Promise<void> {
  const db = await getDatabase();
  const countRow = await db.getFirstAsync<{ cnt: number }>('SELECT COUNT(*) as cnt FROM locations');
  if (!countRow || countRow.cnt <= 1) {
    return; // Always retain at least one location
  }
  const target = await db.getFirstAsync<LocationItem>('SELECT * FROM locations WHERE id = ?', [
    locationId,
  ]);
  await db.runAsync('DELETE FROM locations WHERE id = ?', [locationId]);
  if (target?.is_active === 1) {
    const first = await db.getFirstAsync<LocationItem>('SELECT * FROM locations ORDER BY id ASC LIMIT 1');
    if (first) {
      await setActiveLocation(first.id);
    }
  }
}

export async function savePrayerDaysBatch(days: PrayerDayRecord[]): Promise<void> {
  if (days.length === 0) return;
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    for (const day of days) {
      await db.runAsync(
        `INSERT INTO prayer_times_cache
          (location_id, date_iso, hijri_date, imsak, gunes, ogle, ikindi, aksam, yatsi, source, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(location_id, date_iso) DO UPDATE SET
           hijri_date = excluded.hijri_date,
           imsak = excluded.imsak,
           gunes = excluded.gunes,
           ogle = excluded.ogle,
           ikindi = excluded.ikindi,
           aksam = excluded.aksam,
           yatsi = excluded.yatsi,
           source = excluded.source,
           updated_at = excluded.updated_at`,
        [
          day.location_id,
          day.date_iso,
          day.hijri_date,
          day.imsak,
          day.gunes,
          day.ogle,
          day.ikindi,
          day.aksam,
          day.yatsi,
          day.source,
          day.updated_at,
        ]
      );
    }
  });
}

export async function getPrayerDay(
  locationId: number,
  dateIso: string
): Promise<PrayerDayRecord | null> {
  const db = await getDatabase();
  return db.getFirstAsync<PrayerDayRecord>(
    'SELECT * FROM prayer_times_cache WHERE location_id = ? AND date_iso = ? LIMIT 1',
    [locationId, dateIso]
  );
}

export async function getPrayerRange(
  locationId: number,
  startIso: string,
  endIso: string
): Promise<PrayerDayRecord[]> {
  const db = await getDatabase();
  return db.getAllAsync<PrayerDayRecord>(
    `SELECT * FROM prayer_times_cache
     WHERE location_id = ? AND date_iso >= ? AND date_iso <= ?
     ORDER BY date_iso ASC`,
    [locationId, startIso, endIso]
  );
}

export async function getPrayerMonth(
  locationId: number,
  year: number,
  month1Based: number
): Promise<PrayerDayRecord[]> {
  const prefix = `${year}-${String(month1Based).padStart(2, '0')}-%`;
  const db = await getDatabase();
  return db.getAllAsync<PrayerDayRecord>(
    `SELECT * FROM prayer_times_cache
     WHERE location_id = ? AND date_iso LIKE ?
     ORDER BY date_iso ASC`,
    [locationId, prefix]
  );
}

export async function getCacheSummary(
  locationId: number
): Promise<{ count: number; latestDate: string | null; source: string | null }> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ count: number; latestDate: string | null }>(
    `SELECT COUNT(*) as count, MAX(date_iso) as latestDate
     FROM prayer_times_cache WHERE location_id = ?`,
    [locationId]
  );
  const srcRow = await db.getFirstAsync<{ source: string }>(
    `SELECT source FROM prayer_times_cache WHERE location_id = ? ORDER BY updated_at DESC LIMIT 1`,
    [locationId]
  );
  return {
    count: row?.count ?? 0,
    latestDate: row?.latestDate ?? null,
    source: srcRow?.source ?? null,
  };
}

export async function getAlarmRules(): Promise<Record<PrayerKey, AlarmRule>> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<AlarmRule>('SELECT * FROM alarm_rules');
  const map = {} as Record<PrayerKey, AlarmRule>;
  for (const key of PRAYER_ORDER) {
    const found = rows.find((r) => r.prayer_key === key);
    map[key] =
      found ?? {
        prayer_key: key,
        notify_at_time: 1,
        sound_type: key === 'gunes' ? 'soft_bell' : 'ezan_chime',
        custom_sound_uri: null,
        custom_sound_name: null,
        pre_notify_enabled: 0,
        pre_notify_minutes: 15,
        auto_dnd_enabled: 0,
        auto_dnd_minutes: 20,
      };
  }
  return map;
}

export async function saveAlarmRule(rule: AlarmRule): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO alarm_rules
      (prayer_key, notify_at_time, sound_type, custom_sound_uri, custom_sound_name, pre_notify_enabled, pre_notify_minutes, auto_dnd_enabled, auto_dnd_minutes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(prayer_key) DO UPDATE SET
       notify_at_time = excluded.notify_at_time,
       sound_type = excluded.sound_type,
       custom_sound_uri = excluded.custom_sound_uri,
       custom_sound_name = excluded.custom_sound_name,
       pre_notify_enabled = excluded.pre_notify_enabled,
       pre_notify_minutes = excluded.pre_notify_minutes,
       auto_dnd_enabled = excluded.auto_dnd_enabled,
       auto_dnd_minutes = excluded.auto_dnd_minutes`,
    [
      rule.prayer_key,
      rule.notify_at_time,
      rule.sound_type,
      rule.custom_sound_uri,
      rule.custom_sound_name,
      rule.pre_notify_enabled,
      rule.pre_notify_minutes,
      rule.auto_dnd_enabled,
      rule.auto_dnd_minutes,
    ]
  );
}

export async function getAppSettings(): Promise<AppSettings> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM app_settings');
  const dict: Record<string, string> = {};
  for (const row of rows) {
    dict[row.key] = row.value;
  }

  const themeRaw = dict.theme_mode;
  const theme_mode: ThemeModeSetting =
    themeRaw === 'dark' || themeRaw === 'light' || themeRaw === 'auto_prayer'
      ? themeRaw
      : 'auto_prayer';

  return {
    theme_mode,
    kerahat_enabled: dict.kerahat_enabled !== '0',
    kerahat_minutes: Number(dict.kerahat_minutes) || 45,
    minute_offset: Number(dict.minute_offset) || 0,
    ongoing_notification_enabled: dict.ongoing_notification_enabled === '1',
    flip_to_silence_enabled: dict.flip_to_silence_enabled !== '0',
  };
}

export async function saveAppSetting(key: string, value: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO app_settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [key, value]
  );
}
