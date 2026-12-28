import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CityPickerModal } from '../../src/components/CityPickerModal';
import { useAppStore } from '../../src/store/useAppStore';
import { useAppTheme } from '../../src/theme/useAppTheme';
import {
  PRAYER_LABELS,
  PRAYER_ORDER,
  PrayerKey,
  SOUND_LABELS,
  SoundType,
} from '../../src/types/models';
import { getRamadanStatus } from '../../src/utils/hijriCalendar';
import { formatTurkishDateLong, getPrayerState } from '../../src/utils/prayerMath';

const PRAYER_ICONS: Record<PrayerKey, keyof typeof Ionicons.glyphMap> = {
  imsak: 'moon-outline',
  gunes: 'sunny-outline',
  ogle: 'sunny',
  ikindi: 'partly-sunny-outline',
  aksam: 'moon',
  yatsi: 'cloudy-night-outline',
};

function getPrayerIcon(key: PrayerKey): keyof typeof Ionicons.glyphMap {
  return PRAYER_ICONS[key];
}

function getSoundIcon(soundType: SoundType, enabled: boolean): keyof typeof Ionicons.glyphMap {
  if (!enabled || soundType === 'silent') return 'notifications-off-outline';
  if (soundType === 'soft_bell') return 'notifications-outline';
  if (soundType === 'custom') return 'musical-notes';
  return 'volume-high-outline';
}

