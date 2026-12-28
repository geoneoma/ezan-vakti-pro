import { Ionicons } from '@expo/vector-icons';
import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getSurahMeta } from '../../src/data/surahMetadata';
import {
  CachedSurahPayload,
  QuranAyah,
  saveLastRead,
  upsertBookmark,
} from '../../src/db/quranRepository';
import { fetchAndCacheSurah } from '../../src/services/quranApi';
import { useAppTheme } from '../../src/theme/useAppTheme';

type MealEdition = 'diyanet' | 'yazir';

export default function SurahReaderScreen() {
  const palette = useAppTheme();
  const navigation = useNavigation();
  const params = useLocalSearchParams<{ surah?: string }>();
  const surahNumber = Math.max(1, Math.min(114, parseInt(params.surah ?? '1', 10) || 1));
  const meta = getSurahMeta(surahNumber);

  const [payload, setPayload] = useState<CachedSurahPayload | null>(null);
  const [fromCache, setFromCache] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [meal, setMeal] = useState<MealEdition>('diyanet');
  const [fontScale, setFontScale] = useState(1);
  const [playingAyah, setPlayingAyah] = useState<number | null>(null);

  const playerRef = useRef<AudioPlayer | null>(null);

  useEffect(() => {
    navigation.setOptions({
      title: meta ? `${meta.number}. ${meta.nameTr}` : `Sure ${surahNumber}`,
    });
  }, [meta, surahNumber, navigation]);

  const stopAudio = () => {
    if (playerRef.current) {
      try {
        playerRef.current.pause();
        playerRef.current.remove();
      } catch {
        // Ignore cleanup errors
      }
      playerRef.current = null;
    }
    setPlayingAyah(null);
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchAndCacheSurah(surahNumber)
      .then((res) => {
        if (!active) return;
        setPayload(res.payload);
        setFromCache(res.fromCache);
        setLoading(false);
        saveLastRead(surahNumber, 1).catch(() => {});
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Sure indirilemedi. İnternet bağlantınızı kontrol edin.'
        );
        setLoading(false);
      });

    return () => {
      active = false;
      stopAudio();
    };
  }, [surahNumber]);

  const handlePlayAyah = async (ayah: QuranAyah) => {
    if (playingAyah === ayah.numberInSurah) {
      stopAudio();
      return;
    }
    if (!ayah.audioUrl) {
      Alert.alert('Bilgi', 'Bu ayet için ses kaydı bulunamadı.');
      return;
    }

    stopAudio();
    try {
      await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false });
      const player = createAudioPlayer({ uri: ayah.audioUrl });
      playerRef.current = player;
      setPlayingAyah(ayah.numberInSurah);
      player.play();
    } catch {
      stopAudio();
      Alert.alert('Ses Hatası', 'Ayet sesi oynatılamadı. İnternet bağlantınızı kontrol edin.');
    }
  };

  const handleBookmark = async (ayahNum: number) => {
    await upsertBookmark(surahNumber, ayahNum, meta?.nameTr ?? null);
    await saveLastRead(surahNumber, ayahNum);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    Alert.alert('Kaydedildi', `${meta?.nameTr ?? 'Sure'} • ${ayahNum}. ayet yer imlerine eklendi.`);
  };

  const handleRefreshCache = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAndCacheSurah(surahNumber, true);
      setPayload(res.payload);
      setFromCache(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Yenilenemedi.');
    } finally {
      setLoading(false);
    }
  };

  const arabicSize = Math.round(24 * fontScale);
  const mealSize = Math.round(15 * fontScale);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.background }]} edges={['bottom']}>
      {/* Reader Toolbar */}
      <View
        style={[
          styles.toolbar,
          { backgroundColor: palette.surface, borderBottomColor: palette.border },
        ]}
      >
        <View style={styles.mealToggle}>
          <Pressable
            onPress={() => setMeal('diyanet')}
            style={[
              styles.toolChip,
              {
                backgroundColor: meal === 'diyanet' ? palette.accent : palette.surfaceElevated,
              },
            ]}
          >
            <Text
              style={[
                styles.toolChipText,
                { color: meal === 'diyanet' ? palette.accentText : palette.textSecondary },
              ]}
            >
              Diyanet
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setMeal('yazir')}
            style={[
              styles.toolChip,
              {
                backgroundColor: meal === 'yazir' ? palette.accent : palette.surfaceElevated,
              },
            ]}
          >
            <Text
              style={[
                styles.toolChipText,
                { color: meal === 'yazir' ? palette.accentText : palette.textSecondary },
              ]}
            >
              Elmalılı
            </Text>
          </Pressable>
        </View>

        <View style={styles.fontControls}>
          <Pressable
            onPress={() => setFontScale((s) => Math.max(0.8, Number((s - 0.1).toFixed(2))))}
            style={[styles.fontBtn, { backgroundColor: palette.surfaceElevated }]}
          >
            <Text style={[styles.fontBtnText, { color: palette.textPrimary }]}>A-</Text>
          </Pressable>
          <Pressable
            onPress={() => setFontScale((s) => Math.min(1.5, Number((s + 0.1).toFixed(2))))}
            style={[styles.fontBtn, { backgroundColor: palette.surfaceElevated }]}
          >
            <Text style={[styles.fontBtnText, { color: palette.textPrimary }]}>A+</Text>
          </Pressable>
          <Pressable onPress={handleRefreshCache} hitSlop={8}>
            <Ionicons
              name={fromCache ? 'cloud-done-outline' : 'refresh-outline'}
              size={19}
              color={fromCache ? palette.emerald : palette.textMuted}
            />
          </Pressable>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={palette.accent} />
          <Text style={[styles.loadingText, { color: palette.textMuted }]}>
            Sure yükleniyor...
          </Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Ionicons name="cloud-offline-outline" size={40} color={palette.kerahat} />
          <Text style={[styles.errorText, { color: palette.kerahat }]}>{error}</Text>
          <Pressable
            onPress={handleRefreshCache}
            style={[styles.retryBtn, { backgroundColor: palette.accent }]}
          >
            <Text style={[styles.retryBtnText, { color: palette.accentText }]}>Tekrar Dene</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={payload?.ayahs ?? []}
          keyExtractor={(item) => String(item.numberInSurah)}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <View
              style={[
                styles.surahBanner,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.surahAr, { color: palette.accent }]}>{payload?.nameAr}</Text>
              <Text style={[styles.surahTr, { color: palette.textPrimary }]}>
                {payload?.nameTr} Suresi
              </Text>
              <Text style={[styles.surahMeta, { color: palette.textMuted }]}>
                {fromCache ? 'Çevrimdışı önbellekten okunuyor' : 'Cihaza kaydedildi (çevrimdışı hazır)'}
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const isPlaying = playingAyah === item.numberInSurah;
            return (
              <View
                style={[
                  styles.ayahCard,
                  {
                    backgroundColor: palette.surface,
                    borderColor: isPlaying ? palette.emerald : palette.border,
                  },
                ]}
              >
                <View style={styles.ayahTopRow}>
                  <View style={[styles.ayahNumBadge, { backgroundColor: palette.accentSoft }]}>
                    <Text style={[styles.ayahNumText, { color: palette.accent }]}>
                      {item.numberInSurah}
                    </Text>
                  </View>
                  <View style={styles.ayahActions}>
                    <Pressable onPress={() => handlePlayAyah(item)} hitSlop={8}>
                      <Ionicons
                        name={isPlaying ? 'stop-circle' : 'play-circle-outline'}
                        size={23}
                        color={isPlaying ? palette.emerald : palette.textSecondary}
                      />
                    </Pressable>
                    <Pressable onPress={() => handleBookmark(item.numberInSurah)} hitSlop={8}>
                      <Ionicons name="bookmark-outline" size={20} color={palette.textSecondary} />
                    </Pressable>
                  </View>
                </View>

                <Text
                  style={[
                    styles.arabicText,
                    { color: palette.textPrimary, fontSize: arabicSize, lineHeight: arabicSize * 1.85 },
                  ]}
                >
                  {item.arabic}
                </Text>

                <Text
                  style={[
                    styles.mealText,
                    { color: palette.textSecondary, fontSize: mealSize, lineHeight: mealSize * 1.55 },
                  ]}
                >
                  {meal === 'diyanet' ? item.diyanet : item.yazir}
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
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  mealToggle: {
    flexDirection: 'row',
    gap: 6,
  },
  toolChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  toolChipText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
  },
  fontControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  fontBtn: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  fontBtnText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 12,
  },
  loadingText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 13,
  },
  errorText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 14,
    textAlign: 'center',
  },
  retryBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  retryBtnText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13,
  },
  list: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 32,
    gap: 10,
  },
  surahBanner: {
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 4,
  },
  surahAr: {
    fontSize: 28,
  },
  surahTr: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 18,
    marginTop: 2,
  },
  surahMeta: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 11,
    marginTop: 4,
  },
  ayahCard: {
    borderRadius: 15,
    borderWidth: 1,
    padding: 14,
  },
  ayahTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  ayahNumBadge: {
    minWidth: 30,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  ayahNumText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  ayahActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  arabicText: {
    textAlign: 'right',
    marginBottom: 10,
  },
  mealText: {
    fontFamily: 'PlusJakartaSans_400Regular',
  },
});
