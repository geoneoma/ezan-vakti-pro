import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CityPickerModal } from '../../src/components/CityPickerModal';
import { exportBackupJson, importBackupJson } from '../../src/services/backupService';
import {
  NOTIFICATION_CHANNELS,
  openBatteryOptimizationSettings,
  openChannelSoundSettings,
  openDndPolicySettings,
  openExactAlarmSettings,
  sendTestNotification,
} from '../../src/services/notificationEngine';
import { pickCustomAudio, previewSound, stopPreview } from '../../src/services/soundService';
import { useAppStore } from '../../src/store/useAppStore';
import { useAppTheme } from '../../src/theme/useAppTheme';
import {
  PRAYER_LABELS,
  PRAYER_ORDER,
  PreNotifyMinutes,
  PrayerKey,
  SOUND_LABELS,
  SoundType,
  ThemeModeSetting,
} from '../../src/types/models';

const PRE_NOTIFY_OPTIONS: PreNotifyMinutes[] = [5, 15, 30, 45];
const DND_OPTIONS = [15, 20, 30, 45];
const KERAHAT_OPTIONS = [30, 45, 50];
const SOUND_CHOICES: SoundType[] = ['ezan_chime', 'soft_bell', 'default', 'silent'];
const THEME_OPTIONS: { key: ThemeModeSetting; label: string; desc: string }[] = [
  { key: 'auto_prayer', label: 'Otomatik', desc: 'Güneş / Akşam' },
  { key: 'dark', label: 'Gece Huzuru', desc: 'Koyu' },
  { key: 'light', label: 'Seher Fildişi', desc: 'Aydınlık' },
];

