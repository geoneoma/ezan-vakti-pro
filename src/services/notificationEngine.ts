import Constants from 'expo-constants';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { getPrayerRange } from '../db/repositories';
import {
  AlarmRule,
  LocationItem,
  PRAYER_LABELS,
  PRAYER_ORDER,
  PrayerDayRecord,
  PrayerKey,
  SoundType,
} from '../types/models';
import {
  applyMinuteOffset,
  buildDateAtTime,
  computeOfflineDay,
  formatDateISO,
  getPrayerState,
  pad2,
} from '../utils/prayerMath';

export const NOTIFICATION_CHANNELS = {
  CHIME: 'ezan_vakit_chime',
  BELL: 'ezan_vakit_bell',
  DEFAULT: 'ezan_vakit_default',
  SILENT: 'ezan_vakit_silent',
  CUSTOM: 'ezan_vakit_custom',
  PRE_ALERT: 'ezan_on_hatirlatma',
  ONGOING: 'surekli_vakit_paneli',
} as const;

export const ONGOING_NOTIFICATION_ID = 'ezan_ongoing_panel';

export function getChannelIdForSound(soundType: SoundType): string {
  switch (soundType) {
    case 'ezan_chime':
      return NOTIFICATION_CHANNELS.CHIME;
    case 'soft_bell':
      return NOTIFICATION_CHANNELS.BELL;
    case 'default':
      return NOTIFICATION_CHANNELS.DEFAULT;
    case 'custom':
      return NOTIFICATION_CHANNELS.CUSTOM;
    case 'silent':
    default:
      return NOTIFICATION_CHANNELS.SILENT;
  }
}

export function getSoundFilenameForType(soundType: SoundType): string | undefined {
  switch (soundType) {
    case 'ezan_chime':
    case 'custom':
      return 'ezan_chime.wav';
    case 'soft_bell':
      return 'soft_bell.wav';
    case 'default':
      return 'default';
    case 'silent':
    default:
      return undefined;
  }
}

export function configureForegroundNotificationHandler(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export async function ensureNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;

  await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNELS.CHIME, {
    name: 'Ezan Uyarı Zili (Vakit)',
    description: 'Namaz vakti girdiğinde özel harmonik uyarı zili ile bildirir.',
    importance: Notifications.AndroidImportance.MAX,
    sound: 'ezan_chime.wav',
    enableVibrate: true,
    vibrationPattern: [0, 350, 200, 350],
    lightColor: '#D4A853',
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    bypassDnd: false,
    audioAttributes: {
      usage: Notifications.AndroidAudioUsage.ALARM,
      contentType: Notifications.AndroidAudioContentType.SONIFICATION,
    },
  });

  await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNELS.BELL, {
    name: 'Yumuşak Çan (Vakit)',
    description: 'Vakit girdiğinde kısa yumuşak çan sesiyle bildirir.',
    importance: Notifications.AndroidImportance.MAX,
    sound: 'soft_bell.wav',
    enableVibrate: true,
    vibrationPattern: [0, 250, 150, 250],
    lightColor: '#2E8B6E',
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    audioAttributes: {
      usage: Notifications.AndroidAudioUsage.ALARM,
      contentType: Notifications.AndroidAudioContentType.SONIFICATION,
    },
  });

  await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNELS.DEFAULT, {
    name: 'Telefon Varsayılan Sesi (Vakit)',
    description: 'Telefonun varsayılan bildirim sesiyle uyarır.',
    importance: Notifications.AndroidImportance.MAX,
    sound: 'default',
    enableVibrate: true,
    lightColor: '#D4A853',
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });

  await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNELS.SILENT, {
    name: 'Sessiz Vakit Bildirimi',
    description: 'Sadece ekranda görünür, ses çalmaz.',
    importance: Notifications.AndroidImportance.HIGH,
    sound: null,
    enableVibrate: false,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });

  await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNELS.CUSTOM, {
    name: 'Özel Ezan MP3 Kanalı',
    description: 'Kendi MP3 ezan sesinizi Android kanal ayarlarından seçebilirsiniz.',
    importance: Notifications.AndroidImportance.MAX,
    sound: 'ezan_chime.wav',
    enableVibrate: true,
    vibrationPattern: [0, 400, 200, 400],
    lightColor: '#D4A853',
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    audioAttributes: {
      usage: Notifications.AndroidAudioUsage.ALARM,
      contentType: Notifications.AndroidAudioContentType.SONIFICATION,
    },
  });

  await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNELS.PRE_ALERT, {
    name: 'Vakit Öncesi Hatırlatma',
    description: 'Namaz vaktinden 5/15/30/45 dakika önce hatırlatır.',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'pre_alert.wav',
    enableVibrate: true,
    vibrationPattern: [0, 180, 120, 180],
    lightColor: '#2E8B6E',
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    audioAttributes: {
      usage: Notifications.AndroidAudioUsage.NOTIFICATION,
      contentType: Notifications.AndroidAudioContentType.SONIFICATION,
    },
  });

  await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNELS.ONGOING, {
    name: 'Sürekli Vakit Paneli',
    description: 'Bildirim çubuğunda sessiz 6 vakit özeti ve sıradaki vakti gösterir.',
    importance: Notifications.AndroidImportance.LOW,
    sound: null,
    enableVibrate: false,
    showBadge: false,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });
}

