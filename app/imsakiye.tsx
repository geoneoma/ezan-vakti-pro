import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppStore } from '../src/store/useAppStore';
import { useAppTheme } from '../src/theme/useAppTheme';
import { PrayerDayRecord } from '../src/types/models';
import {
  applyMinuteOffset,
  formatDateISO,
  formatMonthYearTR,
  formatShortDayTR,
} from '../src/utils/prayerMath';

export default function ImsakiyeScreen() {
  const palette = useAppTheme();
  const activeLocation = useAppStore((s) => s.activeLocation);
  const minuteOffset = useAppStore((s) => s.settings.minute_offset);
  const loadMonthTimes = useAppStore((s) => s.loadMonthTimes);

  const now = new Date();
  const todayIso = formatDateISO(now);

  const [cursor, setCursor] = useState({ year: now.getFullYear(), month: now.getMonth() + 1 });
  const [days, setDays] = useState<PrayerDayRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const listRef = useRef<FlatList<PrayerDayRecord>>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    loadMonthTimes(cursor.year, cursor.month)
      .then((res) => {
        if (!active) return;
        setDays(res);
        setLoading(false);
        const todayIdx = res.findIndex((d) => d.date_iso === todayIso);
        if (todayIdx > 3) {
          setTimeout(() => {
            listRef.current?.scrollToIndex({
              index: todayIdx,
              viewPosition: 0.25,
              animated: true,
            });
          }, 200);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [cursor.year, cursor.month, activeLocation?.id, loadMonthTimes, todayIso]);

  const shiftMonth = (delta: number) => {
    const dt = new Date(cursor.year, cursor.month - 1 + delta, 1);
    setCursor({ year: dt.getFullYear(), month: dt.getMonth() + 1 });
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.background }]} edges={['bottom']}>
      {/* Month Switcher */}
      <View
        style={[
          styles.monthBar,
          { backgroundColor: palette.surface, borderBottomColor: palette.border },
        ]}
      >
        <Pressable
          onPress={() => shiftMonth(-1)}
          style={[styles.navBtn, { backgroundColor: palette.surfaceElevated }]}
          hitSlop={8}
        >
          <Ionicons name="chevron-back" size={18} color={palette.textPrimary} />
        </Pressable>
        <View style={styles.monthTitleCol}>
          <Text style={[styles.monthTitle, { color: palette.textPrimary }]}>
            {formatMonthYearTR(cursor.year, cursor.month)}
          </Text>
          {activeLocation ? (
            <Text style={[styles.monthSub, { color: palette.textMuted }]}>
              {activeLocation.name}
              {activeLocation.district ? ` / ${activeLocation.district}` : ''}
            </Text>
          ) : null}
        </View>
        <Pressable
          onPress={() => shiftMonth(1)}
          style={[styles.navBtn, { backgroundColor: palette.surfaceElevated }]}
          hitSlop={8}
        >
          <Ionicons name="chevron-forward" size={18} color={palette.textPrimary} />
        </Pressable>
      </View>

      {/* Column Headers */}
      <View
        style={[
          styles.tableHeader,
          { backgroundColor: palette.surfaceElevated, borderBottomColor: palette.border },
        ]}
      >
        <Text style={[styles.colDay, styles.headerText, { color: palette.textMuted }]}>GÜN</Text>
        <Text style={[styles.colTime, styles.headerText, { color: palette.textMuted }]}>İMS</Text>
        <Text style={[styles.colTime, styles.headerText, { color: palette.textMuted }]}>GÜN</Text>
        <Text style={[styles.colTime, styles.headerText, { color: palette.textMuted }]}>ÖĞL</Text>
        <Text style={[styles.colTime, styles.headerText, { color: palette.textMuted }]}>İKN</Text>
        <Text style={[styles.colTime, styles.headerText, { color: palette.textMuted }]}>AKŞ</Text>
        <Text style={[styles.colTime, styles.headerText, { color: palette.textMuted }]}>YAT</Text>
      </View>

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={palette.accent} />
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={days}
          keyExtractor={(item) => item.date_iso}
          onScrollToIndexFailed={() => {}}
          contentContainerStyle={styles.listContent}
          renderItem={({ item, index }) => {
            const isToday = item.date_iso === todayIso;
            const { day, weekday, isFriday } = formatShortDayTR(item.date_iso);
            const rowBg = isToday
              ? palette.accentSoft
              : index % 2 === 0
              ? palette.background
              : palette.surface;

            return (
              <View
                style={[
                  styles.row,
                  {
                    backgroundColor: rowBg,
                    borderBottomColor: palette.border,
                    borderLeftColor: isToday ? palette.accent : 'transparent',
                    borderLeftWidth: isToday ? 3 : 0,
                  },
                ]}
              >
                <View style={styles.colDay}>
                  <Text
                    style={[
                      styles.dayNum,
                      { color: isToday ? palette.accent : palette.textPrimary },
                    ]}
                  >
                    {day}
                  </Text>
                  <Text
                    style={[
                      styles.dayWeek,
                      {
                        color: isFriday
                          ? palette.emerald
                          : isToday
                          ? palette.accent
                          : palette.textMuted,
                      },
                    ]}
                  >
                    {weekday}
                  </Text>
                </View>
                <Text style={[styles.colTime, styles.timeText, { color: palette.textPrimary }]}>
                  {applyMinuteOffset(item.imsak, minuteOffset)}
                </Text>
                <Text style={[styles.colTime, styles.timeText, { color: palette.textSecondary }]}>
                  {applyMinuteOffset(item.gunes, minuteOffset)}
                </Text>
                <Text style={[styles.colTime, styles.timeText, { color: palette.textPrimary }]}>
                  {applyMinuteOffset(item.ogle, minuteOffset)}
                </Text>
                <Text style={[styles.colTime, styles.timeText, { color: palette.textPrimary }]}>
                  {applyMinuteOffset(item.ikindi, minuteOffset)}
                </Text>
                <Text
                  style={[
                    styles.colTime,
                    styles.timeText,
                    { color: isToday ? palette.accent : palette.textPrimary },
                  ]}
                >
                  {applyMinuteOffset(item.aksam, minuteOffset)}
                </Text>
                <Text style={[styles.colTime, styles.timeText, { color: palette.textPrimary }]}>
                  {applyMinuteOffset(item.yatsi, minuteOffset)}
                </Text>
              </View>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  navBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitleCol: {
    alignItems: 'center',
  },
  monthTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 16,
  },
  monthSub: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 12,
    marginTop: 1,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  headerText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 0.6,
    textAlign: 'center',
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingBottom: 24,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  colDay: {
    width: 44,
    alignItems: 'center',
  },
  colTime: {
    flex: 1,
    textAlign: 'center',
  },
  dayNum: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  dayWeek: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 10,
  },
  timeText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
});
