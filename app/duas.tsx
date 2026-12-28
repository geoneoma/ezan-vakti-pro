import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PRAYERS_AND_DUAS } from '../src/data/prayersAndDuas';
import { useAppTheme } from '../src/theme/useAppTheme';

export default function DuasScreen() {
  const palette = useAppTheme();
  const [filter, setFilter] = useState<'all' | 'dua' | 'sure'>('all');
  const [expandedId, setExpandedId] = useState<string | null>('subhaneke');

  const items = useMemo(() => {
    if (filter === 'all') return PRAYERS_AND_DUAS;
    return PRAYERS_AND_DUAS.filter((i) => i.category === filter);
  }, [filter]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.background }]} edges={['bottom']}>
      <View
        style={[
          styles.segmentWrap,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        {[
          { key: 'all' as const, label: 'Tümü' },
          { key: 'dua' as const, label: 'Namaz Duaları' },
          { key: 'sure' as const, label: 'Kısa Sureler' },
        ].map((tab) => {
          const active = filter === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => setFilter(tab.key)}
              style={[styles.segmentBtn, active ? { backgroundColor: palette.accent } : null]}
            >
              <Text
                style={[
                  styles.segmentText,
                  { color: active ? palette.accentText : palette.textSecondary },
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const expanded = expandedId === item.id;
          return (
            <View
              style={[
                styles.card,
                {
                  backgroundColor: palette.surface,
                  borderColor: expanded ? palette.accent : palette.border,
                },
              ]}
            >
              <Pressable
                onPress={() => setExpandedId(expanded ? null : item.id)}
                style={styles.headerRow}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.title, { color: palette.textPrimary }]}>{item.title}</Text>
                  <Text style={[styles.catLabel, { color: palette.textMuted }]}>
                    {item.category === 'dua' ? 'Dua' : 'Sure'}
                  </Text>
                </View>
                <Ionicons
                  name={expanded ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={palette.textMuted}
                />
              </Pressable>

              {expanded ? (
                <View style={[styles.body, { borderTopColor: palette.border }]}>
                  <Text style={[styles.arabic, { color: palette.accent }]}>{item.arabic}</Text>
                  <Text style={[styles.subLbl, { color: palette.textMuted }]}>OKUNUŞU</Text>
                  <Text style={[styles.reading, { color: palette.textPrimary }]}>
                    {item.reading}
                  </Text>
                  <Text style={[styles.subLbl, { color: palette.textMuted }]}>ANLAMI</Text>
                  <Text style={[styles.meaning, { color: palette.textSecondary }]}>
                    {item.meaning}
                  </Text>
                </View>
              ) : null}
            </View>
          );
        }}
      />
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
    fontSize: 12,
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 28,
    gap: 8,
  },
  card: {
    borderRadius: 15,
    borderWidth: 1,
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  title: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 15,
  },
  catLabel: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11,
    marginTop: 2,
  },
  body: {
    borderTopWidth: StyleSheet.hairlineWidth,
    padding: 14,
  },
  arabic: {
    fontSize: 23,
    lineHeight: 40,
    textAlign: 'right',
    marginBottom: 12,
  },
  subLbl: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 0.8,
    marginBottom: 4,
    marginTop: 6,
  },
  reading: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 13,
    lineHeight: 20,
    fontStyle: 'italic',
  },
  meaning: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 13,
    lineHeight: 20,
  },
});
