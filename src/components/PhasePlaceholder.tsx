import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppTheme } from '../theme/useAppTheme';

interface PhaseFeature {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
}

interface PhasePlaceholderProps {
  phaseLabel: string;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  features: PhaseFeature[];
}

export function PhasePlaceholder({
  phaseLabel,
  title,
  subtitle,
  icon,
  features,
}: PhasePlaceholderProps) {
  const palette = useAppTheme();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.hero}>
          <View
            style={[
              styles.iconCircle,
              { backgroundColor: palette.accentSoft, borderColor: palette.accent },
            ]}
          >
            <Ionicons name={icon} size={32} color={palette.accent} />
          </View>
          <View style={[styles.badge, { backgroundColor: palette.emeraldSoft }]}>
            <Text style={[styles.badgeText, { color: palette.emerald }]}>{phaseLabel}</Text>
          </View>
          <Text style={[styles.title, { color: palette.textPrimary }]}>{title}</Text>
          <Text style={[styles.subtitle, { color: palette.textSecondary }]}>{subtitle}</Text>
        </View>

        <View style={styles.list}>
          {features.map((feat, idx) => (
            <View
              key={idx}
              style={[
                styles.card,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <View style={[styles.featIconWrap, { backgroundColor: palette.surfaceElevated }]}>
                <Ionicons name={feat.icon} size={20} color={palette.accent} />
              </View>
              <View style={styles.featText}>
                <Text style={[styles.featTitle, { color: palette.textPrimary }]}>{feat.title}</Text>
                <Text style={[styles.featDesc, { color: palette.textSecondary }]}>
                  {feat.description}
                </Text>
              </View>
            </View>
          ))}
        </View>

        <View
          style={[
            styles.noteBox,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Ionicons name="information-circle-outline" size={18} color={palette.textMuted} />
          <Text style={[styles.noteText, { color: palette.textMuted }]}>
            Faz 1 tamamlandıktan ve APK telefonda doğrulandıktan sonra bu modüller aynı reklamsız
            çevrimdışı veritabanı üzerine sırayla eklenecektir.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 40,
  },
  hero: {
    alignItems: 'center',
    marginBottom: 28,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 10,
  },
  badgeText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  title: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 24,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    maxWidth: 320,
  },
  list: {
    gap: 10,
    marginBottom: 20,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 15,
    borderRadius: 16,
    borderWidth: 1,
  },
  featIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featText: { flex: 1 },
  featTitle: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 15,
    marginBottom: 3,
  },
  featDesc: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 13,
    lineHeight: 18,
  },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  noteText: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 12,
    lineHeight: 18,
  },
});
