import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ESMAUL_HUSNA } from '../src/data/esmaulHusna';
import { normalizeTurkish } from '../src/data/turkeyLocations';
import { useAppTheme } from '../src/theme/useAppTheme';

export default function EsmaulHusnaScreen() {
  const palette = useAppTheme();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = normalizeTurkish(query);
    if (!q) return ESMAUL_HUSNA;
    return ESMAUL_HUSNA.filter(
      (item) =>
        normalizeTurkish(item.name).includes(q) ||
        normalizeTurkish(item.meaning).includes(q) ||
        String(item.number) === q
    );
  }, [query]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.background }]} edges={['bottom']}>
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
          placeholder="İsim veya anlam ara..."
          placeholderTextColor={palette.textMuted}
          style={[styles.searchInput, { color: palette.textPrimary }]}
        />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.number)}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View
            style={[
              styles.card,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View style={styles.topRow}>
              <View style={[styles.numBadge, { backgroundColor: palette.accentSoft }]}>
                <Text style={[styles.numText, { color: palette.accent }]}>{item.number}</Text>
              </View>
              <Text style={[styles.arabic, { color: palette.accent }]}>{item.arabic}</Text>
            </View>
            <Text style={[styles.name, { color: palette.textPrimary }]}>{item.name}</Text>
            <Text style={[styles.meaning, { color: palette.textSecondary }]}>{item.meaning}</Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 10,
    paddingHorizontal: 13,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 14,
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 28,
    gap: 9,
  },
  card: {
    borderRadius: 15,
    borderWidth: 1,
    padding: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  numBadge: {
    minWidth: 32,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  numText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  arabic: {
    fontSize: 25,
  },
  name: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 16,
  },
  meaning: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 2,
  },
});
