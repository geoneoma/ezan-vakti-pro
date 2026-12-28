import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAppStore } from '../src/store/useAppStore';
import { useAppTheme } from '../src/theme/useAppTheme';

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });

  const initialized = useAppStore((s) => s.initialized);
  const bootstrap = useAppStore((s) => s.bootstrap);
  const palette = useAppTheme();

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  if (!fontsLoaded || !initialized) {
    return (
      <View style={[styles.splash, { backgroundColor: palette.background }]}>
        <StatusBar style={palette.statusBarStyle} />
        <ActivityIndicator size="large" color={palette.accent} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style={palette.statusBarStyle} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: palette.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="imsakiye"
          options={{
            headerShown: true,
            title: 'Aylık İmsakiye',
            headerStyle: { backgroundColor: palette.surface },
            headerTintColor: palette.textPrimary,
            headerShadowVisible: false,
            headerTitleStyle: {
              fontFamily: 'PlusJakartaSans_700Bold',
              fontSize: 17,
            },
          }}
        />
        <Stack.Screen
          name="calendar"
          options={{
            headerShown: true,
            title: 'Ramazan & Dini Günler',
            headerStyle: { backgroundColor: palette.surface },
            headerTintColor: palette.textPrimary,
            headerShadowVisible: false,
            headerTitleStyle: {
              fontFamily: 'PlusJakartaSans_700Bold',
              fontSize: 17,
            },
          }}
        />
        <Stack.Screen
          name="quran/index"
          options={{
            headerShown: true,
            title: "Kur'an-ı Kerim",
            headerStyle: { backgroundColor: palette.surface },
            headerTintColor: palette.textPrimary,
            headerShadowVisible: false,
            headerTitleStyle: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 17 },
          }}
        />
        <Stack.Screen
          name="quran/[surah]"
          options={{
            headerShown: true,
            title: 'Sure Okuma',
            headerStyle: { backgroundColor: palette.surface },
            headerTintColor: palette.textPrimary,
            headerShadowVisible: false,
            headerTitleStyle: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 17 },
          }}
        />
        <Stack.Screen
          name="esmaul-husna"
          options={{
            headerShown: true,
            title: 'Esmaül Hüsna',
            headerStyle: { backgroundColor: palette.surface },
            headerTintColor: palette.textPrimary,
            headerShadowVisible: false,
            headerTitleStyle: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 17 },
          }}
        />
        <Stack.Screen
          name="duas"
          options={{
            headerShown: true,
            title: 'Namaz Duaları & Sureler',
            headerStyle: { backgroundColor: palette.surface },
            headerTintColor: palette.textPrimary,
            headerShadowVisible: false,
            headerTitleStyle: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 17 },
          }}
        />
        <Stack.Screen
          name="zakat"
          options={{
            headerShown: true,
            title: 'Zekat & Fitre Hesaplayıcı',
            headerStyle: { backgroundColor: palette.surface },
            headerTintColor: palette.textPrimary,
            headerShadowVisible: false,
            headerTitleStyle: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 17 },
          }}
        />
        <Stack.Screen
          name="mosques"
          options={{
            headerShown: true,
            title: 'Yakın Camiler',
            headerStyle: { backgroundColor: palette.surface },
            headerTintColor: palette.textPrimary,
            headerShadowVisible: false,
            headerTitleStyle: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 17 },
          }}
        />
      </Stack>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