export async function syncOngoingNotification(
  enabled: boolean,
  location: LocationItem | null,
  todayTimes: PrayerDayRecord | null,
  tomorrowTimes: PrayerDayRecord | null,
  minuteOffset = 0
): Promise<void> {
  if (Platform.OS === 'web') return;

  try {
    if (!enabled || !location || !todayTimes || !tomorrowTimes) {
      await Notifications.dismissNotificationAsync(ONGOING_NOTIFICATION_ID);
      return;
    }

    await ensureNotificationChannels();
    const granted = await getNotificationPermissionStatus();
    if (!granted) return;

    const state = getPrayerState(todayTimes, tomorrowTimes, new Date(), 45, minuteOffset);
    const t = state.adjustedTimes;
    const locLabel = `${location.name}${location.district ? `/${location.district}` : ''}`;

    const summary = `İms ${t.imsak} • Gün ${t.gunes} • Öğl ${t.ogle} • İkn ${t.ikindi} • Akş ${t.aksam} • Yat ${t.yatsi}`;

    await Notifications.scheduleNotificationAsync({
      identifier: ONGOING_NOTIFICATION_ID,
      content: {
        title: `Sıradaki: ${state.nextLabel} ${state.nextTime}  •  ${locLabel}`,
        body: summary,
        sound: false,
        color: '#D4A853',
        sticky: true,
        autoDismiss: false,
        priority: Notifications.AndroidNotificationPriority.LOW,
        data: { type: 'ongoing_panel' },
      },
      trigger: {
        channelId: NOTIFICATION_CHANNELS.ONGOING,
      },
    });
  } catch {
    // Ignore errors when ongoing panel cannot be updated
  }
}

export async function getNotificationPermissionStatus(): Promise<boolean> {
  const perms = await Notifications.getPermissionsAsync();
  return perms.granted;
}

export async function requestNotificationPermission(): Promise<boolean> {
  await ensureNotificationChannels();
  const perms = await Notifications.requestPermissionsAsync();
  return perms.granted;
}

export interface RescheduleResult {
  scheduledCount: number;
  nextLabel: string | null;
  permissionGranted: boolean;
}

function formatAlarmSummary(prayerLabel: string, targetDate: Date, isPreAlert: boolean): string {
  const hhmm = `${pad2(targetDate.getHours())}:${pad2(targetDate.getMinutes())}`;
  const now = new Date();
  const isToday = formatDateISO(now) === formatDateISO(targetDate);
  const dayLabel = isToday ? 'Bugün' : `${targetDate.getDate()}.${pad2(targetDate.getMonth() + 1)}`;
  return `${dayLabel} ${hhmm} • ${prayerLabel}${isPreAlert ? ' (Ön)' : ''}`;
}

/**
 * Cancels previous alarms and schedules a rolling 7-day window of exact alarms
 * using Android setAlarmClock() delivery mode for Doze resistance.
 */
