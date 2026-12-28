import { create } from 'zustand';
import {
  deleteLocation,
  getActiveLocation,
  getAlarmRules,
  getAllLocations,
  getAppSettings,
  getCacheSummary,
  getPrayerDay,
  getPrayerMonth,
  saveAlarmRule,
  saveAppSetting,
  setActiveLocation,
  upsertLocation,
} from '../db/repositories';
import { syncSingleMonthPrayerTimes, syncTwoMonthsPrayerTimes } from '../services/aladhanApi';
import { fetchCurrentGpsLocation } from '../services/locationService';
import {
  configureForegroundNotificationHandler,
  ensureNotificationChannels,
  getNotificationPermissionStatus,
  requestNotificationPermission,
  rescheduleNext7Days,
  syncOngoingNotification,
} from '../services/notificationEngine';
import {
  AlarmRule,
  AppSettings,
  LocationItem,
  PRAYER_ORDER,
  PrayerDayRecord,
  PrayerKey,
  ThemeModeSetting,
  TurkeyCityOption,
} from '../types/models';
import { computeOfflineDay, formatDateISO } from '../utils/prayerMath';

export type SyncStatus = 'idle' | 'syncing' | 'online' | 'offline' | 'error';

interface AppState {
  initialized: boolean;
  locations: LocationItem[];
  activeLocation: LocationItem | null;
  todayTimes: PrayerDayRecord | null;
  tomorrowTimes: PrayerDayRecord | null;
  monthCache: PrayerDayRecord[];
  alarmRules: Record<PrayerKey, AlarmRule>;
  settings: AppSettings;
  syncStatus: SyncStatus;
  lastError: string | null;
  cacheLatestDate: string | null;
  cacheSource: string | null;
  notificationGranted: boolean;
  scheduledAlarmCount: number;
  nextScheduledLabel: string | null;
  gpsLoading: boolean;

  bootstrap: () => Promise<void>;
  loadDayPair: (location: LocationItem) => Promise<void>;
  refreshPrayerTimes: (forceNetwork?: boolean) => Promise<void>;
  selectLocation: (locationId: number) => Promise<void>;
  addManualLocation: (city: TurkeyCityOption) => Promise<void>;
  useGpsLocation: () => Promise<void>;
  removeLocation: (locationId: number) => Promise<void>;
  updateAlarmRule: (prayerKey: PrayerKey, patch: Partial<AlarmRule>) => Promise<void>;
  updateSetting: (patch: Partial<AppSettings>) => Promise<void>;
  setThemeMode: (mode: ThemeModeSetting) => Promise<void>;
  requestPermissionsAndReschedule: () => Promise<boolean>;
  rescheduleAlarms: () => Promise<void>;
  syncOngoingPanel: () => Promise<void>;
  loadMonthTimes: (year: number, month1Based: number) => Promise<PrayerDayRecord[]>;
  clearError: () => void;
}