export default function SettingsScreen() {
  const palette = useAppTheme();
  const [pickerVisible, setPickerVisible] = useState(false);
  const [expandedKey, setExpandedKey] = useState<PrayerKey | null>('imsak');
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [testBusy, setTestBusy] = useState(false);
  const [backupBusy, setBackupBusy] = useState(false);

  const activeLocation = useAppStore((s) => s.activeLocation);
  const alarmRules = useAppStore((s) => s.alarmRules);
  const settings = useAppStore((s) => s.settings);
  const syncStatus = useAppStore((s) => s.syncStatus);
  const cacheLatestDate = useAppStore((s) => s.cacheLatestDate);
  const cacheSource = useAppStore((s) => s.cacheSource);
  const notificationGranted = useAppStore((s) => s.notificationGranted);
  const scheduledAlarmCount = useAppStore((s) => s.scheduledAlarmCount);
  const nextScheduledLabel = useAppStore((s) => s.nextScheduledLabel);

  const updateAlarmRule = useAppStore((s) => s.updateAlarmRule);
  const updateSetting = useAppStore((s) => s.updateSetting);
  const setThemeMode = useAppStore((s) => s.setThemeMode);
  const refreshPrayerTimes = useAppStore((s) => s.refreshPrayerTimes);
  const requestPermissionsAndReschedule = useAppStore((s) => s.requestPermissionsAndReschedule);
  const bootstrap = useAppStore((s) => s.bootstrap);

  const handleExportBackup = async () => {
    setBackupBusy(true);
    try {
      await exportBackupJson();
    } catch (err) {
      Alert.alert('Yedekleme Hatası', err instanceof Error ? err.message : 'Yedek oluşturulamadı.');
    } finally {
      setBackupBusy(false);
    }
  };

  const handleImportBackup = async () => {
    setBackupBusy(true);
    try {
      const res = await importBackupJson();
      if (res.restored) {
        await bootstrap();
        Alert.alert('Yedek Geri Yüklendi', res.summary);
      }
    } catch (err) {
      Alert.alert('Geri Yükleme Hatası', err instanceof Error ? err.message : 'Yedek okunamadı.');
    } finally {
      setBackupBusy(false);
    }
  };

  const handlePreview = async (key: string, soundType: SoundType | 'pre_alert', uri?: string | null) => {
    if (playingKey === key) {
      stopPreview();
      setPlayingKey(null);
      return;
    }
    const started = await previewSound(
      soundType,
      uri,
      settings.flip_to_silence_enabled,
      () => {
        setPlayingKey(null);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
    );
    if (started) {
      setPlayingKey(key);
      setTimeout(() => {
        setPlayingKey((cur) => (cur === key ? null : cur));
      }, 4000);
    } else {
      Alert.alert('Bilgi', 'Bu ses modu için uygulama içi önizleme bulunmuyor.');
    }
  };

  const handlePickCustomMp3 = async (prayerKey: PrayerKey) => {
    const picked = await pickCustomAudio(prayerKey);
    if (!picked) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    await updateAlarmRule(prayerKey, {
      notify_at_time: 1,
      sound_type: 'custom',
      custom_sound_uri: picked.uri,
      custom_sound_name: picked.name,
    });
    Alert.alert(
      'Özel Ses Seçildi',
      `"${picked.name}" uygulama içine kaydedildi. Arka plan bildiriminde doğrudan bu MP3'ün çalması için Android kanal ayarları açılabilir.`,
      [
        { text: 'Tamam', style: 'cancel' },
        {
          text: 'Kanal Sesini Aç',
          onPress: () => openChannelSoundSettings(NOTIFICATION_CHANNELS.CUSTOM),
        },
      ]
    );
  };

  const handleSendTest = async () => {
    setTestBusy(true);
    try {
      const ok = await sendTestNotification(alarmRules[expandedKey ?? 'imsak']);
      if (ok) {
        Alert.alert('Test Planlandı', '5 saniye içinde test bildirimi gelecektir.');
      } else {
        Alert.alert('İzin Gerekli', 'Lütfen bildirim iznini onaylayın.');
      }
    } finally {
      setTestBusy(false);
    }
  };

  const handleAdjustOffset = async (delta: number) => {
    const next = Math.max(-5, Math.min(5, settings.minute_offset + delta));
    Haptics.selectionAsync().catch(() => {});
    await updateSetting({ minute_offset: next });
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.pageTitle, { color: palette.textPrimary }]}>Ayarlar</Text>

        {/* 1. Konum & Hesaplama */}
        <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>KONUM & HESAPLAMA</Text>
        <View
          style={[
            styles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Pressable
            onPress={() => setPickerVisible(true)}
            style={styles.settingRow}
          >
            <View style={styles.rowLeft}>
              <Ionicons name="location-outline" size={20} color={palette.accent} />
              <View>
                <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>Aktif Konum</Text>
                <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
                  {activeLocation
                    ? `${activeLocation.name}${activeLocation.district ? ` / ${activeLocation.district}` : ''}`
                    : 'Seçilmedi'}
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={palette.textMuted} />
          </Pressable>

          <View style={[styles.divider, { backgroundColor: palette.border }]} />

          <View style={styles.settingRow}>
            <View style={styles.rowLeft}>
              <Ionicons name="swap-horizontal-outline" size={20} color={palette.accent} />
              <View>
                <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>Dakika Ofseti</Text>
                <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
                  Tüm vakitlere ince ayar (-5 / +5 dk)
                </Text>
              </View>
            </View>
            <View style={styles.stepper}>
              <Pressable
                onPress={() => handleAdjustOffset(-1)}
                style={[styles.stepBtn, { backgroundColor: palette.surfaceElevated }]}
              >
                <Ionicons name="remove" size={16} color={palette.textPrimary} />
              </Pressable>
              <Text style={[styles.stepValue, { color: palette.accent }]}>
                {settings.minute_offset > 0 ? `+${settings.minute_offset}` : settings.minute_offset}
              </Text>
              <Pressable
                onPress={() => handleAdjustOffset(1)}
                style={[styles.stepBtn, { backgroundColor: palette.surfaceElevated }]}
              >
                <Ionicons name="add" size={16} color={palette.textPrimary} />
              </Pressable>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: palette.border }]} />

          <View style={styles.settingRow}>
            <View style={styles.rowLeft}>
              <Ionicons name="warning-outline" size={20} color={palette.kerahat} />
              <View>
                <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>Kerahat Bandı</Text>
                <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
                  Ana ekranda kerahet uyarısını göster
                </Text>
              </View>
            </View>
            <Switch
              value={settings.kerahat_enabled}
              onValueChange={(v) => updateSetting({ kerahat_enabled: v })}
              trackColor={{ false: palette.surfaceElevated, true: palette.emerald }}
              thumbColor="#FFFFFF"
            />
          </View>

          {settings.kerahat_enabled ? (
            <View style={styles.chipRow}>
              {KERAHAT_OPTIONS.map((mins) => {
                const selected = settings.kerahat_minutes === mins;
                return (
                  <Pressable
                    key={mins}
                    onPress={() => updateSetting({ kerahat_minutes: mins })}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: selected ? palette.kerahatSoft : palette.surfaceElevated,
                        borderColor: selected ? palette.kerahat : palette.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: selected ? palette.kerahat : palette.textSecondary },
                      ]}
                    >
                      {mins} dk
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </View>

        {/* 2. Bildirim & Alarm Merkezi */}
        <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>
          BİLDİRİM & ALARM MERKEZİ
        </Text>

        {/* Status Summary Card */}
        <View
          style={[
            styles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View style={styles.alarmSummaryRow}>
            <View style={styles.rowLeft}>
              <Ionicons
                name={notificationGranted ? 'shield-checkmark' : 'alert-circle'}
                size={22}
                color={notificationGranted ? palette.emerald : palette.kerahat}
              />
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                  {notificationGranted
                    ? `${scheduledAlarmCount} Alarm Planlandı (7 Gün)`
                    : 'Bildirim İzni Gerekli'}
                </Text>
                <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
                  {nextScheduledLabel
                    ? `En yakın: ${nextScheduledLabel}`
                    : 'Alarmları etkinleştirmek için izin verin.'}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.actionBtnRow}>
            <Pressable
              onPress={requestPermissionsAndReschedule}
              style={[styles.secondaryBtn, { backgroundColor: palette.surfaceElevated, borderColor: palette.border }]}
            >
              <Ionicons name="refresh" size={16} color={palette.textPrimary} />
              <Text style={[styles.secondaryBtnText, { color: palette.textPrimary }]}>
                Yeniden Planla
              </Text>
            </Pressable>
            <Pressable
              onPress={handleSendTest}
              disabled={testBusy}
              style={[styles.primaryBtn, { backgroundColor: palette.accent }]}
            >
              {testBusy ? (
                <ActivityIndicator size="small" color={palette.accentText} />
              ) : (
                <Ionicons name="flash" size={16} color={palette.accentText} />
              )}
              <Text style={[styles.primaryBtnText, { color: palette.accentText }]}>
                5 sn Test
              </Text>
            </Pressable>
          </View>

          <View style={[styles.divider, { backgroundColor: palette.border }]} />

          <View style={styles.settingRow}>
            <View style={styles.rowLeft}>
              <Ionicons name="albums-outline" size={20} color={palette.emerald} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                  Sürekli Bildirim Çubuğu
                </Text>
                <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
                  Üst panelde sessiz 6 vakit özeti göster
                </Text>
              </View>
            </View>
            <Switch
              value={settings.ongoing_notification_enabled}
              onValueChange={(v) => updateSetting({ ongoing_notification_enabled: v })}
              trackColor={{ false: palette.surfaceElevated, true: palette.emerald }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={[styles.divider, { backgroundColor: palette.border }]} />

          <View style={styles.settingRow}>
            <View style={styles.rowLeft}>
              <Ionicons name="phone-portrait-outline" size={20} color={palette.accent} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                  Ters Çevirince Sustur
                </Text>
                <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
                  Ses çalarken telefonu yüzüstü çevirince durdur
                </Text>
              </View>
            </View>
            <Switch
              value={settings.flip_to_silence_enabled}
              onValueChange={(v) => updateSetting({ flip_to_silence_enabled: v })}
              trackColor={{ false: palette.surfaceElevated, true: palette.emerald }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        {/* Per-Prayer Alarm Rules */}
        <View style={styles.rulesWrap}>
          {PRAYER_ORDER.map((key) => {
            const rule = alarmRules[key];
            if (!rule) return null;
            const expanded = expandedKey === key;

            return (
              <View
                key={key}
                style={[
                  styles.card,
                  { backgroundColor: palette.surface, borderColor: expanded ? palette.accent : palette.border },
                ]}
              >
                <Pressable
                  onPress={() => setExpandedKey(expanded ? null : key)}
                  style={styles.settingRow}
                >
                  <View style={styles.rowLeft}>
                    <Text style={[styles.rulePrayerName, { color: palette.textPrimary }]}>
                      {PRAYER_LABELS[key]}
                    </Text>
                    <Text style={[styles.rowSub, { color: palette.textMuted }]}>
                      {rule.notify_at_time === 1 ? SOUND_LABELS[rule.sound_type] : 'Kapalı'}
                      {rule.pre_notify_enabled === 1 ? ` • -${rule.pre_notify_minutes} dk` : ''}
                    </Text>
                  </View>
                  <Ionicons
                    name={expanded ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color={palette.textMuted}
                  />
                </Pressable>

                {expanded ? (
                  <View style={[styles.ruleBody, { borderTopColor: palette.border }]}>
                    <View style={styles.inlineSwitchRow}>
                      <Text style={[styles.ruleLabel, { color: palette.textPrimary }]}>
                        Vaktinde Bildirim
                      </Text>
                      <Switch
                        value={rule.notify_at_time === 1}
                        onValueChange={(v) => updateAlarmRule(key, { notify_at_time: v ? 1 : 0 })}
                        trackColor={{ false: palette.surfaceElevated, true: palette.emerald }}
                        thumbColor="#FFFFFF"
                      />
                    </View>

                    <Text style={[styles.miniLabel, { color: palette.textMuted }]}>SES SEÇİMİ</Text>
                    <View style={styles.chipRow}>
                      {SOUND_CHOICES.map((st) => {
                        const selected = rule.sound_type === st;
                        return (
                          <Pressable
                            key={st}
                            onPress={() =>
                              updateAlarmRule(key, {
                                sound_type: st,
                                notify_at_time: st === 'silent' ? rule.notify_at_time : 1,
                              })
                            }
                            style={[
                              styles.chip,
                              {
                                backgroundColor: selected ? palette.accentSoft : palette.surfaceElevated,
                                borderColor: selected ? palette.accent : palette.border,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.chipText,
                                { color: selected ? palette.accent : palette.textSecondary },
                              ]}
                            >
                              {SOUND_LABELS[st]}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>

                    {/* Custom MP3 & Preview */}
                    <View style={styles.soundToolsRow}>
                      <Pressable
                        onPress={() => handlePickCustomMp3(key)}
                        style={[
                          styles.toolBtn,
                          {
                            backgroundColor:
                              rule.sound_type === 'custom'
                                ? palette.emeraldSoft
                                : palette.surfaceElevated,
                            borderColor:
                              rule.sound_type === 'custom' ? palette.emerald : palette.border,
                          },
                        ]}
                      >
                        <Ionicons name="musical-notes-outline" size={16} color={palette.emerald} />
                        <Text
                          numberOfLines={1}
                          style={[styles.toolBtnText, { color: palette.textPrimary }]}
                        >
                          {rule.custom_sound_name ? rule.custom_sound_name : 'Özel MP3 Seç'}
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() =>
                          handlePreview(`${key}_main`, rule.sound_type, rule.custom_sound_uri)
                        }
                        style={[
                          styles.previewBtn,
                          { backgroundColor: palette.accentSoft, borderColor: palette.accent },
                        ]}
                      >
                        <Ionicons
                          name={playingKey === `${key}_main` ? 'stop' : 'play'}
                          size={16}
                          color={palette.accent}
                        />
                        <Text style={[styles.previewBtnText, { color: palette.accent }]}>
                          {playingKey === `${key}_main` ? 'Dur' : 'Dinle'}
                        </Text>
                      </Pressable>
                    </View>

                    <View style={[styles.divider, { backgroundColor: palette.border, marginVertical: 10 }]} />

                    <View style={styles.inlineSwitchRow}>
                      <View>
                        <Text style={[styles.ruleLabel, { color: palette.textPrimary }]}>
                          Vakit Öncesi Hatırlatma
                        </Text>
                        <Text style={[styles.rowSub, { color: palette.textMuted }]}>
                          Yumuşak uyarı sesi ile
                        </Text>
                      </View>
                      <Switch
                        value={rule.pre_notify_enabled === 1}
                        onValueChange={(v) =>
                          updateAlarmRule(key, { pre_notify_enabled: v ? 1 : 0 })
                        }
                        trackColor={{ false: palette.surfaceElevated, true: palette.emerald }}
                        thumbColor="#FFFFFF"
                      />
                    </View>

                    {rule.pre_notify_enabled === 1 ? (
                      <View style={styles.chipRow}>
                        {PRE_NOTIFY_OPTIONS.map((mins) => {
                          const selected = rule.pre_notify_minutes === mins;
                          return (
                            <Pressable
                              key={mins}
                              onPress={() => updateAlarmRule(key, { pre_notify_minutes: mins })}
                              style={[
                                styles.chip,
                                {
                                  backgroundColor: selected
                                    ? palette.emeraldSoft
                                    : palette.surfaceElevated,
                                  borderColor: selected ? palette.emerald : palette.border,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.chipText,
                                  { color: selected ? palette.emerald : palette.textSecondary },
                                ]}
                              >
                                {mins} dk önce
                              </Text>
                            </Pressable>
                          );
                        })}
                        <Pressable
                          onPress={() => handlePreview(`${key}_pre`, 'pre_alert')}
                          style={[
                            styles.chip,
                            { backgroundColor: palette.surfaceElevated, borderColor: palette.border },
                          ]}
                        >
                          <Text style={[styles.chipText, { color: palette.accent }]}>
                            {playingKey === `${key}_pre` ? '■' : '▶'}
                          </Text>
                        </Pressable>
                      </View>
                    ) : null}

                    <View style={[styles.divider, { backgroundColor: palette.border, marginVertical: 10 }]} />

                    <View style={styles.inlineSwitchRow}>
                      <View>
                        <Text style={[styles.ruleLabel, { color: palette.textPrimary }]}>
                          Otomatik Sessize Al (DND)
                        </Text>
                        <Text style={[styles.rowSub, { color: palette.textMuted }]}>
                          Namaz sırasında Rahatsız Etme modunu açar
                        </Text>
                      </View>
                      <Switch
                        value={rule.auto_dnd_enabled === 1}
                        onValueChange={(v) =>
                          updateAlarmRule(key, { auto_dnd_enabled: v ? 1 : 0 })
                        }
                        trackColor={{ false: palette.surfaceElevated, true: palette.emerald }}
                        thumbColor="#FFFFFF"
                      />
                    </View>

                    {rule.auto_dnd_enabled === 1 ? (
                      <View style={styles.chipRow}>
                        {DND_OPTIONS.map((mins) => {
                          const selected = rule.auto_dnd_minutes === mins;
                          return (
                            <Pressable
                              key={mins}
                              onPress={() => updateAlarmRule(key, { auto_dnd_minutes: mins })}
                              style={[
                                styles.chip,
                                {
                                  backgroundColor: selected
                                    ? palette.accentSoft
                                    : palette.surfaceElevated,
                                  borderColor: selected ? palette.accent : palette.border,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.chipText,
                                  { color: selected ? palette.accent : palette.textSecondary },
                                ]}
                              >
                                {mins} dk
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    ) : null}
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>

        {/* Android Reliability Helper */}
        <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>
          ANDROİD GÜVENİLİRLİK REHBERİ
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Pressable onPress={openBatteryOptimizationSettings} style={styles.settingRow}>
            <View style={styles.rowLeft}>
              <Ionicons name="battery-charging-outline" size={20} color={palette.emerald} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                  Pil Optimizasyonundan Muaf Tut
                </Text>
                <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
                  Doze modunda bildirimlerin gecikmemesi için önerilir
                </Text>
              </View>
            </View>
            <Ionicons name="open-outline" size={17} color={palette.textMuted} />
          </Pressable>

          <View style={[styles.divider, { backgroundColor: palette.border }]} />

          <Pressable onPress={openExactAlarmSettings} style={styles.settingRow}>
            <View style={styles.rowLeft}>
              <Ionicons name="alarm-outline" size={20} color={palette.accent} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                  Tam Zamanlı Alarm İzni
                </Text>
                <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
                  Android 13–15 Exact Alarm ayar ekranını aç
                </Text>
              </View>
            </View>
            <Ionicons name="open-outline" size={17} color={palette.textMuted} />
          </Pressable>

          <View style={[styles.divider, { backgroundColor: palette.border }]} />

          <Pressable
            onPress={() => openChannelSoundSettings(NOTIFICATION_CHANNELS.CUSTOM)}
            style={styles.settingRow}
          >
            <View style={styles.rowLeft}>
              <Ionicons name="volume-high-outline" size={20} color={palette.accent} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                  Özel Ezan Kanal Ses Ayarları
                </Text>
                <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
                  Telefondaki MP3 dosyasını Android kanalına bağla
                </Text>
              </View>
            </View>
            <Ionicons name="open-outline" size={17} color={palette.textMuted} />
          </Pressable>

          <View style={[styles.divider, { backgroundColor: palette.border }]} />

          <Pressable onPress={openDndPolicySettings} style={styles.settingRow}>
            <View style={styles.rowLeft}>
              <Ionicons name="moon-outline" size={20} color={palette.emerald} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                  Rahatsız Etme (DND) Erişim İzni
                </Text>
                <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
                  Otomatik sessize alma özelliği için izin verin
                </Text>
              </View>
            </View>
            <Ionicons name="open-outline" size={17} color={palette.textMuted} />
          </Pressable>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: palette.surface, borderColor: palette.border, padding: 14 },
          ]}
        >
          <View style={styles.rowLeft}>
            <Ionicons name="grid-outline" size={20} color={palette.accent} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                Ana Ekran Widget’ları (3 Widget)
              </Text>
              <Text style={[styles.rowSub, { color: palette.textSecondary, marginTop: 2 }]}>
                Ana ekranda boş alana basılı tutun → Widget’lar → Ezan Vakti:
                {'\n'}• Kompakt Vakit Sayacı (4x1)
                {'\n'}• Detaylı 6 Vakit Tablosu (4x2)
                {'\n'}• İnteraktif Günlük Namaz Takibi (4x1)
              </Text>
            </View>
          </View>
        </View>

        {/* 3. Görünüm */}
        <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>GÖRÜNÜM</Text>
        <View
          style={[
            styles.card,
            { backgroundColor: palette.surface, borderColor: palette.border, padding: 12 },
          ]}
        >
          <View style={styles.themeGrid}>
            {THEME_OPTIONS.map((opt) => {
              const active = settings.theme_mode === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setThemeMode(opt.key);
                  }}
                  style={[
                    styles.themeCard,
                    {
                      backgroundColor: active ? palette.accentSoft : palette.surfaceElevated,
                      borderColor: active ? palette.accent : palette.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.themeCardTitle,
                      { color: active ? palette.accent : palette.textPrimary },
                    ]}
                  >
                    {opt.label}
                  </Text>
                  <Text style={[styles.themeCardDesc, { color: palette.textMuted }]}>
                    {opt.desc}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* 4. Veri & Önbellek */}
        <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>VERİ & ÖNBELLEK</Text>
        <View
          style={[
            styles.card,
            { backgroundColor: palette.surface, borderColor: palette.border, padding: 14 },
          ]}
        >
          <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
            Kaynak: {cacheSource === 'aladhan_method13' ? 'AlAdhan API (Diyanet)' : 'Adhan Çevrimdışı'}
          </Text>
          <Text style={[styles.rowSub, { color: palette.textSecondary, marginTop: 3 }]}>
            Önbellekteki son gün: {cacheLatestDate ?? 'Henüz yok'}
          </Text>
          <Pressable
            onPress={() => refreshPrayerTimes(true)}
            disabled={syncStatus === 'syncing'}
            style={[styles.refreshFullBtn, { backgroundColor: palette.emerald }]}
          >
            {syncStatus === 'syncing' ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="cloud-download-outline" size={18} color="#FFFFFF" />
            )}
            <Text style={styles.refreshFullBtnText}>
              {syncStatus === 'syncing' ? 'Güncelleniyor...' : '2 Aylık Vakitleri Yenile'}
            </Text>
          </Pressable>

          <View style={[styles.actionBtnRow, { paddingHorizontal: 0, paddingBottom: 0, marginTop: 10 }]}>
            <Pressable
              onPress={handleExportBackup}
              disabled={backupBusy}
              style={[styles.secondaryBtn, { backgroundColor: palette.surfaceElevated, borderColor: palette.border }]}
            >
              <Ionicons name="share-outline" size={16} color={palette.accent} />
              <Text style={[styles.secondaryBtnText, { color: palette.textPrimary }]}>
                JSON Yedekle
              </Text>
            </Pressable>
            <Pressable
              onPress={handleImportBackup}
              disabled={backupBusy}
              style={[styles.secondaryBtn, { backgroundColor: palette.surfaceElevated, borderColor: palette.border }]}
            >
              <Ionicons name="download-outline" size={16} color={palette.emerald} />
              <Text style={[styles.secondaryBtnText, { color: palette.textPrimary }]}>
                Geri Yükle
              </Text>
            </Pressable>
          </View>
        </View>

        <Text style={[styles.versionText, { color: palette.textMuted }]}>
          Ezan Vakti v1.2.0 • Reklamsız & Çevrimdışı • Faz 3
        </Text>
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
    paddingTop: 12,
    paddingBottom: 36,
  },
  pageTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 24,
    marginBottom: 16,
  },
  sectionLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
    letterSpacing: 0.9,
    marginTop: 14,
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 8,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 10,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  rowTitle: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 14,
  },
  rowSub: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 12,
    marginTop: 1,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 14,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 15,
    minWidth: 26,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 14,
    paddingBottom: 12,
  },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  chipText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
  },
  alarmSummaryRow: {
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 10,
  },
  actionBtnRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 14,
    paddingBottom: 14,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  secondaryBtnText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  primaryBtnText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13,
  },
  rulesWrap: {
    gap: 2,
  },
  rulePrayerName: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 15,
    minWidth: 56,
  },
  ruleBody: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
    paddingBottom: 6,
  },
  inlineSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    marginBottom: 8,
  },
  ruleLabel: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
  },
  miniLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 0.8,
    paddingHorizontal: 14,
    marginTop: 4,
    marginBottom: 6,
  },
  soundToolsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 14,
    marginBottom: 6,
  },
  toolBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  toolBtnText: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
  },
  previewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  previewBtnText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
  },
  themeGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  themeCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderRadius: 12,
    borderWidth: 1,
  },
  themeCardTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
    textAlign: 'center',
  },
  themeCardDesc: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 10,
    marginTop: 2,
    textAlign: 'center',
  },
  refreshFullBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
    paddingVertical: 11,
    borderRadius: 12,
  },
  refreshFullBtnText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13,
    color: '#FFFFFF',
  },
  versionText: {
    textAlign: 'center',
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 11,
    marginTop: 14,
  },
});
