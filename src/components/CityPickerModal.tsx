import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { searchTurkeyLocations } from '../data/turkeyLocations';
import { useAppStore } from '../store/useAppStore';
import { ThemePalette } from '../theme/colors';
import { TurkeyCityOption } from '../types/models';

interface CityPickerModalProps {
  visible: boolean;
  onClose: () => void;
  palette: ThemePalette;
}

export function CityPickerModal({ visible, onClose, palette }: CityPickerModalProps) {
  const [query, setQuery] = useState('');
  const locations = useAppStore((s) => s.locations);
  const activeLocation = useAppStore((s) => s.activeLocation);
  const gpsLoading = useAppStore((s) => s.gpsLoading);
  const lastError = useAppStore((s) => s.lastError);
  const selectLocation = useAppStore((s) => s.selectLocation);
  const addManualLocation = useAppStore((s) => s.addManualLocation);
  const useGpsLocation = useAppStore((s) => s.useGpsLocation);
  const removeLocation = useAppStore((s) => s.removeLocation);
  const clearError = useAppStore((s) => s.clearError);

  const searchResults = useMemo(() => searchTurkeyLocations(query), [query]);

  const handleSelectSaved = async (id: number) => {
    clearError();
    await selectLocation(id);
    onClose();
  };

  const handleSelectCity = async (item: TurkeyCityOption) => {
    clearError();
    await addManualLocation(item);
    setQuery('');
    onClose();
  };

  const handleGps = async () => {
    clearError();
    await useGpsLocation();
    if (!useAppStore.getState().lastError) {
      onClose();
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={[styles.container, { backgroundColor: palette.background }]}>
        <View style={[styles.header, { borderBottomColor: palette.border }]}>
          <Text style={[styles.title, { color: palette.textPrimary }]}>Konum Seç</Text>
          <Pressable
            onPress={onClose}
            style={[styles.closeBtn, { backgroundColor: palette.surfaceElevated }]}
            hitSlop={10}
          >
            <Ionicons name="close" size={20} color={palette.textPrimary} />
          </Pressable>
        </View>

        <View style={styles.body}>
          <Pressable
            onPress={handleGps}
            disabled={gpsLoading}
            style={[
              styles.gpsBtn,
              { backgroundColor: palette.emeraldSoft, borderColor: palette.emerald },
            ]}
          >
            {gpsLoading ? (
              <ActivityIndicator size="small" color={palette.emerald} />
            ) : (
              <Ionicons name="locate" size={20} color={palette.emerald} />
            )}
            <View style={styles.gpsTextCol}>
              <Text style={[styles.gpsTitle, { color: palette.emerald }]}>
                {gpsLoading ? 'Konum alınıyor...' : 'GPS ile Otomatik Bul'}
              </Text>
              <Text style={[styles.gpsSub, { color: palette.textSecondary }]}>
                Bulunduğunuz koordinatlara göre en hassas vakitler
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={palette.emerald} />
          </Pressable>

          {lastError ? (
            <View
              style={[
                styles.errorBox,
                { backgroundColor: palette.kerahatSoft, borderColor: palette.kerahat },
              ]}
            >
              <Ionicons name="alert-circle-outline" size={18} color={palette.kerahat} />
              <Text style={[styles.errorText, { color: palette.kerahat }]}>{lastError}</Text>
            </View>
          ) : null}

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
              placeholder="İl veya ilçe ara (81 il çevrimdışı)..."
              placeholderTextColor={palette.textMuted}
              style={[styles.searchInput, { color: palette.textPrimary }]}
              autoCorrect={false}
              clearButtonMode="while-editing"
            />
            {query.length > 0 ? (
              <Pressable onPress={() => setQuery('')} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={palette.textMuted} />
              </Pressable>
            ) : null}
          </View>

          {query.trim().length === 0 && locations.length > 0 ? (
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>
                KAYITLI KONUMLAR
              </Text>
              {locations.map((loc) => {
                const isActive = activeLocation?.id === loc.id;
                return (
                  <Pressable
                    key={loc.id}
                    onPress={() => handleSelectSaved(loc.id)}
                    style={[
                      styles.savedRow,
                      {
                        backgroundColor: isActive ? palette.accentSoft : palette.surface,
                        borderColor: isActive ? palette.accent : palette.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name={loc.is_gps ? 'navigate' : 'location'}
                      size={18}
                      color={isActive ? palette.accent : palette.textSecondary}
                    />
                    <View style={styles.rowTextCol}>
                      <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                        {loc.name}
                        {loc.district ? ` / ${loc.district}` : ''}
                      </Text>
                      <Text style={[styles.rowSub, { color: palette.textMuted }]}>
                        {loc.is_gps ? 'GPS Konumu' : 'Kayıtlı Şehir'} • {loc.latitude.toFixed(2)},{' '}
                        {loc.longitude.toFixed(2)}
                      </Text>
                    </View>
                    {isActive ? (
                      <Ionicons name="checkmark-circle" size={20} color={palette.accent} />
                    ) : locations.length > 1 ? (
                      <Pressable
                        onPress={() => removeLocation(loc.id)}
                        hitSlop={10}
                        style={styles.deleteBtn}
                      >
                        <Ionicons name="trash-outline" size={18} color={palette.textMuted} />
                      </Pressable>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          <Text style={[styles.sectionLabel, { color: palette.textMuted, marginTop: 12 }]}>
            {query.trim().length > 0 ? 'ARAMA SONUÇLARI' : 'TÜRKİYE İL VE İLÇELERİ'}
          </Text>

          <FlatList
            data={searchResults}
            keyExtractor={(item, idx) => `${item.city}-${item.district}-${idx}`}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => handleSelectCity(item)}
                style={[
                  styles.cityRow,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <View style={styles.rowTextCol}>
                  <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>{item.city}</Text>
                  <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
                    {item.district}
                  </Text>
                </View>
                <Ionicons name="add-circle-outline" size={20} color={palette.accent} />
              </Pressable>
            )}
            ListEmptyComponent={
              <Text style={[styles.emptyText, { color: palette.textMuted }]}>
                Aramanızla eşleşen il/ilçe bulunamadı.
              </Text>
            }
          />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 19,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  gpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  gpsTextCol: { flex: 1 },
  gpsTitle: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 15,
  },
  gpsSub: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 12,
    marginTop: 2,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  errorText: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    height: 48,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 14,
  },
  section: {
    marginBottom: 6,
  },
  sectionLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
    letterSpacing: 0.9,
    marginBottom: 8,
  },
  savedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
  },
  rowTextCol: { flex: 1 },
  rowTitle: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 14,
  },
  rowSub: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 12,
    marginTop: 2,
  },
  deleteBtn: {
    padding: 4,
  },
  listContent: {
    paddingBottom: 24,
  },
  cityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 13,
    borderWidth: 1,
    marginBottom: 7,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 24,
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 14,
  },
});