const DEFAULT_RULES: Record<PrayerKey, AlarmRule> = PRAYER_ORDER.reduce((acc, key) => {
  acc[key] = {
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
  return acc;
}, {} as Record<PrayerKey, AlarmRule>);

export const useAppStore = create<AppState>((set, get) => ({
  initialized: false,
  locations: [],
  activeLocation: null,
  todayTimes: null,
  tomorrowTimes: null,
  monthCache: [],
  alarmRules: DEFAULT_RULES,
  settings: {
    theme_mode: 'auto_prayer',
    kerahat_enabled: true,
    kerahat_minutes: 45,
    minute_offset: 0,
    ongoing_notification_enabled: false,
    flip_to_silence_enabled: true,
  },
  syncStatus: 'idle',
  lastError: null,
  cacheLatestDate: null,
  cacheSource: null,
  notificationGranted: false,
  scheduledAlarmCount: 0,
  nextScheduledLabel: null,
  gpsLoading: false,

  clearError: () => set({ lastError: null }),

  bootstrap: async () => {
    configureForegroundNotificationHandler();
    ensureNotificationChannels().catch(() => {});

    try {
      const [locations, activeLocation, alarmRules, settings, notifGranted] = await Promise.all([
        getAllLocations(),
        getActiveLocation(),
        getAlarmRules(),
        getAppSettings(),
        getNotificationPermissionStatus(),
      ]);

      set({
        locations,
        activeLocation,
        alarmRules,
        settings,
        notificationGranted: notifGranted,
      });

      if (activeLocation) {
        await get().loadDayPair(activeLocation);
        const summary = await getCacheSummary(activeLocation.id);
        set({
          cacheLatestDate: summary.latestDate,
          cacheSource: summary.source,
          initialized: true,
        });

        // Background sync if cache is empty or older than 20 days ahead
        const now = new Date();
        const horizon = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 20);
        const horizonIso = formatDateISO(horizon);
        if (!summary.latestDate || summary.latestDate < horizonIso || summary.source === 'adhan_offline') {
          get().refreshPrayerTimes(false).catch(() => {});
        } else {
          set({ syncStatus: 'online' });
          get().rescheduleAlarms().catch(() => {});
          get().syncOngoingPanel().catch(() => {});
        }
      } else {
        set({ initialized: true });
      }
    } catch (err) {
      set({
        initialized: true,
        syncStatus: 'error',
        lastError: err instanceof Error ? err.message : 'Uygulama başlatılırken hata oluştu.',
      });
    }
  },

  loadDayPair: async (location: LocationItem) => {
    const now = new Date();
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12, 0, 0);
    const todayIso = formatDateISO(now);
    const tomorrowIso = formatDateISO(tomorrow);

    const [cachedToday, cachedTomorrow, cachedMonth] = await Promise.all([
      getPrayerDay(location.id, todayIso),
      getPrayerDay(location.id, tomorrowIso),
      getPrayerMonth(location.id, now.getFullYear(), now.getMonth() + 1),
    ]);

    const todayTimes =
      cachedToday ?? computeOfflineDay(location.id, location.latitude, location.longitude, now);
    const tomorrowTimes =
      cachedTomorrow ??
      computeOfflineDay(location.id, location.latitude, location.longitude, tomorrow);

    set({ todayTimes, tomorrowTimes, monthCache: cachedMonth });
  },

  refreshPrayerTimes: async () => {
    const loc = get().activeLocation;
    if (!loc) return;

    set({ syncStatus: 'syncing', lastError: null });
    try {
      const result = await syncTwoMonthsPrayerTimes(loc);
      await get().loadDayPair(loc);
      const summary = await getCacheSummary(loc.id);

      set({
        syncStatus: result.usedFallback ? 'offline' : 'online',
        cacheLatestDate: summary.latestDate,
        cacheSource: summary.source,
      });

      await get().rescheduleAlarms();
    } catch (err) {
      set({
        syncStatus: 'error',
        lastError: err instanceof Error ? err.message : 'Vakitler güncellenemedi.',
      });
    }
  },

  selectLocation: async (locationId: number) => {
    await setActiveLocation(locationId);
    const [locations, activeLocation] = await Promise.all([
      getAllLocations(),
      getActiveLocation(),
    ]);
    set({ locations, activeLocation });
    if (activeLocation) {
      await get().loadDayPair(activeLocation);
      const summary = await getCacheSummary(activeLocation.id);
      set({ cacheLatestDate: summary.latestDate, cacheSource: summary.source });
      if (!summary.latestDate) {
        await get().refreshPrayerTimes();
      } else {
        await get().rescheduleAlarms();
      }
    }
  },

  addManualLocation: async (city: TurkeyCityOption) => {
    const saved = await upsertLocation({
      name: city.city,
      district: city.district,
      latitude: city.latitude,
      longitude: city.longitude,
      is_gps: false,
      setActive: true,
    });
    const locations = await getAllLocations();
    set({ locations, activeLocation: saved });
    await get().loadDayPair(saved);
    await get().refreshPrayerTimes();
  },

  useGpsLocation: async () => {
    set({ gpsLoading: true, lastError: null });
    try {
      const gps = await fetchCurrentGpsLocation();
      const saved = await upsertLocation({
        name: gps.city,
        district: gps.district,
        latitude: gps.latitude,
        longitude: gps.longitude,
        is_gps: true,
        setActive: true,
      });
      const locations = await getAllLocations();
      set({ locations, activeLocation: saved, gpsLoading: false });
      await get().loadDayPair(saved);
      await get().refreshPrayerTimes();
    } catch (err) {
      set({
        gpsLoading: false,
        lastError: err instanceof Error ? err.message : 'GPS konumu alınamadı.',
      });
    }
  },

  removeLocation: async (locationId: number) => {
    await deleteLocation(locationId);
    const [locations, activeLocation] = await Promise.all([
      getAllLocations(),
      getActiveLocation(),
    ]);
    set({ locations, activeLocation });
    if (activeLocation) {
      await get().loadDayPair(activeLocation);
      await get().rescheduleAlarms();
    }
  },

  updateAlarmRule: async (prayerKey: PrayerKey, patch: Partial<AlarmRule>) => {
    const current = get().alarmRules[prayerKey];
    const updated: AlarmRule = { ...current, ...patch, prayer_key: prayerKey };
    set((state) => ({
      alarmRules: { ...state.alarmRules, [prayerKey]: updated },
    }));
    await saveAlarmRule(updated);
    await get().rescheduleAlarms();
  },

  updateSetting: async (patch: Partial<AppSettings>) => {
    const updated: AppSettings = { ...get().settings, ...patch };
    set({ settings: updated });
    const writes: Promise<void>[] = [];
    if (patch.theme_mode !== undefined) {
      writes.push(saveAppSetting('theme_mode', updated.theme_mode));
    }
    if (patch.kerahat_enabled !== undefined) {
      writes.push(saveAppSetting('kerahat_enabled', updated.kerahat_enabled ? '1' : '0'));
    }
    if (patch.kerahat_minutes !== undefined) {
      writes.push(saveAppSetting('kerahat_minutes', String(updated.kerahat_minutes)));
    }
    if (patch.minute_offset !== undefined) {
      writes.push(saveAppSetting('minute_offset', String(updated.minute_offset)));
    }
    if (patch.ongoing_notification_enabled !== undefined) {
      writes.push(
        saveAppSetting(
          'ongoing_notification_enabled',
          updated.ongoing_notification_enabled ? '1' : '0'
        )
      );
    }
    if (patch.flip_to_silence_enabled !== undefined) {
      writes.push(
        saveAppSetting('flip_to_silence_enabled', updated.flip_to_silence_enabled ? '1' : '0')
      );
    }
    await Promise.all(writes);
    if (patch.minute_offset !== undefined) {
      await get().rescheduleAlarms();
      await get().syncOngoingPanel();
    } else if (patch.ongoing_notification_enabled !== undefined) {
      await get().syncOngoingPanel();
    }
  },

  setThemeMode: async (mode: ThemeModeSetting) => {
    await get().updateSetting({ theme_mode: mode });
  },

  requestPermissionsAndReschedule: async () => {
    const granted = await requestNotificationPermission();
    set({ notificationGranted: granted });
    if (granted) {
      await get().rescheduleAlarms();
    }
    return granted;
  },

  rescheduleAlarms: async () => {
    const { activeLocation, alarmRules, settings } = get();
    if (!activeLocation) return;
    try {
      const res = await rescheduleNext7Days(activeLocation, alarmRules, settings.minute_offset);
      set({
        notificationGranted: res.permissionGranted,
        scheduledAlarmCount: res.scheduledCount,
        nextScheduledLabel: res.nextLabel,
      });
    } catch {
      // Ignore scheduling failures on unsupported platforms (e.g. web preview)
    }
    get().syncOngoingPanel().catch(() => {});
  },

  syncOngoingPanel: async () => {
    const { activeLocation, todayTimes, tomorrowTimes, settings } = get();
    await syncOngoingNotification(
      settings.ongoing_notification_enabled,
      activeLocation,
      todayTimes,
      tomorrowTimes,
      settings.minute_offset
    );
  },

  loadMonthTimes: async (year: number, month1Based: number) => {
    const loc = get().activeLocation;
    if (!loc) return [];
    const cached = await getPrayerMonth(loc.id, year, month1Based);
    const daysInMonth = new Date(year, month1Based, 0).getDate();
    if (cached.length >= daysInMonth - 1) {
      return cached;
    }
    const synced = await syncSingleMonthPrayerTimes(loc, year, month1Based);
    return synced.days;
  },
}));
