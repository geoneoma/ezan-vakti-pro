import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { getDatabase } from '../db/database';

interface BackupPayload {
  app: 'ezan-vakti';
  version: 1;
  exportedAt: string;
  tables: {
    locations: Record<string, unknown>[];
    alarm_rules: Record<string, unknown>[];
    daily_prayer_logs: Record<string, unknown>[];
    kaza_counters: Record<string, unknown>[];
    dhikr_items: Record<string, unknown>[];
    quran_bookmarks: Record<string, unknown>[];
    app_settings: Record<string, unknown>[];
  };
}

export async function exportBackupJson(): Promise<string> {
  const db = await getDatabase();
  const [
    locations,
    alarm_rules,
    daily_prayer_logs,
    kaza_counters,
    dhikr_items,
    quran_bookmarks,
    app_settings,
  ] = await Promise.all([
    db.getAllAsync<Record<string, unknown>>('SELECT * FROM locations'),
    db.getAllAsync<Record<string, unknown>>('SELECT * FROM alarm_rules'),
    db.getAllAsync<Record<string, unknown>>('SELECT * FROM daily_prayer_logs'),
    db.getAllAsync<Record<string, unknown>>('SELECT * FROM kaza_counters'),
    db.getAllAsync<Record<string, unknown>>('SELECT * FROM dhikr_items'),
    db.getAllAsync<Record<string, unknown>>('SELECT * FROM quran_bookmarks'),
    db.getAllAsync<Record<string, unknown>>('SELECT * FROM app_settings'),
  ]);

  const payload: BackupPayload = {
    app: 'ezan-vakti',
    version: 1,
    exportedAt: new Date().toISOString(),
    tables: {
      locations,
      alarm_rules,
      daily_prayer_logs,
      kaza_counters,
      dhikr_items,
      quran_bookmarks,
      app_settings,
    },
  };

  const stamp = new Date().toISOString().slice(0, 10);
  const outFile = new File(Paths.cache, `ezan-vakti-yedek-${stamp}.json`);
  outFile.write(JSON.stringify(payload, null, 2));

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(outFile.uri, {
      mimeType: 'application/json',
      dialogTitle: 'Ezan Vakti Yedeğini Kaydet / Paylaş',
    });
  }

  return outFile.uri;
}

export async function importBackupJson(): Promise<{ restored: boolean; summary: string }> {
  const picked = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain', '*/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (picked.canceled || !picked.assets || picked.assets.length === 0) {
    return { restored: false, summary: 'İptal edildi.' };
  }

  const asset = picked.assets[0];
  const file = new File(asset.uri);
  const raw = await file.text();
  const parsed = JSON.parse(raw) as Partial<BackupPayload>;

  if (parsed.app !== 'ezan-vakti' || !parsed.tables) {
    throw new Error('Geçersiz yedek dosyası. Lütfen bu uygulamadan alınmış bir JSON seçin.');
  }

  const t = parsed.tables;
  const db = await getDatabase();

  await db.withTransactionAsync(async () => {
    if (Array.isArray(t.locations) && t.locations.length > 0) {
      await db.runAsync('DELETE FROM locations');
      for (const r of t.locations) {
        await db.runAsync(
          `INSERT INTO locations (id, name, district, latitude, longitude, is_active, is_gps, diyanet_ilce_id)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            Number(r.id) || null,
            String(r.name ?? ''),
            String(r.district ?? ''),
            Number(r.latitude ?? 0),
            Number(r.longitude ?? 0),
            Number(r.is_active ?? 0),
            Number(r.is_gps ?? 0),
            r.diyanet_ilce_id ? String(r.diyanet_ilce_id) : null,
          ]
        );
      }
    }

    if (Array.isArray(t.alarm_rules)) {
      for (const r of t.alarm_rules) {
        await db.runAsync(
          `INSERT OR REPLACE INTO alarm_rules
            (prayer_key, notify_at_time, sound_type, custom_sound_uri, custom_sound_name, pre_notify_enabled, pre_notify_minutes, auto_dnd_enabled, auto_dnd_minutes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            String(r.prayer_key ?? ''),
            Number(r.notify_at_time ?? 1),
            String(r.sound_type ?? 'ezan_chime'),
            r.custom_sound_uri ? String(r.custom_sound_uri) : null,
            r.custom_sound_name ? String(r.custom_sound_name) : null,
            Number(r.pre_notify_enabled ?? 0),
            Number(r.pre_notify_minutes ?? 15),
            Number(r.auto_dnd_enabled ?? 0),
            Number(r.auto_dnd_minutes ?? 20),
          ]
        );
      }
    }

    if (Array.isArray(t.daily_prayer_logs)) {
      await db.runAsync('DELETE FROM daily_prayer_logs');
      for (const r of t.daily_prayer_logs) {
        await db.runAsync(
          `INSERT OR REPLACE INTO daily_prayer_logs (date_iso, sabah, ogle, ikindi, aksam, yatsi)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            String(r.date_iso ?? ''),
            Number(r.sabah ?? 0),
            Number(r.ogle ?? 0),
            Number(r.ikindi ?? 0),
            Number(r.aksam ?? 0),
            Number(r.yatsi ?? 0),
          ]
        );
      }
    }

    if (Array.isArray(t.kaza_counters)) {
      for (const r of t.kaza_counters) {
        await db.runAsync(
          `INSERT OR REPLACE INTO kaza_counters (prayer_key, remaining_count, completed_count, updated_at)
           VALUES (?, ?, ?, ?)`,
          [
            String(r.prayer_key ?? ''),
            Number(r.remaining_count ?? 0),
            Number(r.completed_count ?? 0),
            Number(r.updated_at ?? Date.now()),
          ]
        );
      }
    }

    if (Array.isArray(t.dhikr_items) && t.dhikr_items.length > 0) {
      await db.runAsync('DELETE FROM dhikr_items');
      for (const r of t.dhikr_items) {
        await db.runAsync(
          `INSERT INTO dhikr_items (id, title, arabic_text, target_count, current_count, total_completed, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            Number(r.id) || null,
            String(r.title ?? ''),
            r.arabic_text ? String(r.arabic_text) : null,
            Number(r.target_count ?? 33),
            Number(r.current_count ?? 0),
            Number(r.total_completed ?? 0),
            Number(r.sort_order ?? 0),
          ]
        );
      }
    }

    if (Array.isArray(t.quran_bookmarks)) {
      await db.runAsync('DELETE FROM quran_bookmarks');
      for (const r of t.quran_bookmarks) {
        await db.runAsync(
          `INSERT INTO quran_bookmarks (surah_number, ayah_number, note, updated_at)
           VALUES (?, ?, ?, ?)`,
          [
            Number(r.surah_number ?? 1),
            Number(r.ayah_number ?? 1),
            r.note ? String(r.note) : null,
            Number(r.updated_at ?? Date.now()),
          ]
        );
      }
    }

    if (Array.isArray(t.app_settings)) {
      for (const r of t.app_settings) {
        await db.runAsync(
          `INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)`,
          [String(r.key ?? ''), String(r.value ?? '')]
        );
      }
    }
  });

  return {
    restored: true,
    summary: `${t.daily_prayer_logs?.length ?? 0} günlük kayıt, ${t.dhikr_items?.length ?? 0} zikir ve ${t.quran_bookmarks?.length ?? 0} yer imi geri yüklendi.`,
  };
}
