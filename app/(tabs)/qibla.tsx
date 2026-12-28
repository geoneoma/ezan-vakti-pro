import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Accelerometer, Magnetometer } from 'expo-sensors';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { useAppStore } from '../../src/store/useAppStore';
import { useAppTheme } from '../../src/theme/useAppTheme';
import {
  KAABA_COORDS,
  MagneticCalibrationStatus,
  calculateDistanceToKaabaKm,
  calculateQiblaBearing,
  computeTiltCompensatedHeading,
  getMagneticCalibrationStatus,
  shortestAngleDelta,
  smoothAngle,
} from '../../src/utils/qiblaMath';

type QiblaViewMode = 'compass' | 'map';

const DIAL_SIZE = 276;

function buildQiblaMapHtml(lat: number, lng: number, bearing: number, isDark: boolean): string {
  const tileUrl = isDark
    ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
    : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
  const lineColor = isDark ? '#D4A853' : '#1B5E4B';
  const bg = isDark ? '#0D1318' : '#F7F5F0';

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: ${bg}; }
    .leaflet-control-attribution { font-size: 9px !important; opacity: 0.7; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    const user = [${lat}, ${lng}];
    const kaaba = [${KAABA_COORDS.latitude}, ${KAABA_COORDS.longitude}];
    const map = L.map('map', { zoomControl: true }).setView(user, 5);
    L.tileLayer('${tileUrl}', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(map);

    const userMarker = L.circleMarker(user, {
      radius: 8, color: '#2E8B6E', fillColor: '#2E8B6E', fillOpacity: 0.9, weight: 2
    }).addTo(map).bindPopup('Konumunuz');

    const kaabaMarker = L.circleMarker(kaaba, {
      radius: 9, color: '${lineColor}', fillColor: '${lineColor}', fillOpacity: 0.95, weight: 2
    }).addTo(map).bindPopup('Kâbe-i Muazzama');

    // Geodesic polyline points via spherical interpolation
    const toRad = d => d * Math.PI / 180;
    const toDeg = r => r * 180 / Math.PI;
    const lat1 = toRad(user[0]), lon1 = toRad(user[1]);
    const lat2 = toRad(kaaba[0]), lon2 = toRad(kaaba[1]);
    const d = 2 * Math.asin(Math.sqrt(
      Math.pow(Math.sin((lat2 - lat1) / 2), 2) +
      Math.cos(lat1) * Math.cos(lat2) * Math.pow(Math.sin((lon2 - lon1) / 2), 2)
    ));
    const pts = [];
    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const A = Math.sin((1 - f) * d) / Math.sin(d);
      const B = Math.sin(f * d) / Math.sin(d);
      const x = A * Math.cos(lat1) * Math.cos(lon1) + B * Math.cos(lat2) * Math.cos(lon2);
      const y = A * Math.cos(lat1) * Math.sin(lon1) + B * Math.cos(lat2) * Math.sin(lon2);
      const z = A * Math.sin(lat1) + B * Math.sin(lat2);
      pts.push([toDeg(Math.atan2(z, Math.sqrt(x*x + y*y))), toDeg(Math.atan2(y, x))]);
    }
    L.polyline(pts, { color: '${lineColor}', weight: 3.5, dashArray: '8, 6' }).addTo(map);
    map.fitBounds(L.latLngBounds([user, kaaba]), { padding: [42, 42] });
  </script>
</body>
</html>`;
}

export default function QiblaScreen() {
  const palette = useAppTheme();
  const activeLocation = useAppStore((s) => s.activeLocation);

  const [mode, setMode] = useState<QiblaViewMode>('compass');
  const [heading, setHeading] = useState(0);
  const [calibration, setCalibration] = useState<MagneticCalibrationStatus>('good');
  const [sensorAvailable, setSensorAvailable] = useState(true);

  const accelRef = useRef({ x: 0, y: 0, z: 9.8 });
  const headingRef = useRef(0);
  const alignedRef = useRef(false);

  const lat = activeLocation?.latitude ?? 41.0151;
  const lng = activeLocation?.longitude ?? 28.9795;

  const qiblaBearing = useMemo(() => calculateQiblaBearing(lat, lng), [lat, lng]);
  const distanceKm = useMemo(() => Math.round(calculateDistanceToKaabaKm(lat, lng)), [lat, lng]);

  const delta = useMemo(() => shortestAngleDelta(heading, qiblaBearing), [heading, qiblaBearing]);
  const isAligned = Math.abs(delta) <= 3;

  useEffect(() => {
    if (Platform.OS === 'web') {
      setSensorAvailable(false);
      return;
    }

    let mounted = true;
    let magSub: { remove: () => void } | null = null;
    let accSub: { remove: () => void } | null = null;

    Promise.all([Magnetometer.isAvailableAsync(), Accelerometer.isAvailableAsync()])
      .then(([magOk, accOk]) => {
        if (!mounted) return;
        if (!magOk) {
          setSensorAvailable(false);
          return;
        }

        if (accOk) {
          Accelerometer.setUpdateInterval(50);
          accSub = Accelerometer.addListener((data) => {
            accelRef.current = { x: data.x, y: data.y, z: data.z };
          });
        }

        Magnetometer.setUpdateInterval(50);
        magSub = Magnetometer.addListener((m) => {
          const cal = getMagneticCalibrationStatus(m.x, m.y, m.z);
          setCalibration(cal);

          const rawHeading = computeTiltCompensatedHeading(
            accelRef.current.x,
            accelRef.current.y,
            accelRef.current.z,
            m.x,
            m.y,
            m.z
          );
          const smoothed = smoothAngle(headingRef.current, rawHeading, 0.18);
          headingRef.current = smoothed;
          setHeading(smoothed);
        });
      })
      .catch(() => {
        if (mounted) setSensorAvailable(false);
      });

    return () => {
      mounted = false;
      magSub?.remove();
      accSub?.remove();
    };
  }, []);

  useEffect(() => {
    if (mode !== 'compass') return;
    if (isAligned && !alignedRef.current) {
      alignedRef.current = true;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else if (!isAligned && Math.abs(delta) > 6) {
      alignedRef.current = false;
    }
  }, [isAligned, delta, mode]);

  const mapHtml = useMemo(
    () => buildQiblaMapHtml(lat, lng, qiblaBearing, palette.mode === 'dark'),
    [lat, lng, qiblaBearing, palette.mode]
  );

  const handleOpenExternalMaps = () => {
    const url = `https://www.google.com/maps/dir/?api=1&origin=${lat},${lng}&destination=${KAABA_COORDS.latitude},${KAABA_COORDS.longitude}`;
    Linking.openURL(url).catch(() => {});
  };

  const turnHint = isAligned
    ? 'Kıble yönündesiniz'
    : delta > 0
    ? `${Math.round(Math.abs(delta))}° sağa dönün`
    : `${Math.round(Math.abs(delta))}° sola dönün`;

  const ringColor = isAligned ? palette.emerald : palette.border;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.background }]} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: palette.textPrimary }]}>Kıble Bulucu</Text>
          <Text style={[styles.sub, { color: palette.textMuted }]}>
            {activeLocation
              ? `${activeLocation.name}${activeLocation.district ? ` / ${activeLocation.district}` : ''}`
              : 'İstanbul / Fatih'}{' '}
            • {distanceKm.toLocaleString('tr-TR')} km
          </Text>
        </View>
      </View>

      {/* Mode Switch */}
      <View style={[styles.segmentWrap, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Pressable
          onPress={() => setMode('compass')}
          style={[
            styles.segmentBtn,
            mode === 'compass' ? { backgroundColor: palette.accent } : null,
          ]}
        >
          <Ionicons
            name="compass-outline"
            size={16}
            color={mode === 'compass' ? palette.accentText : palette.textSecondary}
          />
          <Text
            style={[
              styles.segmentText,
              { color: mode === 'compass' ? palette.accentText : palette.textSecondary },
            ]}
          >
            Pusula
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setMode('map')}
          style={[
            styles.segmentBtn,
            mode === 'map' ? { backgroundColor: palette.accent } : null,
          ]}
        >
          <Ionicons
            name="map-outline"
            size={16}
            color={mode === 'map' ? palette.accentText : palette.textSecondary}
          />
          <Text
            style={[
              styles.segmentText,
              { color: mode === 'map' ? palette.accentText : palette.textSecondary },
            ]}
          >
            Harita
          </Text>
        </Pressable>
      </View>

      {mode === 'compass' ? (
        <ScrollView contentContainerStyle={styles.compassScroll}>
          {/* Status Card */}
          <View
            style={[
              styles.statusCard,
              {
                backgroundColor: isAligned ? palette.emeraldSoft : palette.surface,
                borderColor: isAligned ? palette.emerald : palette.border,
              },
            ]}
          >
            <Ionicons
              name={isAligned ? 'checkmark-circle' : 'navigate-circle-outline'}
              size={22}
              color={isAligned ? palette.emerald : palette.accent}
            />
            <Text
              style={[
                styles.statusText,
                { color: isAligned ? palette.emerald : palette.textPrimary },
              ]}
            >
              {sensorAvailable ? turnHint : 'Manyetometre sensörü bulunamadı'}
            </Text>
          </View>

          {/* Rotating Compass Dial */}
          <View style={styles.dialContainer}>
            {/* Fixed Top Indicator Triangle */}
            <View
              style={[
                styles.topPointer,
                { borderBottomColor: isAligned ? palette.emerald : palette.accent },
              ]}
            />

            <View
              style={[
                styles.dialOuter,
                {
                  borderColor: ringColor,
                  backgroundColor: palette.surface,
                },
              ]}
            >
              {/* Rotating cardinals + Qibla needle */}
              <View
                style={[
                  styles.rotatingLayer,
                  { transform: [{ rotate: `${-heading}deg` }] },
                ]}
              >
                {/* Cardinal Letters */}
                <Text style={[styles.cardinalN, { color: palette.danger }]}>K</Text>
                <Text style={[styles.cardinalE, { color: palette.textMuted }]}>D</Text>
                <Text style={[styles.cardinalS, { color: palette.textMuted }]}>G</Text>
                <Text style={[styles.cardinalW, { color: palette.textMuted }]}>B</Text>

                {/* Tick rings */}
                <View style={[styles.innerRing, { borderColor: palette.border }]} />

                {/* Kaaba Needle rotated to qiblaBearing */}
                <View
                  style={[
                    styles.needleLayer,
                    { transform: [{ rotate: `${qiblaBearing}deg` }] },
                  ]}
                >
                  <View style={styles.kaabaBadgeWrap}>
                    <View
                      style={[
                        styles.kaabaIconBox,
                        { backgroundColor: isAligned ? palette.emerald : palette.accent },
                      ]}
                    >
                      <Ionicons
                        name="cube"
                        size={16}
                        color={isAligned ? '#FFFFFF' : palette.accentText}
                      />
                    </View>
                  </View>
                  <View
                    style={[
                      styles.needleArm,
                      { backgroundColor: isAligned ? palette.emerald : palette.accent },
                    ]}
                  />
                </View>
              </View>

              {/* Center Degree Readout */}
              <View
                style={[
                  styles.centerCap,
                  { backgroundColor: palette.background, borderColor: ringColor },
                ]}
              >
                <Text
                  style={[
                    styles.centerBearing,
                    { color: isAligned ? palette.emerald : palette.accent },
                  ]}
                >
                  {Math.round(qiblaBearing)}°
                </Text>
                <Text style={[styles.centerSub, { color: palette.textMuted }]}>KIBLE</Text>
              </View>
            </View>
          </View>

          {/* Metrics Row */}
          <View style={styles.metricsRow}>
            <View
              style={[
                styles.metricCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.metricLabel, { color: palette.textMuted }]}>KIBLE AÇISI</Text>
              <Text style={[styles.metricVal, { color: palette.accent }]}>
                {qiblaBearing.toFixed(1)}°
              </Text>
            </View>
            <View
              style={[
                styles.metricCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.metricLabel, { color: palette.textMuted }]}>CİHAZ YÖNÜ</Text>
              <Text style={[styles.metricVal, { color: palette.textPrimary }]}>
                {Math.round(heading)}°
              </Text>
            </View>
            <View
              style={[
                styles.metricCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.metricLabel, { color: palette.textMuted }]}>MESAFE</Text>
              <Text style={[styles.metricVal, { color: palette.emerald }]}>
                {distanceKm} km
              </Text>
            </View>
          </View>

          {/* Calibration Tip */}
          {calibration !== 'good' ? (
            <View
              style={[
                styles.calBox,
                { backgroundColor: palette.kerahatSoft, borderColor: palette.kerahat },
              ]}
            >
              <Ionicons name="sync-outline" size={18} color={palette.kerahat} />
              <Text style={[styles.calText, { color: palette.kerahat }]}>
                {calibration === 'interference'
                  ? 'Manyetik parazit algılandı. Metal eşyalardan uzaklaşıp telefonu 8 çizer gibi çevirin.'
                  : 'Düşük manyetik alan. Kalibrasyon için telefonu havada 8 çizer gibi sallayın.'}
              </Text>
            </View>
          ) : (
            <View
              style={[
                styles.calBox,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Ionicons name="information-circle-outline" size={18} color={palette.textMuted} />
              <Text style={[styles.calText, { color: palette.textSecondary }]}>
                Telefonu yere paralel tutun ve Kâbe simgesi üstteki işaretçiyle hizalanana kadar
                yavaşça dönün.
              </Text>
            </View>
          )}
        </ScrollView>
      ) : (
        <View style={styles.mapContainer}>
          <View style={[styles.mapWrap, { borderColor: palette.border }]}>
            <WebView
              originWhitelist={['*']}
              source={{ html: mapHtml }}
              style={styles.webView}
              javaScriptEnabled
              domStorageEnabled
            />
          </View>
          <Pressable
            onPress={handleOpenExternalMaps}
            style={[styles.mapsBtn, { backgroundColor: palette.emerald }]}
          >
            <Ionicons name="open-outline" size={18} color="#FFFFFF" />
            <Text style={styles.mapsBtnText}>Google Haritalar’da Aç</Text>
          </Pressable>
        </View>
      )}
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
  sub: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 12,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  segmentWrap: {
    flexDirection: 'row',
    marginHorizontal: 16,
    padding: 4,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 14,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
  },
  segmentText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
  },
  compassScroll: {
    paddingHorizontal: 16,
    paddingBottom: 30,
    alignItems: 'center',
  },
  statusCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 22,
  },
  statusText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  dialContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  topPointer: {
    width: 0,
    height: 0,
    borderLeftWidth: 10,
    borderRightWidth: 10,
    borderBottomWidth: 14,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    marginBottom: 8,
  },
  dialOuter: {
    width: DIAL_SIZE,
    height: DIAL_SIZE,
    borderRadius: DIAL_SIZE / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  rotatingLayer: {
    width: DIAL_SIZE,
    height: DIAL_SIZE,
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerRing: {
    width: DIAL_SIZE - 56,
    height: DIAL_SIZE - 56,
    borderRadius: (DIAL_SIZE - 56) / 2,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  cardinalN: {
    position: 'absolute',
    top: 10,
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 15,
  },
  cardinalS: {
    position: 'absolute',
    bottom: 10,
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
  },
  cardinalE: {
    position: 'absolute',
    right: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
  },
  cardinalW: {
    position: 'absolute',
    left: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
  },
  needleLayer: {
    position: 'absolute',
    width: DIAL_SIZE,
    height: DIAL_SIZE,
    alignItems: 'center',
  },
  kaabaBadgeWrap: {
    marginTop: 22,
    alignItems: 'center',
  },
  kaabaIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  needleArm: {
    width: 4,
    height: DIAL_SIZE / 2 - 58,
    borderRadius: 2,
    marginTop: 4,
  },
  centerCap: {
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerBearing: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 20,
    fontVariant: ['tabular-nums'],
  },
  centerSub: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9,
    letterSpacing: 1,
  },
  metricsRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  metricCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  metricLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9,
    letterSpacing: 0.7,
    marginBottom: 3,
  },
  metricVal: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  calBox: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  calText: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 12,
    lineHeight: 17,
  },
  mapContainer: {
    flex: 1,
    paddingHorizontal: 16,
    paddingBottom: 18,
  },
  mapWrap: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 12,
  },
  webView: {
    flex: 1,
  },
  mapsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 14,
  },
  mapsBtnText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
    color: '#FFFFFF',
  },
});