export async function rescheduleNext7Days(
  location: LocationItem,
  alarmRules: Record<PrayerKey, AlarmRule>,
  minuteOffset: number
): Promise<RescheduleResult> {
  await ensureNotificationChannels();

  const granted = await getNotificationPermissionStatus();
  if (!granted) {
    return { scheduledCount: 0, nextLabel: null, permissionGranted: false };
  }

  await Notifications.cancelAllScheduledNotificationsAsync();

  const now = new Date();
  const startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 6);

  const cachedDays = await getPrayerRange(
    location.id,
    formatDateISO(startDate),
    formatDateISO(endDate)
  );
  const dayMap = new Map<string, PrayerDayRecord>();
  for (const row of cachedDays) {
    dayMap.set(row.date_iso, row);
  }

  const locationLabel = `${location.name}${location.district ? ` / ${location.district}` : ''}`;
  let scheduledCount = 0;
  let earliestMs = Infinity;
  let nextLabel: string | null = null;

  for (let offset = 0; offset < 7; offset++) {
    const dt = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + offset, 12, 0, 0);
    const iso = formatDateISO(dt);
    const day =
      dayMap.get(iso) ??
      computeOfflineDay(location.id, location.latitude, location.longitude, dt);

    for (const key of PRAYER_ORDER) {
      const rule = alarmRules[key];
      if (!rule) continue;

      const timeStr = applyMinuteOffset(day[key], minuteOffset);
      const exactTime = buildDateAtTime(dt, timeStr);
      const label = PRAYER_LABELS[key];

      // 1. Pre-notification alert
      if (rule.pre_notify_enabled === 1) {
        const preTime = new Date(exactTime.getTime() - rule.pre_notify_minutes * 60 * 1000);
        if (preTime.getTime() > now.getTime() + 10_000) {
          await Notifications.scheduleNotificationAsync({
            content: {
              title: `${label} vaktine ${rule.pre_notify_minutes} dk kaldı`,
              body: `${locationLabel} • ${label} ${timeStr}`,
              sound: 'pre_alert.wav',
              priority: Notifications.AndroidNotificationPriority.HIGH,
              data: { prayerKey: key, type: 'pre_alert' },
            },
            trigger: {
              type: Notifications.SchedulableTriggerInputTypes.DATE,
              date: preTime,
              channelId: NOTIFICATION_CHANNELS.PRE_ALERT,
              delivery: 'alarmClock',
            },
          });
          scheduledCount++;
          if (preTime.getTime() < earliestMs) {
            earliestMs = preTime.getTime();
            nextLabel = formatAlarmSummary(label, preTime, true);
          }
        }
      }

      // 2. Exact prayer time alert
      if (rule.notify_at_time === 1 && exactTime.getTime() > now.getTime() + 10_000) {
        const channelId = getChannelIdForSound(rule.sound_type);
        const soundName = getSoundFilenameForType(rule.sound_type);

        await Notifications.scheduleNotificationAsync({
          content: {
            title: key === 'gunes' ? 'Güneş Doğuşu' : `${label} Vakti Girdi`,
            body: `${locationLabel} • Saat ${timeStr}`,
            sound: soundName ?? false,
            priority:
              rule.sound_type === 'silent'
                ? Notifications.AndroidNotificationPriority.HIGH
                : Notifications.AndroidNotificationPriority.MAX,
            data: { prayerKey: key, type: 'prayer_time', soundType: rule.sound_type },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: exactTime,
            channelId,
            delivery: 'alarmClock',
          },
        });
        scheduledCount++;
        if (exactTime.getTime() < earliestMs) {
          earliestMs = exactTime.getTime();
          nextLabel = formatAlarmSummary(label, exactTime, false);
        }
      }
    }
  }

  return { scheduledCount, nextLabel, permissionGranted: true };
}

export async function sendTestNotification(rule?: AlarmRule): Promise<boolean> {
  const granted = await requestNotificationPermission();
  if (!granted) return false;

  const soundType: SoundType = rule?.sound_type ?? 'ezan_chime';
  const channelId = getChannelIdForSound(soundType);
  const soundName = getSoundFilenameForType(soundType);
  const label = rule ? PRAYER_LABELS[rule.prayer_key] : 'Ezan Vakti';

  await Notifications.scheduleNotificationAsync({
    content: {
      title: `Test Bildirimi • ${label}`,
      body: 'Exact Alarm ve bildirim sesi başarıyla çalışıyor.',
      sound: soundName ?? false,
      priority: Notifications.AndroidNotificationPriority.MAX,
      data: { type: 'test' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: new Date(Date.now() + 5000),
      channelId,
      delivery: 'alarmClock',
    },
  });

  return true;
}

function getAndroidPackageName(): string {
  return Constants.expoConfig?.android?.package ?? 'com.ezanvakti.app';
}

export async function openBatteryOptimizationSettings(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await IntentLauncher.startActivityAsync(
      'android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS'
    );
  } catch {
    await IntentLauncher.startActivityAsync('android.settings.APPLICATION_DETAILS_SETTINGS', {
      data: `package:${getAndroidPackageName()}`,
    });
  }
}

export async function openExactAlarmSettings(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await IntentLauncher.startActivityAsync('android.settings.REQUEST_SCHEDULE_EXACT_ALARM', {
      data: `package:${getAndroidPackageName()}`,
    });
  } catch {
    await IntentLauncher.startActivityAsync('android.settings.APPLICATION_DETAILS_SETTINGS', {
      data: `package:${getAndroidPackageName()}`,
    });
  }
}

export async function openChannelSoundSettings(
  channelId: string = NOTIFICATION_CHANNELS.CUSTOM
): Promise<void> {
  if (Platform.OS !== 'android') return;
  await ensureNotificationChannels();
  try {
    await IntentLauncher.startActivityAsync('android.settings.CHANNEL_NOTIFICATION_SETTINGS', {
      extra: {
        'android.provider.extra.APP_PACKAGE': getAndroidPackageName(),
        'android.provider.extra.CHANNEL_ID': channelId,
      },
    });
  } catch {
    await IntentLauncher.startActivityAsync('android.settings.APP_NOTIFICATION_SETTINGS', {
      extra: {
        'android.provider.extra.APP_PACKAGE': getAndroidPackageName(),
      },
    });
  }
}

export async function openDndPolicySettings(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await IntentLauncher.startActivityAsync('android.settings.NOTIFICATION_POLICY_ACCESS_SETTINGS');
  } catch {
    await IntentLauncher.startActivityAsync('android.settings.APPLICATION_DETAILS_SETTINGS', {
      data: `package:${getAndroidPackageName()}`,
    });
  }
}
