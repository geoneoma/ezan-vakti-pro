import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SURAH_METADATA, getSurahMeta } from '../../src/data/surahMetadata';
import { normalizeTurkish } from '../../src/data/turkeyLocations';
import {
  QuranBookmark,
  deleteBookmark,
  getAllBookmarks,
  getCachedSurahNumbers,
} from '../../src/db/quranRepository';
import { useAppTheme } from '../../src/theme/useAppTheme';

export default function QuranIndexScreen() {
  const palette = useAppTheme();
  const [tab, setTab] = useState<'surahs' | 'bookmarks'>('surahs');
  const [query, setQuery] = useState('');
  const [cachedSet, setCachedSet] = useState<Set<number>>(new Set());
  const [bookmarks, setBookmarks] = useState<QuranBookmark[]>([]);

  useFocusEffect(
    useCallback(() => {
      getCachedSurahNumbers()
        .then((nums) => setCachedSet(new Set(nums)))
        .catch(() => {});
      getAllBookmarks().then(setBookmarks).catch(() => {});
    }, [])
  );

  const filteredSurahs = useMemo(() => {
    const q = normalizeTurkish(query);
    if (!q) return SURAH_METADATA;
    return SURAH_METADATA.filter(
      (s) =>
        normalizeTurkish(s.nameTr).includes(q) ||
        String(s.number) === q ||
        `cuz ${s.juz}` === q
    );
  }, [query]);

  const handleRemoveBookmark = async (id: number) => {
    await deleteBookmark(id);
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.background }]} edges={['bottom']}>
      <View
        style={[
          styles.segmentWrap,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <Pressable
          onPress={() => setTab('surahs')}
          style={[styles.segmentBtn, tab === 'surahs' ? { backgroundColor: palette.accent } : null]}
        >
          <Text
            style={[
              styles.segmentText,
              { color: tab === 'surahs' ? palette.accentText : palette.textSecondary },
            ]}
          >
            Sureler (114)
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setTab('bookmarks')}
          style={[
            styles.segmentBtn,
            tab === 'bookmarks' ? { backgroundColor: palette.accent } : null,
          ]}
        >
          <Text
            style={[
              styles.segmentText,
              { color: tab === 'bookmarks' ? palette.accentText : palette.textSecondary },
            ]}
          >
            Yer İmleri ({bookmarks.length})
          </Text>
        </Pressable>
      </View>

      {tab === 'surahs' ? (
        <>
          <View
            style={[
              styles.searchWrap,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Ionicons name="search" size={18} color={palette.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Sure adı veya numara ara..."
              placeholderTextColor={palette.textMuted}
              style={[styles.searchInput, { color: palette.textPrimary }]}
            />
          </View>

          <FlatList
            data={filteredSurahs}
            keyExtractor={(item) => String(item.number)}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => {
              const isCached = cachedSet.has(item.number);
              return (
                <Pressable
                  onPress={() => router.push(`/quran/${item.number}` as never)}
                  style={[
                    styles.row,
                    { backgroundColor: palette.surface, borderColor: palette.border },
                  ]}
                >
                  <View
                    style={[
                      styles.numBox,
                      { backgroundColor: isCached ? palette.emeraldSoft : palette.surfaceElevated },
                    ]}
                  >
                    <Text
                      style={[
                        styles.numText,
                        { color: isCached ? palette.emerald : palette.accent },
                      ]}
                    >
                      {item.number}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.nameLine}>
                      <Text style={[styles.nameTr, { color: palette.textPrimary }]}>
                        {item.nameTr}
                      </Text>
                      {isCached ? (
                        <Ionicons name="cloud-done-outline" size={14} color={palette.emerald} />
                      ) : null}
                    </View>
                    <Text style={[styles.meta, { color: palette.textMuted }]}>
                      {item.revelationType} • {item.ayahCount} ayet • {item.juz}. Cüz
                    </Text>
                  </View>
                  <Text style={[styles.nameAr, { color: palette.accent }]}>{item.nameAr}</Text>
                </Pressable>
              );
            }}
          />
        </>
      ) : (
        <FlatList
          data={bookmarks}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const meta = getSurahMeta(item.surah_number);
            return (
              <Pressable
                onPress={() => router.push(`/quran/${item.surah_number}` as never)}
                style={[
                  styles.row,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <View style={[styles.numBox, { backgroundColor: palette.accentSoft }]}>
                  <Ionicons name="bookmark" size={16} color={palette.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.nameTr, { color: palette.textPrimary }]}>
                    {meta ? `${meta.number}. ${meta.nameTr}` : `Sure ${item.surah_number}`} •{' '}
                    {item.ayah_number}. Ayet
                  </Text>
                  <Text style={[styles.meta, { color: palette.textMuted }]}>
                    {item.note || 'Kaydedilen yer imi'}
                  </Text>
                </View>
                <Pressable onPress={() => handleRemoveBookmark(item.id)} hitSlop={10}>
                  <Ionicons name="trash-outline" size={18} color={palette.textMuted} />
                </Pressable>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <Text style={[styles.emptyText, { color: palette.textMuted }]}>
              Henüz yer imi eklemediniz. Herhangi bir surede ayet yanındaki yer imi simgesine
              dokunabilirsiniz.
            </Text>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  segmentWrap: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 10,
    padding: 4,
    borderRadius: 14,
    borderWidth: 1,
  },
  segmentBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: 10,
  },
  segmentText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    paddingHorizontal: 13,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 14,
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 28,
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  numBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  nameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  nameTr: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 15,
  },
  meta: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 11,
    marginTop: 2,
  },
  nameAr: {
    fontSize: 20,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 32,
    paddingHorizontal: 24,
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 13,
    lineHeight: 20,
  },
});
