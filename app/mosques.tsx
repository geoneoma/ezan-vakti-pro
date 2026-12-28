import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  NearbyMosque,
  fetchNearbyMosques,
  formatDistanceLabel,
} from '../src/services/mosquesApi';
import { useAppStore } from '../src/store/useAppStore';
import { useAppTheme } from '../src/theme/useAppTheme';

export default function MosquesScreen() {
  const palette = useAppTheme();
  const activeLocation = useAppStore((s) => s.activeLocation);

  const [mosques, setMosques] = useState<NearbyMosque[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const lat = activeLocation?.latitude ?? 41.0151;
  const lng = activeLocation?.longitude ?? 28.9795;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchNearbyMosques(lat, lng, 3000);
      setMosques(list);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Yakındaki camiler getirilemedi. İnternet bağlantınızı kontrol edin.'
      );
    } finally {
      setLoading(false);
    }
  }, [lat, lng]);

  useEffect(() => {
    load();
  }, [load]);

  const openDirections = (m: NearbyMosque) => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${m.latitude},${m.longitude}`;
    Linking.openURL(url).catch(() => {});
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.background }]} edges={['bottom']}>
      <View
        style={[
          styles.infoBar,
          { backgroundColor: palette.surface, borderBottomColor: palette.border },
        ]}
      >
        <View style={{ flex: 1 }}>
          <Text style={[styles.infoTitle, { color: palette.textPrimary }]}>
            {activeLocation
              ? `${activeLocation.name}${activeLocation.district ? ` / ${activeLocation.district}` : ''}`
              : 'Mevcut Konum'}
          </Text>
          <Text style={[styles.infoSub, { color: palette.textMuted }]}>
            3 km yarıçap • OpenStreetMap Overpass
          </Text>
        </View>
        <Pressable
          onPress={load}
          style={[styles.refreshBtn, { backgroundColor: palette.surfaceElevated }]}
        >
          <Ionicons name="refresh" size={18} color={palette.accent} />
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={palette.accent} />
          <Text style={[styles.loadingText, { color: palette.textMuted }]}>
            Yakındaki camiler aranıyor...
          </Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Ionicons name="cloud-offline-outline" size={38} color={palette.kerahat} />
          <Text style={[styles.errorText, { color: palette.kerahat }]}>{error}</Text>
          <Pressable
            onPress={load}
            style={[styles.retryBtn, { backgroundColor: palette.accent }]}
          >
            <Text style={[styles.retryBtnText, { color: palette.accentText }]}>Tekrar Dene</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={mosques}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => openDirections(item)}
              style={[
                styles.card,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <View style={[styles.iconBox, { backgroundColor: palette.emeraldSoft }]}>
                <Ionicons name="location" size={20} color={palette.emerald} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.name, { color: palette.textPrimary }]}>{item.name}</Text>
                <Text style={[styles.dist, { color: palette.textMuted }]}>
                  {formatDistanceLabel(item.distanceMeters)} uzaklıkta
                </Text>
              </View>
              <View style={[styles.navBadge, { backgroundColor: palette.accentSoft }]}>
                <Ionicons name="navigate" size={15} color={palette.accent} />
                <Text style={[styles.navText, { color: palette.accent }]}>Git</Text>
              </View>
            </Pressable>
          )}
          ListEmptyComponent={
            <Text style={[styles.emptyText, { color: palette.textMuted }]}>
              Bu bölgede 3 km içinde kayıtlı cami bulunamadı.
            </Text>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  infoBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  infoTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 15,
  },
  infoSub: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 11,
    marginTop: 1,
  },
  refreshBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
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
    fontSize: 13,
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
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 28,
    gap: 8,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 14,
  },
  dist: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  navBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  navText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 32,
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 13,
  },
});