export default function HomeScreen() {
  const [now, setNow] = useState(() => new Date());
  const [pickerVisible, setPickerVisible] = useState(false);

  const activeLocation = useAppStore((s) => s.activeLocation);
  const todayTimes = useAppStore((s) => s.todayTimes);
  const tomorrowTimes = useAppStore((s) => s.tomorrowTimes);
  const alarmRules = useAppStore((s) => s.alarmRules);
  const settings = useAppStore((s) => s.settings);
  const syncStatus = useAppStore((s) => s.syncStatus);
  const cacheLatestDate = useAppStore((s) => s.cacheLatestDate);
  const cacheSource = useAppStore((s) => s.cacheSource);
  const notificationGranted = useAppStore((s) => s.notificationGranted);
  const scheduledAlarmCount = useAppStore((s) => s.scheduledAlarmCount);
  const refreshPrayerTimes = useAppStore((s) => s.refreshPrayerTimes);
  const updateAlarmRule = useAppStore((s) => s.updateAlarmRule);
  const requestPermissionsAndReschedule = useAppStore((s) => s.requestPermissionsAndReschedule);
  const syncOngoingPanel = useAppStore((s) => s.syncOngoingPanel);

  const palette = useAppTheme(now);

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setNow(new Date());
        syncOngoingPanel().catch(() => {});
      }
    });
    return () => sub.remove();
  }, [syncOngoingPanel]);

  const ramadanStatus = useMemo(
    () => getRamadanStatus(now, todayTimes, tomorrowTimes, settings.minute_offset),
    [now, todayTimes, tomorrowTimes, settings.minute_offset]
  );

  const prayerState = useMemo(() => {
    if (!todayTimes || !tomorrowTimes) return null;
    return getPrayerState(
      todayTimes,
      tomorrowTimes,
      now,
      settings.kerahat_minutes,
      settings.minute_offset
    );
  }, [todayTimes, tomorrowTimes, now, settings.kerahat_minutes, settings.minute_offset]);

  const handleCycleSound = async (key: PrayerKey) => {
    const rule = alarmRules[key];
    if (!rule) return;

    const cycle: SoundType[] = rule.custom_sound_uri
      ? ['ezan_chime', 'soft_bell', 'custom', 'silent']
      : ['ezan_chime', 'soft_bell', 'silent'];

    const currentIdx = cycle.indexOf(rule.sound_type);
    const nextSound = cycle[(currentIdx + 1) % cycle.length];

    Haptics.selectionAsync().catch(() => {});
    await updateAlarmRule(key, {
      notify_at_time: nextSound === 'silent' ? 0 : 1,
      sound_type: nextSound,
    });
  };

  const handleRefresh = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    await refreshPrayerTimes(true);
  };

  const sourceBadge =
    cacheSource === 'aladhan_method13'
      ? 'AlAdhan • Diyanet'
      : 'Çevrimdışı • Adhan (TR)';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={syncStatus === 'syncing'}
            onRefresh={handleRefresh}
            tintColor={palette.accent}
            colors={[palette.accent]}
          />
        }
      >
        {/* Top Bar */}
        <View style={styles.topBar}>
          <Pressable
            onPress={() => setPickerVisible(true)}
            style={[
              styles.locationPill,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Ionicons
              name={activeLocation?.is_gps ? 'navigate' : 'location'}
              size={15}
              color={palette.accent}
            />
            <Text
              numberOfLines={1}
              style={[styles.locationText, { color: palette.textPrimary }]}
            >
              {activeLocation
                ? `${activeLocation.name}${activeLocation.district ? ` / ${activeLocation.district}` : ''}`
                : 'Konum Seç'}
            </Text>
            <Ionicons name="chevron-down" size={14} color={palette.textMuted} />
          </Pressable>

          <Pressable
            onPress={() => {
              if (!notificationGranted) {
                requestPermissionsAndReschedule();
              } else {
                router.push('/(tabs)/settings');
              }
            }}
            style={[
              styles.statusPill,
              {
                backgroundColor: notificationGranted ? palette.emeraldSoft : palette.kerahatSoft,
                borderColor: notificationGranted ? palette.emerald : palette.kerahat,
              },
            ]}
          >
            <Ionicons
              name={notificationGranted ? 'notifications' : 'notifications-off'}
              size={14}
              color={notificationGranted ? palette.emerald : palette.kerahat}
            />
            <Text
              style={[
                styles.statusPillText,
                { color: notificationGranted ? palette.emerald : palette.kerahat },
              ]}
            >
              {notificationGranted ? `${scheduledAlarmCount}` : 'İzin'}
            </Text>
          </Pressable>
        </View>

        {/* Date Row */}
        <View style={styles.dateRow}>
          <Text style={[styles.dateGregorian, { color: palette.textPrimary }]}>
            {formatTurkishDateLong(now)}
          </Text>
          {todayTimes?.hijri_date ? (
            <Text style={[styles.dateHijri, { color: palette.accent }]}>
              {todayTimes.hijri_date}
            </Text>
          ) : null}
        </View>

        {/* Hero Countdown Card */}
        {prayerState ? (
          <View
            style={[
              styles.heroCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View style={styles.heroTopRow}>
              <View style={[styles.nextBadge, { backgroundColor: palette.accentSoft }]}>
                <Text style={[styles.nextBadgeText, { color: palette.accent }]}>
                  {prayerState.nextIsTomorrow ? 'YARINKİ VAKİT' : 'SIRADAKİ VAKİT'}
                </Text>
              </View>
              <Text style={[styles.themeHint, { color: palette.textMuted }]}>
                {palette.name}
              </Text>
            </View>

            <View style={styles.heroMainRow}>
              <View>
                <Text style={[styles.nextLabel, { color: palette.textPrimary }]}>
                  {prayerState.nextLabel}
                </Text>
                <Text style={[styles.nextTimeSub, { color: palette.textSecondary }]}>
                  Saat {prayerState.nextTime}
                </Text>
              </View>
              <Text style={[styles.countdownText, { color: palette.accent }]}>
                {prayerState.remainingFormatted}
              </Text>
            </View>

            {/* Progress Bar */}
            <View style={styles.progressWrap}>
              <View style={[styles.progressTrack, { backgroundColor: palette.surfaceElevated }]}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      backgroundColor: palette.emerald,
                      width: `${Math.round(prayerState.progress * 100)}%`,
                    },
                  ]}
                />
              </View>
              <View style={styles.progressLabels}>
                <Text style={[styles.progressText, { color: palette.textMuted }]}>
                  {prayerState.currentLabel} {prayerState.currentTime}
                </Text>
                <Text style={[styles.progressText, { color: palette.textMuted }]}>
                  %{Math.round(prayerState.progress * 100)}
                </Text>
                <Text style={[styles.progressText, { color: palette.textMuted }]}>
                  {prayerState.nextLabel} {prayerState.nextTime}
                </Text>
              </View>
            </View>

            {/* Active Kerahat Warning Banner */}
            {settings.kerahat_enabled && prayerState.kerahat.isActive ? (
              <View
                style={[
                  styles.kerahatBanner,
                  { backgroundColor: palette.kerahatSoft, borderColor: palette.kerahat },
                ]}
              >
                <Ionicons name="warning-outline" size={18} color={palette.kerahat} />
                <View style={styles.kerahatTextCol}>
                  <Text style={[styles.kerahatTitle, { color: palette.kerahat }]}>
                    {prayerState.kerahat.label} • {prayerState.kerahat.remainingMinutes} dk kaldı
                  </Text>
                  <Text style={[styles.kerahatSub, { color: palette.textSecondary }]}>
                    {prayerState.kerahat.startTime} – {prayerState.kerahat.endTime} arası
                  </Text>
                </View>
              </View>
            ) : null}

            {/* Ramadan Strip when inside Ramadan */}
            {ramadanStatus.isRamadan && ramadanStatus.remainingFormatted ? (
              <Pressable
                onPress={() => router.push('/calendar')}
                style={[
                  styles.ramadanBanner,
                  { backgroundColor: palette.emeraldSoft, borderColor: palette.emerald },
                ]}
              >
                <Ionicons name="moon" size={16} color={palette.emerald} />
                <Text style={[styles.ramadanText, { color: palette.emerald }]}>
                  Ramazan {ramadanStatus.currentDayNumber}. Gün •{' '}
                  {ramadanStatus.targetEvent === 'iftar' ? 'İftara' : 'Sahura'}{' '}
                  {ramadanStatus.remainingFormatted}
                </Text>
                <Ionicons name="chevron-forward" size={15} color={palette.emerald} />
              </Pressable>
            ) : null}
          </View>
        ) : (
          <View
            style={[
              styles.heroCard,
              styles.loadingCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <ActivityIndicator size="small" color={palette.accent} />
            <Text style={[styles.dateHijri, { color: palette.textMuted }]}>
              Vakitler hesaplanıyor...
            </Text>
          </View>
        )}

        {/* Notification permission nudge if denied */}
        {!notificationGranted ? (
          <Pressable
            onPress={requestPermissionsAndReschedule}
            style={[
              styles.permCard,
              { backgroundColor: palette.accentSoft, borderColor: palette.accent },
            ]}
          >
            <Ionicons name="notifications-outline" size={20} color={palette.accent} />
            <View style={styles.permTextCol}>
              <Text style={[styles.permTitle, { color: palette.textPrimary }]}>
                Bildirim iznini etkinleştirin
              </Text>
              <Text style={[styles.permSub, { color: palette.textSecondary }]}>
                7 günlük Exact Alarm planlayıcının çalışması için dokunun.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={palette.accent} />
          </Pressable>
        ) : null}

        {/* 6 Prayer Time Cards */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: palette.textMuted }]}>GÜNLÜK VAKİTLER</Text>
          {settings.minute_offset !== 0 ? (
            <Text style={[styles.offsetBadge, { color: palette.emerald }]}>
              Ofset: {settings.minute_offset > 0 ? `+${settings.minute_offset}` : settings.minute_offset} dk
            </Text>
          ) : null}
        </View>

        <View style={styles.prayerList}>
          {PRAYER_ORDER.map((key) => {
            const isCurrent = prayerState?.currentKey === key && !prayerState.nextIsTomorrow;
            const isNext = prayerState?.nextKey === key;
            const timeVal = prayerState?.adjustedTimes[key] ?? todayTimes?.[key] ?? '--:--';
            const rule = alarmRules[key];
            const soundEnabled = rule ? rule.notify_at_time === 1 && rule.sound_type !== 'silent' : false;

            return (
              <View
                key={key}
                style={[
                  styles.prayerRow,
                  {
                    backgroundColor: isCurrent
                      ? palette.accentSoft
                      : palette.surface,
                    borderColor: isCurrent
                      ? palette.accent
                      : isNext
                      ? palette.emerald
                      : palette.border,
                  },
                ]}
              >
                <View style={styles.prayerLeft}>
                  <View
                    style={[
                      styles.prayerIconWrap,
                      {
                        backgroundColor: isCurrent
                          ? palette.accent
                          : palette.surfaceElevated,
                      },
                    ]}
                  >
                    <Ionicons
                      name={getPrayerIcon(key)}
                      size={18}
                      color={isCurrent ? palette.accentText : palette.accent}
                    />
                  </View>
                  <View>
                    <View style={styles.prayerNameLine}>
                      <Text style={[styles.prayerName, { color: palette.textPrimary }]}>
                        {PRAYER_LABELS[key]}
                      </Text>
                      {isCurrent ? (
                        <View style={[styles.tagChip, { backgroundColor: palette.accent }]}>
                          <Text style={[styles.tagChipText, { color: palette.accentText }]}>
                            Aktif
                          </Text>
                        </View>
                      ) : isNext ? (
                        <View style={[styles.tagChip, { backgroundColor: palette.emeraldSoft }]}>
                          <Text style={[styles.tagChipText, { color: palette.emerald }]}>
                            Sıradaki
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={[styles.prayerSoundHint, { color: palette.textMuted }]}>
                      {rule?.notify_at_time === 1
                        ? rule.sound_type === 'custom' && rule.custom_sound_name
                          ? rule.custom_sound_name
                          : SOUND_LABELS[rule.sound_type]
                        : 'Sessiz'}
                      {rule?.pre_notify_enabled === 1 ? ` • ${rule.pre_notify_minutes} dk önce` : ''}
                    </Text>
                  </View>
                </View>

                <View style={styles.prayerRight}>
                  <Text
                    style={[
                      styles.prayerTime,
                      { color: isCurrent ? palette.accent : palette.textPrimary },
                    ]}
                  >
                    {timeVal}
                  </Text>
                  <Pressable
                    onPress={() => handleCycleSound(key)}
                    style={[
                      styles.soundBtn,
                      {
                        backgroundColor: soundEnabled
                          ? palette.emeraldSoft
                          : palette.surfaceElevated,
                      },
                    ]}
                    hitSlop={8}
                  >
                    <Ionicons
                      name={getSoundIcon(rule?.sound_type ?? 'silent', rule?.notify_at_time === 1)}
                      size={17}
                      color={soundEnabled ? palette.emerald : palette.textMuted}
                    />
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>

        {/* Quick Actions */}
        <View style={styles.quickRow}>
          <Pressable
            onPress={() => router.push('/imsakiye')}
            style={[
              styles.quickCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View style={[styles.quickIcon, { backgroundColor: palette.accentSoft }]}>
              <Ionicons name="calendar-outline" size={20} color={palette.accent} />
            </View>
            <Text style={[styles.quickTitle, { color: palette.textPrimary }]}>Aylık İmsakiye</Text>
            <Text style={[styles.quickSub, { color: palette.textMuted }]}>Tüm ay tablosu</Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/calendar')}
            style={[
              styles.quickCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View style={[styles.quickIcon, { backgroundColor: palette.emeraldSoft }]}>
              <Ionicons name="moon-outline" size={20} color={palette.emerald} />
            </View>
            <Text style={[styles.quickTitle, { color: palette.textPrimary }]}>Dini Günler</Text>
            <Text style={[styles.quickSub, { color: palette.textMuted }]}>Ramazan & Hicri</Text>
          </Pressable>
        </View>

        {/* Footer Cache Info */}
        <View style={styles.footer}>
          <Ionicons
            name={cacheSource === 'aladhan_method13' ? 'cloud-done-outline' : 'shield-checkmark-outline'}
            size={14}
            color={palette.textMuted}
          />
          <Text style={[styles.footerText, { color: palette.textMuted }]}>
            {sourceBadge}
            {cacheLatestDate ? ` • Önbellek: ${cacheLatestDate}` : ''}
          </Text>
        </View>
      </ScrollView>

      <CityPickerModal
        visible={pickerVisible}
        onClose={() => setPickerVisible(false)}
        palette={palette}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 28,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 14,
  },
  locationPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  locationText: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusPillText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  dateRow: {
    marginBottom: 14,
    paddingHorizontal: 2,
  },
  dateGregorian: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 18,
  },
  dateHijri: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 13,
    marginTop: 2,
  },
  heroCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
    marginBottom: 16,
  },
  loadingCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    gap: 10,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  nextBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  nextBadgeText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 0.9,
  },
  themeHint: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11,
  },
  heroMainRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  nextLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 28,
    lineHeight: 33,
  },
  nextTimeSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 13,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  countdownText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 34,
    letterSpacing: 0.5,
    fontVariant: ['tabular-nums'],
  },
  progressWrap: {
    gap: 7,
  },
  progressTrack: {
    height: 7,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  kerahatBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  kerahatTextCol: { flex: 1 },
  kerahatTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
  },
  kerahatSub: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 11,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  ramadanBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  ramadanText: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  permCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: 15,
    borderWidth: 1,
    marginBottom: 14,
  },
  permTextCol: { flex: 1 },
  permTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13,
  },
  permSub: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 12,
    marginTop: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 9,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
    letterSpacing: 1,
  },
  offsetBadge: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  prayerList: {
    gap: 8,
    marginBottom: 16,
  },
  prayerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 13,
    borderRadius: 16,
    borderWidth: 1,
  },
  prayerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  prayerIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prayerNameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  prayerName: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 16,
  },
  tagChip: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  tagChipText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
  },
  prayerSoundHint: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 11,
    marginTop: 2,
    maxWidth: 155,
  },
  prayerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  prayerTime: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 20,
    fontVariant: ['tabular-nums'],
  },
  soundBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  quickCard: {
    flex: 1,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  quickIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  quickTitle: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 14,
  },
  quickSub: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 11,
    marginTop: 2,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 2,
  },
  footerText: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
});
