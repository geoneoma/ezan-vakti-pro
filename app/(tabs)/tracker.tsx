import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  AppState,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  addKazaDaysToAll,
  adjustKazaCounter,
  createDhikr,
  decrementDhikr,
  deleteDhikr,
  getAllDhikrs,
  getDailyLog,
  getDailyLogsRange,
  getKazaCounters,
  incrementDhikr,
  resetDhikr,
  setKazaRemaining,
  toggleDailyPrayer,
} from '../../src/db/trackerRepository';
import { useAppTheme } from '../../src/theme/useAppTheme';
import {
  DAILY_ORDER,
  DailyPrayerKey,
  DailyPrayerLog,
  DhikrItem,
  KAZA_LABELS,
  KAZA_ORDER,
  KazaCounter,
  KazaPrayerKey,
} from '../../src/types/models';
import { formatDateISO } from '../../src/utils/prayerMath';

type TrackerTab = 'dhikr' | 'kaza' | 'daily';

export default function TrackerScreen() {
  const palette = useAppTheme();
  const [tab, setTab] = useState<TrackerTab>('dhikr');

  // Dhikr state
  const [dhikrs, setDhikrs] = useState<DhikrItem[]>([]);
  const [selectedDhikrId, setSelectedDhikrId] = useState<number | null>(null);
  const [focusMode, setFocusMode] = useState(false);
  const [newDhikrModal, setNewDhikrModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newArabic, setNewArabic] = useState('');
  const [newTarget, setNewTarget] = useState('33');

  // Kaza state
  const [kazaMap, setKazaMap] = useState<Record<KazaPrayerKey, KazaCounter> | null>(null);
  const [calcModal, setCalcModal] = useState(false);
  const [calcYears, setCalcYears] = useState('0');
  const [calcMonths, setCalcMonths] = useState('0');
  const [calcDays, setCalcDays] = useState('30');
  const [editKazaKey, setEditKazaKey] = useState<KazaPrayerKey | null>(null);
  const [editKazaVal, setEditKazaVal] = useState('');

  // Daily log state
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [dailyLog, setDailyLog] = useState<DailyPrayerLog | null>(null);
  const [weekLogs, setWeekLogs] = useState<DailyPrayerLog[]>([]);

  const selectedDateIso = useMemo(() => formatDateISO(selectedDate), [selectedDate]);
  const todayIso = formatDateISO(new Date());

  const loadDhikrs = useCallback(async () => {
    const items = await getAllDhikrs();
    setDhikrs(items);
    setSelectedDhikrId((prev) =>
      prev && items.some((i) => i.id === prev) ? prev : items[0]?.id ?? null
    );
  }, []);

  const loadKaza = useCallback(async () => {
    const map = await getKazaCounters();
    setKazaMap(map);
  }, []);

  const loadDaily = useCallback(async () => {
    const log = await getDailyLog(selectedDateIso);
    setDailyLog(log);

    const end = new Date();
    const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 6);
    const range = await getDailyLogsRange(formatDateISO(start), formatDateISO(end));
    setWeekLogs(range);
  }, [selectedDateIso]);

  useEffect(() => {
    loadDhikrs();
    loadKaza();
  }, [loadDhikrs, loadKaza]);

  useEffect(() => {
    loadDaily();
  }, [loadDaily]);

  useFocusEffect(
    useCallback(() => {
      loadDaily();
      loadKaza();
      loadDhikrs();
    }, [loadDaily, loadKaza, loadDhikrs])
  );

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        loadDaily();
      }
    });
    return () => sub.remove();
  }, [loadDaily]);

  const activeDhikr = useMemo(
    () => dhikrs.find((d) => d.id === selectedDhikrId) ?? dhikrs[0] ?? null,
    [dhikrs, selectedDhikrId]
  );

  const handleTapDhikr = async () => {
    if (!activeDhikr) return;
    const updated = await incrementDhikr(activeDhikr.id);
    if (!updated) return;

    setDhikrs((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
    if (updated.current_count > 0 && updated.current_count % updated.target_count === 0) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const handleUndoDhikr = async () => {
    if (!activeDhikr || activeDhikr.current_count <= 0) return;
    const updated = await decrementDhikr(activeDhikr.id);
    if (updated) {
      Haptics.selectionAsync().catch(() => {});
      setDhikrs((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
    }
  };

  const handleResetDhikr = () => {
    if (!activeDhikr) return;
    Alert.alert('Zikri Sıfırla', `"${activeDhikr.title}" mevcut sayacı sıfırlansın mı?`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sıfırla',
        style: 'destructive',
        onPress: async () => {
          const updated = await resetDhikr(activeDhikr.id);
          if (updated) {
            setDhikrs((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
          }
        },
      },
    ]);
  };

  const handleCreateDhikr = async () => {
    if (!newTitle.trim()) return;
    const targetNum = Math.max(1, parseInt(newTarget, 10) || 33);
    const created = await createDhikr({
      title: newTitle,
      arabic_text: newArabic || null,
      target_count: targetNum,
    });
    setNewTitle('');
    setNewArabic('');
    setNewTarget('33');
    setNewDhikrModal(false);
    await loadDhikrs();
    setSelectedDhikrId(created.id);
  };

  const handleDeleteDhikr = (item: DhikrItem) => {
    if (dhikrs.length <= 1) return;
    Alert.alert('Zikri Sil', `"${item.title}" listeden kaldırılsın mı?`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          await deleteDhikr(item.id);
          await loadDhikrs();
        },
      },
    ]);
  };

  const handleAdjustKaza = async (key: KazaPrayerKey, delta: number) => {
    Haptics.selectionAsync().catch(() => {});
    const updated = await adjustKazaCounter(key, delta);
    setKazaMap((prev) => (prev ? { ...prev, [key]: updated } : prev));
  };

  const handleSaveManualKaza = async () => {
    if (!editKazaKey) return;
    const parsed = Math.max(0, parseInt(editKazaVal, 10) || 0);
    const updated = await setKazaRemaining(editKazaKey, parsed);
    setKazaMap((prev) => (prev ? { ...prev, [editKazaKey]: updated } : prev));
    setEditKazaKey(null);
  };

  const handleApplyKazaCalc = async () => {
    const y = Math.max(0, parseInt(calcYears, 10) || 0);
    const m = Math.max(0, parseInt(calcMonths, 10) || 0);
    const d = Math.max(0, parseInt(calcDays, 10) || 0);
    const totalDays = y * 365 + m * 30 + d;
    if (totalDays > 0) {
      await addKazaDaysToAll(totalDays);
      await loadKaza();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
    setCalcModal(false);
  };

  const handleToggleDaily = async (prayer: DailyPrayerKey) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const updated = await toggleDailyPrayer(selectedDateIso, prayer);
    setDailyLog(updated);
    const end = new Date();
    const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 6);
    setWeekLogs(await getDailyLogsRange(formatDateISO(start), formatDateISO(end)));
  };

  const shiftDate = (delta: number) => {
    setSelectedDate((prev) => new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + delta));
  };

  const totalKazaRemaining = kazaMap
    ? KAZA_ORDER.reduce((sum, k) => sum + (kazaMap[k]?.remaining_count ?? 0), 0)
    : 0;
  const totalKazaCompleted = kazaMap
    ? KAZA_ORDER.reduce((sum, k) => sum + (kazaMap[k]?.completed_count ?? 0), 0)
    : 0;

  const weekDays = useMemo(() => {
    const out: { iso: string; label: string; count: number }[] = [];
    const labels = ['Pz', 'Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct'];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const iso = formatDateISO(dt);
      const log = weekLogs.find((l) => l.date_iso === iso);
      const count = log
        ? log.sabah + log.ogle + log.ikindi + log.aksam + log.yatsi
        : 0;
      out.push({ iso, label: labels[dt.getDay()], count });
    }
    return out;
  }, [weekLogs]);

  const weeklyPct = Math.round(
    (weekDays.reduce((s, d) => s + d.count, 0) / 35) * 100
  );

  const dhikrPct = activeDhikr
    ? Math.min(
        100,
        Math.round(((activeDhikr.current_count % activeDhikr.target_count) / activeDhikr.target_count) * 100)
      )
    : 0;
  const completedRounds = activeDhikr
    ? Math.floor(activeDhikr.current_count / activeDhikr.target_count)
    : 0;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.background }]} edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: palette.textPrimary }]}>Zikir & Takip</Text>
      </View>

      {/* Top 3-tab Switch */}
      <View style={[styles.segmentWrap, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        {[
          { key: 'dhikr' as const, label: 'Zikirmatik' },
          { key: 'kaza' as const, label: 'Kaza' },
          { key: 'daily' as const, label: 'Günlük' },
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

      {tab === 'dhikr' ? (
        <ScrollView contentContainerStyle={styles.scroll}>
          {/* Horizontal Dhikr Selector */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipScroll}
          >
            {dhikrs.map((item) => {
              const selected = activeDhikr?.id === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setSelectedDhikrId(item.id)}
                  onLongPress={() => handleDeleteDhikr(item)}
                  style={[
                    styles.dhikrChip,
                    {
                      backgroundColor: selected ? palette.accentSoft : palette.surface,
                      borderColor: selected ? palette.accent : palette.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.dhikrChipText,
                      { color: selected ? palette.accent : palette.textPrimary },
                    ]}
                  >
                    {item.title}
                  </Text>
                  <Text style={[styles.dhikrChipSub, { color: palette.textMuted }]}>
                    {item.current_count}/{item.target_count}
                  </Text>
                </Pressable>
              );
            })}
            <Pressable
              onPress={() => setNewDhikrModal(true)}
              style={[
                styles.dhikrAddChip,
                { backgroundColor: palette.emeraldSoft, borderColor: palette.emerald },
              ]}
            >
              <Ionicons name="add" size={20} color={palette.emerald} />
              <Text style={[styles.dhikrChipText, { color: palette.emerald }]}>Ekle</Text>
            </Pressable>
          </ScrollView>

          {activeDhikr ? (
            <View style={styles.dhikrCenter}>
              {activeDhikr.arabic_text ? (
                <Text style={[styles.arabicText, { color: palette.accent }]}>
                  {activeDhikr.arabic_text}
                </Text>
              ) : null}
              <Text style={[styles.dhikrTitle, { color: palette.textPrimary }]}>
                {activeDhikr.title}
              </Text>
              <Text style={[styles.dhikrMeta, { color: palette.textMuted }]}>
                Hedef: {activeDhikr.target_count} • Tur: {completedRounds} • Toplam:{' '}
                {activeDhikr.total_completed}
              </Text>

              {/* Big Circular Tap Target */}
              <Pressable
                onPress={handleTapDhikr}
                style={({ pressed }) => [
                  styles.counterCircle,
                  {
                    backgroundColor: palette.surface,
                    borderColor:
                      dhikrPct === 0 && activeDhikr.current_count > 0
                        ? palette.emerald
                        : palette.accent,
                    transform: [{ scale: pressed ? 0.96 : 1 }],
                  },
                ]}
              >
                <Text style={[styles.counterNumber, { color: palette.textPrimary }]}>
                  {activeDhikr.current_count}
                </Text>
                <Text style={[styles.counterHint, { color: palette.textMuted }]}>
                  Saymak için dokunun
                </Text>
              </Pressable>

              {/* Target Progress Bar */}
              <View style={styles.progressWrap}>
                <View style={[styles.progressTrack, { backgroundColor: palette.surfaceElevated }]}>
                  <View
                    style={[
                      styles.progressFill,
                      { backgroundColor: palette.emerald, width: `${dhikrPct}%` },
                    ]}
                  />
                </View>
                <Text style={[styles.progressLabel, { color: palette.textMuted }]}>
                  Tur ilerlemesi: %{dhikrPct}
                </Text>
              </View>

              {/* Control Buttons */}
              <View style={styles.ctrlRow}>
                <Pressable
                  onPress={handleUndoDhikr}
                  style={[
                    styles.ctrlBtn,
                    { backgroundColor: palette.surface, borderColor: palette.border },
                  ]}
                >
                  <Ionicons name="arrow-undo-outline" size={18} color={palette.textPrimary} />
                  <Text style={[styles.ctrlBtnText, { color: palette.textPrimary }]}>Geri Al</Text>
                </Pressable>
                <Pressable
                  onPress={handleResetDhikr}
                  style={[
                    styles.ctrlBtn,
                    { backgroundColor: palette.surface, borderColor: palette.border },
                  ]}
                >
                  <Ionicons name="refresh-outline" size={18} color={palette.danger} />
                  <Text style={[styles.ctrlBtnText, { color: palette.danger }]}>Sıfırla</Text>
                </Pressable>
                <Pressable
                  onPress={() => setFocusMode(true)}
                  style={[
                    styles.ctrlBtn,
                    { backgroundColor: palette.accentSoft, borderColor: palette.accent },
                  ]}
                >
                  <Ionicons name="expand-outline" size={18} color={palette.accent} />
                  <Text style={[styles.ctrlBtnText, { color: palette.accent }]}>Odak</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </ScrollView>
      ) : null}

      {tab === 'kaza' ? (
        <ScrollView contentContainerStyle={styles.scroll}>
          <View
            style={[
              styles.summaryCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View style={styles.summaryCol}>
              <Text style={[styles.summaryLabel, { color: palette.textMuted }]}>KALAN KAZA</Text>
              <Text style={[styles.summaryVal, { color: palette.accent }]}>
                {totalKazaRemaining}
              </Text>
            </View>
            <View style={[styles.summaryDivider, { backgroundColor: palette.border }]} />
            <View style={styles.summaryCol}>
              <Text style={[styles.summaryLabel, { color: palette.textMuted }]}>KILINAN</Text>
              <Text style={[styles.summaryVal, { color: palette.emerald }]}>
                {totalKazaCompleted}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => setCalcModal(true)}
            style={[
              styles.calcBtn,
              { backgroundColor: palette.accentSoft, borderColor: palette.accent },
            ]}
          >
            <Ionicons name="calculator-outline" size={18} color={palette.accent} />
            <Text style={[styles.calcBtnText, { color: palette.accent }]}>
              Tarih Aralığından Kaza Hesapla / Ekle
            </Text>
          </Pressable>

          <View style={styles.kazaList}>
            {KAZA_ORDER.map((key) => {
              const row = kazaMap?.[key];
              const remaining = row?.remaining_count ?? 0;
              return (
                <View
                  key={key}
                  style={[
                    styles.kazaRow,
                    { backgroundColor: palette.surface, borderColor: palette.border },
                  ]}
                >
                  <Pressable
                    onPress={() => {
                      setEditKazaKey(key);
                      setEditKazaVal(String(remaining));
                    }}
                    style={{ flex: 1 }}
                  >
                    <Text style={[styles.kazaName, { color: palette.textPrimary }]}>
                      {KAZA_LABELS[key]}
                    </Text>
                    <Text style={[styles.kazaDone, { color: palette.textMuted }]}>
                      Kılınan: {row?.completed_count ?? 0}
                    </Text>
                  </Pressable>

                  <View style={styles.kazaControls}>
                    <Pressable
                      onPress={() => handleAdjustKaza(key, -1)}
                      style={[styles.kazaActionBtn, { backgroundColor: palette.emeraldSoft }]}
                    >
                      <Text style={[styles.kazaActionText, { color: palette.emerald }]}>-1</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        setEditKazaKey(key);
                        setEditKazaVal(String(remaining));
                      }}
                    >
                      <Text style={[styles.kazaCount, { color: palette.textPrimary }]}>
                        {remaining}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => handleAdjustKaza(key, 1)}
                      style={[styles.kazaActionBtn, { backgroundColor: palette.surfaceElevated }]}
                    >
                      <Text style={[styles.kazaActionText, { color: palette.textPrimary }]}>+1</Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        </ScrollView>
      ) : null}

      {tab === 'daily' ? (
        <ScrollView contentContainerStyle={styles.scroll}>
          {/* Weekly Streak */}
          <View
            style={[
              styles.weekCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View style={styles.weekHeader}>
              <Text style={[styles.weekTitle, { color: palette.textPrimary }]}>Son 7 Gün Özeti</Text>
              <Text style={[styles.weekPct, { color: palette.emerald }]}>%{weeklyPct}</Text>
            </View>
            <View style={styles.weekRow}>
              {weekDays.map((d) => {
                const full = d.count === 5;
                const partial = d.count > 0 && d.count < 5;
                return (
                  <View key={d.iso} style={styles.weekCol}>
                    <View
                      style={[
                        styles.weekDot,
                        {
                          backgroundColor: full
                            ? palette.emerald
                            : partial
                            ? palette.accentSoft
                            : palette.surfaceElevated,
                          borderColor: full
                            ? palette.emerald
                            : partial
                            ? palette.accent
                            : palette.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.weekDotText,
                          {
                            color: full
                              ? '#FFFFFF'
                              : partial
                              ? palette.accent
                              : palette.textMuted,
                          },
                        ]}
                      >
                        {d.count}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.weekDayLbl,
                        { color: d.iso === todayIso ? palette.accent : palette.textMuted },
                      ]}
                    >
                      {d.label}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Date Selector */}
          <View
            style={[
              styles.dateNav,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Pressable onPress={() => shiftDate(-1)} hitSlop={8}>
              <Ionicons name="chevron-back" size={20} color={palette.textPrimary} />
            </Pressable>
            <Text style={[styles.dateNavText, { color: palette.textPrimary }]}>
              {selectedDateIso === todayIso ? 'Bugün' : selectedDateIso}
            </Text>
            <Pressable
              onPress={() => shiftDate(1)}
              disabled={selectedDateIso >= todayIso}
              hitSlop={8}
            >
              <Ionicons
                name="chevron-forward"
                size={20}
                color={selectedDateIso >= todayIso ? palette.textMuted : palette.textPrimary}
              />
            </Pressable>
          </View>

          {/* 5 Prayers Checklist */}
          <View style={styles.kazaList}>
            {DAILY_ORDER.map((prayer) => {
              const checked = dailyLog?.[prayer] === 1;
              return (
                <Pressable
                  key={prayer}
                  onPress={() => handleToggleDaily(prayer)}
                  style={[
                    styles.checkRow,
                    {
                      backgroundColor: checked ? palette.emeraldSoft : palette.surface,
                      borderColor: checked ? palette.emerald : palette.border,
                    },
                  ]}
                >
                  <Ionicons
                    name={checked ? 'checkmark-circle' : 'ellipse-outline'}
                    size={24}
                    color={checked ? palette.emerald : palette.textMuted}
                  />
                  <Text style={[styles.checkLabel, { color: palette.textPrimary }]}>
                    {KAZA_LABELS[prayer]} Namazı
                  </Text>
                  <Text
                    style={[
                      styles.checkState,
                      { color: checked ? palette.emerald : palette.textMuted },
                    ]}
                  >
                    {checked ? 'Kılındı' : 'İşaretle'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      ) : null}

      {/* Focus Mode Modal */}
      <Modal visible={focusMode} animationType="fade" onRequestClose={() => setFocusMode(false)}>
        <Pressable
          onPress={handleTapDhikr}
          style={[styles.focusOverlay, { backgroundColor: palette.background }]}
        >
          <SafeAreaView style={styles.focusSafe}>
            <Pressable
              onPress={() => setFocusMode(false)}
              style={[styles.focusClose, { backgroundColor: palette.surface }]}
            >
              <Ionicons name="close" size={22} color={palette.textPrimary} />
            </Pressable>
            <View style={styles.focusBody}>
              {activeDhikr?.arabic_text ? (
                <Text style={[styles.focusArabic, { color: palette.accent }]}>
                  {activeDhikr.arabic_text}
                </Text>
              ) : null}
              <Text style={[styles.focusTitle, { color: palette.textSecondary }]}>
                {activeDhikr?.title}
              </Text>
              <Text style={[styles.focusCount, { color: palette.textPrimary }]}>
                {activeDhikr?.current_count ?? 0}
              </Text>
              <Text style={[styles.focusHint, { color: palette.textMuted }]}>
                Ekrana herhangi bir yere dokunarak sayın
              </Text>
            </View>
          </SafeAreaView>
        </Pressable>
      </Modal>

      {/* New Dhikr Modal */}
      <Modal
        visible={newDhikrModal}
        transparent
        animationType="slide"
        onRequestClose={() => setNewDhikrModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: palette.textPrimary }]}>Yeni Zikir Ekle</Text>
            <TextInput
              value={newTitle}
              onChangeText={setNewTitle}
              placeholder="Zikir adı (örn. Hasbünallah)"
              placeholderTextColor={palette.textMuted}
              style={[styles.input, { color: palette.textPrimary, borderColor: palette.border }]}
            />
            <TextInput
              value={newArabic}
              onChangeText={setNewArabic}
              placeholder="Arapça metin (isteğe bağlı)"
              placeholderTextColor={palette.textMuted}
              style={[styles.input, { color: palette.textPrimary, borderColor: palette.border }]}
            />
            <TextInput
              value={newTarget}
              onChangeText={setNewTarget}
              placeholder="Hedef sayı (örn. 33 veya 100)"
              placeholderTextColor={palette.textMuted}
              keyboardType="number-pad"
              style={[styles.input, { color: palette.textPrimary, borderColor: palette.border }]}
            />
            <View style={styles.modalBtns}>
              <Pressable
                onPress={() => setNewDhikrModal(false)}
                style={[styles.modalCancel, { backgroundColor: palette.surfaceElevated }]}
              >
                <Text style={[styles.ctrlBtnText, { color: palette.textPrimary }]}>İptal</Text>
              </Pressable>
              <Pressable
                onPress={handleCreateDhikr}
                style={[styles.modalSave, { backgroundColor: palette.accent }]}
              >
                <Text style={[styles.ctrlBtnText, { color: palette.accentText }]}>Kaydet</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Kaza Calculator Modal */}
      <Modal
        visible={calcModal}
        transparent
        animationType="slide"
        onRequestClose={() => setCalcModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: palette.textPrimary }]}>
              Kaza Hesaplayıcı
            </Text>
            <Text style={[styles.modalSub, { color: palette.textSecondary }]}>
              Girilen süre kadar gün sayısı tüm 6 vakit sayacına eklenir.
            </Text>
            <View style={styles.calcRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.inputLbl, { color: palette.textMuted }]}>Yıl</Text>
                <TextInput
                  value={calcYears}
                  onChangeText={setCalcYears}
                  keyboardType="number-pad"
                  style={[styles.input, { color: palette.textPrimary, borderColor: palette.border }]}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.inputLbl, { color: palette.textMuted }]}>Ay</Text>
                <TextInput
                  value={calcMonths}
                  onChangeText={setCalcMonths}
                  keyboardType="number-pad"
                  style={[styles.input, { color: palette.textPrimary, borderColor: palette.border }]}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.inputLbl, { color: palette.textMuted }]}>Gün</Text>
                <TextInput
                  value={calcDays}
                  onChangeText={setCalcDays}
                  keyboardType="number-pad"
                  style={[styles.input, { color: palette.textPrimary, borderColor: palette.border }]}
                />
              </View>
            </View>
            <View style={styles.modalBtns}>
              <Pressable
                onPress={() => setCalcModal(false)}
                style={[styles.modalCancel, { backgroundColor: palette.surfaceElevated }]}
              >
                <Text style={[styles.ctrlBtnText, { color: palette.textPrimary }]}>İptal</Text>
              </Pressable>
              <Pressable
                onPress={handleApplyKazaCalc}
                style={[styles.modalSave, { backgroundColor: palette.emerald }]}
              >
                <Text style={[styles.ctrlBtnText, { color: '#FFFFFF' }]}>Ekle</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Manual Kaza Edit Modal */}
      <Modal
        visible={editKazaKey !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setEditKazaKey(null)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: palette.textPrimary }]}>
              {editKazaKey ? `${KAZA_LABELS[editKazaKey]} Kazasını Düzenle` : ''}
            </Text>
            <TextInput
              value={editKazaVal}
              onChangeText={setEditKazaVal}
              keyboardType="number-pad"
              style={[styles.input, { color: palette.textPrimary, borderColor: palette.border }]}
            />
            <View style={styles.modalBtns}>
              <Pressable
                onPress={() => setEditKazaKey(null)}
                style={[styles.modalCancel, { backgroundColor: palette.surfaceElevated }]}
              >
                <Text style={[styles.ctrlBtnText, { color: palette.textPrimary }]}>İptal</Text>
              </Pressable>
              <Pressable
                onPress={handleSaveManualKaza}
                style={[styles.modalSave, { backgroundColor: palette.accent }]}
              >
                <Text style={[styles.ctrlBtnText, { color: palette.accentText }]}>Güncelle</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
  },
  title: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 24,
  },
  segmentWrap: {
    flexDirection: 'row',
    marginHorizontal: 16,
    padding: 4,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 12,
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
    fontSize: 13,
  },
  scroll: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  chipScroll: {
    gap: 8,
    paddingVertical: 4,
    marginBottom: 16,
  },
  dhikrChip: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  dhikrAddChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  dhikrChipText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
  },
  dhikrChipSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 10,
    marginTop: 1,
    fontVariant: ['tabular-nums'],
  },
  dhikrCenter: {
    alignItems: 'center',
    paddingTop: 6,
  },
  arabicText: {
    fontSize: 28,
    marginBottom: 6,
    textAlign: 'center',
  },
  dhikrTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 20,
  },
  dhikrMeta: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    marginTop: 4,
    marginBottom: 22,
    fontVariant: ['tabular-nums'],
  },
  counterCircle: {
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },
  counterNumber: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 64,
    fontVariant: ['tabular-nums'],
  },
  counterHint: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    marginTop: 4,
  },
  progressWrap: {
    width: '100%',
    gap: 6,
    marginBottom: 20,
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
  progressLabel: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  ctrlRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 8,
  },
  ctrlBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  ctrlBtnText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 16,
    marginBottom: 12,
  },
  summaryCol: {
    flex: 1,
    alignItems: 'center',
  },
  summaryDivider: {
    width: 1,
    height: 36,
  },
  summaryLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 0.8,
  },
  summaryVal: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 28,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  calcBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 12,
  },
  calcBtnText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
  },
  kazaList: {
    gap: 8,
  },
  kazaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  kazaName: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 15,
  },
  kazaDone: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 11,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  kazaControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  kazaActionBtn: {
    width: 40,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kazaActionText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
  },
  kazaCount: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 18,
    minWidth: 46,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  weekCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 15,
    marginBottom: 12,
  },
  weekHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  weekTitle: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 14,
  },
  weekPct: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  weekCol: {
    alignItems: 'center',
    gap: 6,
  },
  weekDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekDotText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  weekDayLbl: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
  },
  dateNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 12,
  },
  dateNavText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 15,
    paddingVertical: 15,
    borderRadius: 14,
    borderWidth: 1,
  },
  checkLabel: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 15,
  },
  checkState: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
  },
  focusOverlay: { flex: 1 },
  focusSafe: { flex: 1, paddingHorizontal: 20 },
  focusClose: {
    alignSelf: 'flex-end',
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  focusBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  focusArabic: { fontSize: 34, marginBottom: 10, textAlign: 'center' },
  focusTitle: { fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 18, marginBottom: 18 },
  focusCount: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 96, fontVariant: ['tabular-nums'] },
  focusHint: { fontFamily: 'PlusJakartaSans_400Regular', fontSize: 13, marginTop: 22 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
  },
  modalTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 17,
    marginBottom: 8,
  },
  modalSub: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 12,
    marginBottom: 12,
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
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 14,
    marginBottom: 10,
  },
  calcRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modalBtns: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  modalCancel: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 11,
    borderRadius: 12,
  },
  modalSave: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 11,
    borderRadius: 12,
  },
});
