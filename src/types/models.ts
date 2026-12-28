export type PrayerKey = 'imsak' | 'gunes' | 'ogle' | 'ikindi' | 'aksam' | 'yatsi';

export type SoundType = 'silent' | 'soft_bell' | 'ezan_chime' | 'default' | 'custom';

export type ThemeModeSetting = 'auto_prayer' | 'dark' | 'light';

export type EffectiveThemeMode = 'dark' | 'light';

export type PreNotifyMinutes = 5 | 15 | 30 | 45;

export interface LocationItem {
  id: number;
  name: string;
  district: string;
  latitude: number;
  longitude: number;
  is_active: number;
  is_gps: number;
  diyanet_ilce_id: string | null;
}

export interface PrayerDayRecord {
  id?: number;
  location_id: number;
  date_iso: string; // YYYY-MM-DD
  hijri_date: string;
  imsak: string; // HH:MM
  gunes: string; // HH:MM
  ogle: string; // HH:MM
  ikindi: string; // HH:MM
  aksam: string; // HH:MM
  yatsi: string; // HH:MM
  source: 'aladhan_method13' | 'adhan_offline';
  updated_at: number;
}

export interface AlarmRule {
  prayer_key: PrayerKey;
  notify_at_time: number; // 0 | 1
  sound_type: SoundType;
  custom_sound_uri: string | null;
  custom_sound_name: string | null;
  pre_notify_enabled: number; // 0 | 1
  pre_notify_minutes: PreNotifyMinutes;
  auto_dnd_enabled: number; // 0 | 1
  auto_dnd_minutes: number;
}

export interface AppSettings {
  theme_mode: ThemeModeSetting;
  kerahat_enabled: boolean;
  kerahat_minutes: number;
  minute_offset: number;
  ongoing_notification_enabled: boolean;
  flip_to_silence_enabled: boolean;
}

export type KazaPrayerKey = 'sabah' | 'ogle' | 'ikindi' | 'aksam' | 'yatsi' | 'vitir';

export type DailyPrayerKey = 'sabah' | 'ogle' | 'ikindi' | 'aksam' | 'yatsi';

export interface DhikrItem {
  id: number;
  title: string;
  arabic_text: string | null;
  target_count: number;
  current_count: number;
  total_completed: number;
  sort_order: number;
}

export interface KazaCounter {
  prayer_key: KazaPrayerKey;
  remaining_count: number;
  completed_count: number;
  updated_at: number;
}

export interface DailyPrayerLog {
  date_iso: string;
  sabah: number;
  ogle: number;
  ikindi: number;
  aksam: number;
  yatsi: number;
}

export const KAZA_ORDER: KazaPrayerKey[] = [
  'sabah',
  'ogle',
  'ikindi',
  'aksam',
  'yatsi',
  'vitir',
];

export const DAILY_ORDER: DailyPrayerKey[] = [
  'sabah',
  'ogle',
  'ikindi',
  'aksam',
  'yatsi',
];

export const KAZA_LABELS: Record<KazaPrayerKey, string> = {
  sabah: 'Sabah',
  ogle: 'Öğle',
  ikindi: 'İkindi',
  aksam: 'Akşam',
  yatsi: 'Yatsı',
  vitir: 'Vitir',
};

export interface KerahatInfo {
  isActive: boolean;
  type: 'israk' | 'zeval' | 'isfirar' | null;
  label: string;
  description: string;
  startTime: string;
  endTime: string;
  remainingMinutes: number;
}

export interface ComputedPrayerState {
  currentKey: PrayerKey;
  currentLabel: string;
  currentTime: string;
  nextKey: PrayerKey;
  nextLabel: string;
  nextTime: string;
  nextIsTomorrow: boolean;
  remainingMs: number;
  remainingFormatted: string; // HH:MM:SS
  progress: number; // 0..1
  kerahat: KerahatInfo;
  adjustedTimes: Record<PrayerKey, string>;
}

export interface TurkeyCityOption {
  city: string;
  district: string;
  latitude: number;
  longitude: number;
}

export const PRAYER_ORDER: PrayerKey[] = [
  'imsak',
  'gunes',
  'ogle',
  'ikindi',
  'aksam',
  'yatsi',
];

export const PRAYER_LABELS: Record<PrayerKey, string> = {
  imsak: 'İmsak',
  gunes: 'Güneş',
  ogle: 'Öğle',
  ikindi: 'İkindi',
  aksam: 'Akşam',
  yatsi: 'Yatsı',
};

export const SOUND_LABELS: Record<SoundType, string> = {
  ezan_chime: 'Ezan Uyarı Zili',
  soft_bell: 'Yumuşak Çan',
  default: 'Telefon Sesi',
  silent: 'Sessiz',
  custom: 'Özel MP3',
};
