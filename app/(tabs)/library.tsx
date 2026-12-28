import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getSurahMeta } from '../../src/data/surahMetadata';
import { LastReadPosition, getLastRead } from '../../src/db/quranRepository';
import { useAppTheme } from '../../src/theme/useAppTheme';

interface LibraryCardItem {
  route: string;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  badge: string;
  accent?: boolean;
}

const LIBRARY_ITEMS: LibraryCardItem[] = [
  {
    route: '/quran',
    icon: 'book-outline',
    title: "Kur'an-ı Kerim & Meal",
    subtitle: '114 sure, Diyanet / Elmalılı meali, yer imi ve sesli dinleme',
    badge: 'Çevrimdışı önbellek',
    accent: true,
  },
  {
    route: '/esmaul-husna',
    icon: 'sparkles-outline',
    title: 'Esmaül Hüsna',
    subtitle: 'Arapça yazılışı, okunuşu ve Türkçe anlamlarıyla 99 isim',
    badge: '99 İsim • Çevrimdışı',
  },
  {
    route: '/duas',
    icon: 'document-text-outline',
    title: 'Namaz Duaları & Sureler',
    subtitle: 'Sübhaneke, Ettehiyyatü, Kunut, Ayetel Kürsi ve kısa sureler',
    badge: 'Çevrimdışı',
  },
  {
    route: '/zakat',
    icon: 'calculator-outline',
    title: 'Zekat & Fitre Hesaplayıcı',
    subtitle: 'Güncel gram altın fiyatı ile 80,18 gr nisap ve %2,5 hesabı',
    badge: 'Diyanet ölçüsü',
  },
  {
    route: '/mosques',
    icon: 'location-outline',
    title: 'Yakın Camiler',
    subtitle: '3 km çevredeki camileri mesafeye göre listele ve yol tarifi al',
    badge: 'OpenStreetMap',
  },
];

export default function LibraryScreen() {
  const palette = useAppTheme();
  const [lastRead, setLastRead] = useState<LastReadPosition | null>(null);

  useFocusEffect(
    useCallback(() => {
      getLastRead().then(setLastRead).catch(() => {});
    }, [])
  );

  const lastMeta = lastRead ? getSurahMeta(lastRead.surahNumber) : null;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.title, { color: palette.textPrimary }]}>Kütüphane</Text>
        <Text style={[styles.sub, { color: palette.textMuted }]}>
          Reklamsız okuma kaynakları ve günlük yardımcı araçlar
        </Text>

        {lastRead && lastMeta ? (
          <Pressable
            onPress={() => router.push(`/quran/${lastRead.surahNumber}` as never)}
            style={[
              styles.resumeCard,
              { backgroundColor: palette.accentSoft, borderColor: palette.accent },
            ]}
          >
            <View style={[styles.resumeIcon, { backgroundColor: palette.accent }]}>
              <Ionicons name="bookmark" size={20} color={palette.accentText} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.resumeLabel, { color: palette.accent }]}>
                KALDIĞIN YERDEN DEVAM ET
              </Text>
              <Text style={[styles.resumeTitle, { color: palette.textPrimary }]}>
                {lastMeta.number}. {lastMeta.nameTr} Suresi • {lastRead.ayahNumber}. Ayet
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={palette.accent} />
          </Pressable>
        ) : null}

        <View style={styles.list}>
          {LIBRARY_ITEMS.map((item) => (
            <Pressable
              key={item.route}
              onPress={() => router.push(item.route as never)}
              style={[
                styles.card,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <View
                style={[
                  styles.iconWrap,
                  {
                    backgroundColor: item.accent
                      ? palette.emeraldSoft
                      : palette.surfaceElevated,
                  },
                ]}
              >
                <Ionicons
                  name={item.icon}
                  size={23}
                  color={item.accent ? palette.emerald : palette.accent}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>{item.title}</Text>
                <Text style={[styles.cardSub, { color: palette.textSecondary }]}>
                  {item.subtitle}
                </Text>
                <View style={[styles.badge, { backgroundColor: palette.surfaceElevated }]}>
                  <Text style={[styles.badgeText, { color: palette.textMuted }]}>{item.badge}</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color={palette.textMuted} />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 32,
  },
  title: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 24,
  },
  sub: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 13,
    marginTop: 2,
    marginBottom: 16,
  },
  resumeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    marginBottom: 16,
  },
  resumeIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resumeLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 0.8,
  },
  resumeTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
    marginTop: 2,
  },
  list: {
    gap: 10,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 15,
    borderRadius: 16,
    borderWidth: 1,
  },
  iconWrap: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 15,
  },
  cardSub: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    marginTop: 7,
  },
  badgeText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 10,
  },
});
