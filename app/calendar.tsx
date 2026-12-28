import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppStore } from '../src/store/useAppStore';
import { useAppTheme } from '../src/theme/useAppTheme';
import { PrayerDayRecord } from '../src/types/models';
import {
  TURKISH_HIJRI_MONTHS_LIST,
  getRamadanStatus,
  getUpcomingReligiousDays,
  gregorianToHijri,
  hijriToGregorian,
} from '../src/utils/hijriCalendar';
import { applyMinuteOffset, computeOfflineDay, formatDateISO } from '../src/utils/prayerMath';

type CalendarTab = 'days' | 'ramadan' | 'converter';

export default function CalendarScreen() {
  const palette = useAppTheme();
  const activeLocation = useAppStore((s) => s.activeLocation);
  const todayTimes = useAppStore((s) => s.todayTimes);
  const tomorrowTimes = useAppStore((s) => s.tomorrowTimes);
  const minuteOffset = useAppStore((s) => s.settings.minute_offset);

  const [tab, setTab] = useState<CalendarTab>('days');
  const [now, setNow] = useState(() => new Date());

  // Converter state
  const [convDir, setConvDir] = useState<'g2h' | 'h2g'>('g2h');
  const [gDay, setGDay] = useState(String(now.getDate()));
  const [gMonth, setGMonth] = useState(String(now.getMonth() + 1));
  const [gYear, setGYear] = useState(String(now.getFullYear()));

  const initHijri = useMemo(
    () => gregorianToHijri(now.getFullYear(), now.getMonth() + 1, now.getDate()),
    []
  );
  const [hDay, setHDay] = useState(String(initHijri.day));
  const [hMonth, setHMonth] = useState(String(initHijri.month));
  const [hYear, setHYear] = useState(String(initHijri.year));

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const upcomingDays = useMemo(() => getUpcomingReligiousDays(now), [now.toDateString()]);
  const ramadanStatus = useMemo(
    () => getRamadanStatus(now, todayTimes, tomorrowTimes, minuteOffset),
    [now, todayTimes, tomorrowTimes, minuteOffset]
  );

  // Build 29-day Ramadan timetable offline for active location
  const ramadanSchedule = useMemo<PrayerDayRecord[]>(() => {
    const period = ramadanStatus.activePeriod ?? ramadanStatus.nextRamadan;
    if (!period || !activeLocation) return [];
    const [sy, sm, sd] = period.startIso.split('-').map(Number);
    const out: PrayerDayRecord[] = [];
    for (let i = 0; i < period.days; i++) {
      const dt = new Date(sy, (sm || 1) - 1, (sd || 1) + i, 12, 0, 0);
      out.push(
        computeOfflineDay(activeLocation.id, activeLocation.latitude, activeLocation.longitude, dt)
      );
    }
    return out;
  }, [ramadanStatus.activePeriod, ramadanStatus.nextRamadan, activeLocation]);

  const convertedResult = useMemo(() => {
    if (convDir === 'g2h') {
      const d = Math.max(1, Math.min(31, parseInt(gDay, 10) || 1));
      const m = Math.max(1, Math.min(12, parseInt(gMonth, 10) || 1));
      const y = Math.max(1900, Math.min(2200, parseInt(gYear, 10) || now.getFullYear()));
      const h = gregorianToHijri(y, m, d);
      return `${h.day} ${h.monthName} ${h.year}`;
    }
    const d = Math.max(1, Math.min(30, parseInt(hDay, 10) || 1));
    const m = Math.max(1, Math.min(12, parseInt(hMonth, 10) || 1));
    const y = Math.max(1300, Math.min(1600, parseInt(hYear, 10) || 1448));
    const g = hijriToGregorian(y, m, d);
    return `${String(g.day).padStart(2, '0')}.${String(g.month).padStart(2, '0')}.${g.year}`;
  }, [convDir, gDay, gMonth, gYear, hDay, hMonth, hYear, now]);

  const todayIso = formatDateISO(now);
  const nextEvent = upcomingDays[0] ?? null;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.background }]} edges={['bottom']}>
      {/* Top 3-tab Switch */}
      <View
        style={[
          styles.segmentWrap,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        {[
          { key: 'days' as const, label: 'Dini Günler' },
          { key: 'ramadan' as const, label: 'Ramazan' },
          { key: 'converter' as const, label: 'Hicri Çevirici' },
        ].map((item) => {
          const active = tab === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setTab(item.key)}
              style={[styles.segmentBtn, active ? { backgroundColor: palette.accent } : null]}
            >
              <Text
                style={[
                  styles.segmentText,
                  { color: active ? palette.accentText : palette.textSecondary },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {tab === 'days' ? (
        <ScrollView contentContainerStyle={styles.scroll}>
          {nextEvent ? (
            <View
              style={[
                styles.heroCard,
                { backgroundColor: palette.surface, borderColor: palette.accent },
              ]}
            >
              <Text style={[styles.heroBadge, { color: palette.accent }]}>
                EN YAKIN DİNİ GÜN
              </Text>
              <Text style={[styles.heroTitle, { color: palette.textPrimary }]}>
                {nextEvent.title}
              </Text>
              <Text style={[styles.heroSub, { color: palette.textSecondary }]}>
                {nextEvent.dateIso} • {nextEvent.hijriLabel}
              </Text>
              <View style={[styles.daysPill, { backgroundColor: palette.accentSoft }]}>
                <Text style={[styles.daysPillText, { color: palette.accent }]}>
                  {nextEvent.daysRemaining === 0
                    ? 'Bugün!'
                    : `${nextEvent.daysRemaining} gün kaldı`}
                </Text>
              </View>
            </View>
          ) : null}

          <View style={styles.list}>
            {upcomingDays.map((item) => (
              <View
                key={item.id}
                style={[
                  styles.dayRow,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <View
                  style={[
                    styles.catDot,
                    {
                      backgroundColor:
                        item.category === 'bayram'
                          ? palette.emerald
                          : item.category === 'ramazan'
                          ? palette.accent
                          : palette.surfaceElevated,
                    },
                  ]}
                >
                  <Ionicons
                    name={
                      item.category === 'bayram'
                        ? 'star'
                        : item.category === 'ramazan'
                        ? 'moon'
                        : 'sparkles-outline'
                    }
                    size={16}
                    color={
                      item.category === 'bayram' || item.category === 'ramazan'
                        ? '#FFFFFF'
                        : palette.accent
                    }
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                    {item.title}
                  </Text>
                  <Text style={[styles.rowSub, { color: palette.textMuted }]}>
                    {item.dateIso} • {item.hijriLabel}
                  </Text>
                </View>
                <Text style={[styles.rowDays, { color: palette.accent }]}>
                  {item.daysRemaining === 0 ? 'Bugün' : `${item.daysRemaining} g`}
                </Text>
              </View>
            ))}
          </View>
        </ScrollView>
      ) : null}

      {tab === 'ramadan' ? (
        <ScrollView contentContainerStyle={styles.scroll}>
          <View
            style={[
              styles.heroCard,
              {
                backgroundColor: palette.surface,
                borderColor: ramadanStatus.isRamadan ? palette.emerald : palette.accent,
              },
            ]}
          >
            {ramadanStatus.isRamadan ? (
              <>
                <Text style={[styles.heroBadge, { color: palette.emerald }]}>
                  RAMAZAN • {ramadanStatus.currentDayNumber}. GÜN
                </Text>
                <Text style={[styles.heroTitle, { color: palette.textPrimary }]}>
                  {ramadanStatus.targetEvent === 'iftar' ? 'İftara Kalan' : 'Sahura Kalan'}
                </Text>
                <Text style={[styles.ramadanCountdown, { color: palette.accent }]}>
                  {ramadanStatus.remainingFormatted ?? '--:--:--'}
                </Text>
                <Text style={[styles.heroSub, { color: palette.textSecondary }]}>
                  {ramadanStatus.targetEvent === 'iftar' ? 'İftar Saati' : 'İmsak Saati'}:{' '}
                  {ramadanStatus.targetTimeLabel}
                </Text>
              </>
            ) : (
              <>
                <Text style={[styles.heroBadge, { color: palette.accent }]}>
                  RAMAZAN GERİ SAYIM
                </Text>
                <Text style={[styles.heroTitle, { color: palette.textPrimary }]}>
                  {ramadanStatus.daysUntilNextRamadan !== null
                    ? `${ramadanStatus.daysUntilNextRamadan} Gün Kaldı`
                    : 'Yaklaşan Ramazan'}
                </Text>
                <Text style={[styles.heroSub, { color: palette.textSecondary }]}>
                  Başlangıç: {ramadanStatus.nextRamadan?.startIso ?? '-'}
                </Text>
              </>
            )}
          </View>

          <Text style={[styles.sectionLbl, { color: palette.textMuted }]}>
            RAMAZAN İMSAKİYESİ ({ramadanStatus.activePeriod?.year ?? ramadanStatus.nextRamadan?.year})
          </Text>
          <View style={[styles.tableCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <View style={[styles.tableRow, { backgroundColor: palette.surfaceElevated }]}>
              <Text style={[styles.tColDay, styles.tHead, { color: palette.textMuted }]}>GÜN</Text>
              <Text style={[styles.tColDate, styles.tHead, { color: palette.textMuted }]}>TARİH</Text>
              <Text style={[styles.tColTime, styles.tHead, { color: palette.textMuted }]}>SAHUR</Text>
              <Text style={[styles.tColTime, styles.tHead, { color: palette.textMuted }]}>İFTAR</Text>
            </View>
            {ramadanSchedule.map((day, idx) => {
              const isToday = day.date_iso === todayIso;
              return (
                <View
                  key={day.date_iso}
                  style={[
                    styles.tableRow,
                    {
                      backgroundColor: isToday ? palette.accentSoft : 'transparent',
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: palette.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.tColDay,
                      styles.tVal,
                      { color: isToday ? palette.accent : palette.textPrimary },
                    ]}
                  >
                    {idx + 1}
                  </Text>
                  <Text style={[styles.tColDate, styles.tVal, { color: palette.textSecondary }]}>
                    {day.date_iso}
                  </Text>
                  <Text style={[styles.tColTime, styles.tVal, { color: palette.textPrimary }]}>
                    {applyMinuteOffset(day.imsak, minuteOffset)}
                  </Text>
                  <Text style={[styles.tColTime, styles.tVal, { color: palette.accent }]}>
                    {applyMinuteOffset(day.aksam, minuteOffset)}
                  </Text>
                </View>
              );
            })}
          </View>
        </ScrollView>
      ) : null}

      {tab === 'converter' ? (
        <ScrollView contentContainerStyle={styles.scroll}>
          <View
            style={[
              styles.convCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View style={styles.convSwitch}>
              <Pressable
                onPress={() => setConvDir('g2h')}
                style={[
                  styles.convDirBtn,
                  {
                    backgroundColor: convDir === 'g2h' ? palette.emeraldSoft : palette.surfaceElevated,
                    borderColor: convDir === 'g2h' ? palette.emerald : palette.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.convDirText,
                    { color: convDir === 'g2h' ? palette.emerald : palette.textSecondary },
                  ]}
                >
                  Miladi → Hicri
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setConvDir('h2g')}
                style={[
                  styles.convDirBtn,
                  {
                    backgroundColor: convDir === 'h2g' ? palette.emeraldSoft : palette.surfaceElevated,
                    borderColor: convDir === 'h2g' ? palette.emerald : palette.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.convDirText,
                    { color: convDir === 'h2g' ? palette.emerald : palette.textSecondary },
                  ]}
                >
                  Hicri → Miladi
                </Text>
              </Pressable>
            </View>

            <View style={styles.inputRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.inputLbl, { color: palette.textMuted }]}>Gün</Text>
                <TextInput
                  value={convDir === 'g2h' ? gDay : hDay}
                  onChangeText={convDir === 'g2h' ? setGDay : setHDay}
                  keyboardType="number-pad"
                  style={[styles.input, { color: palette.textPrimary, borderColor: palette.border }]}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.inputLbl, { color: palette.textMuted }]}>Ay (1-12)</Text>
                <TextInput
                  value={convDir === 'g2h' ? gMonth : hMonth}
                  onChangeText={convDir === 'g2h' ? setGMonth : setHMonth}
                  keyboardType="number-pad"
                  style={[styles.input, { color: palette.textPrimary, borderColor: palette.border }]}
                />
              </View>
              <View style={{ flex: 1.3 }}>
                <Text style={[styles.inputLbl, { color: palette.textMuted }]}>Yıl</Text>
                <TextInput
                  value={convDir === 'g2h' ? gYear : hYear}
                  onChangeText={convDir === 'g2h' ? setGYear : setHYear}
                  keyboardType="number-pad"
                  style={[styles.input, { color: palette.textPrimary, borderColor: palette.border }]}
                />
              </View>
            </View>

            <View
              style={[
                styles.resultBox,
                { backgroundColor: palette.accentSoft, borderColor: palette.accent },
              ]}
            >
              <Text style={[styles.resultLbl, { color: palette.textMuted }]}>SONUÇ</Text>
              <Text style={[styles.resultVal, { color: palette.accent }]}>{convertedResult}</Text>
            </View>

            <Text style={[styles.monthsHelp, { color: palette.textMuted }]}>
              Hicri Aylar: {TURKISH_HIJRI_MONTHS_LIST.map((m, i) => `${i + 1} ${m}`).join(' • ')}
            </Text>
          </View>
        </ScrollView>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  segmentWrap: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 12,
    padding: 4,
    borderRadius: 14,
    borderWidth: 1,
  },
  segmentBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 10,
  },
  segmentText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
  },
  scroll: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  heroCard: {
    borderRadius: 18,
    borderWidth: 1.5,
    padding: 18,
    alignItems: 'center',
    marginBottom: 14,
  },
  heroBadge: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
    letterSpacing: 0.9,
    marginBottom: 6,
  },
  heroTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 22,
    textAlign: 'center',
  },
  heroSub: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 13,
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  daysPill: {
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  daysPillText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  ramadanCountdown: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 36,
    marginVertical: 4,
    fontVariant: ['tabular-nums'],
  },
  list: { gap: 8 },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  catDot: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 14,
  },
  rowSub: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 11,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  rowDays: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  sectionLbl: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  tableCard: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: 10,
  },
  tColDay: { width: 38, textAlign: 'center' },
  tColDate: { flex: 1.3, textAlign: 'center' },
  tColTime: { flex: 1, textAlign: 'center' },
  tHead: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
  },
  tVal: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  convCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
  },
  convSwitch: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  convDirBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  convDirText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  inputLbl: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 15,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  resultBox: {
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  resultLbl: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1,
    marginBottom: 4,
  },
  resultVal: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 22,
    fontVariant: ['tabular-nums'],
  },
  monthsHelp: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 11,
    lineHeight: 17,
  },
});
