import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, StatusBar } from 'react-native';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { initDatabase } from '../src/db/database';
import { maybeSeedInitialData } from '../src/db/seeds';
import { useAppStore } from '../src/store/store';
import { ThemeContext, buildTheme, useSystemDark } from '../src/theme/theme';

function ThemedRoot({ children }: { children: React.ReactNode }) {
  const isDark = useSystemDark();
  const settings = useAppStore((s) => s.settings);
  const theme = buildTheme(isDark, settings?.primary_color);
  return (
    <ThemeContext.Provider value={theme}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>{children}</View>
    </ThemeContext.Provider>
  );
}

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadSettings = useAppStore((s) => s.loadSettings);

  useEffect(() => {
    (async () => {
      try {
        await initDatabase();
        await maybeSeedInitialData();
        await loadSettings();
        setReady(true);
      } catch (e: any) {
        setError(e?.message ?? 'Error inicializando la base de datos');
      }
    })();
  }, [loadSettings]);

  if (error) {
    return (
      <SafeAreaProvider>
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            padding: 24,
            backgroundColor: '#F8FAFC',
          }}
        >
          <Text style={{ color: '#DC2626', fontSize: 16, textAlign: 'center' }}>{error}</Text>
        </View>
      </SafeAreaProvider>
    );
  }

  if (!ready) {
    return (
      <SafeAreaProvider>
        <View
          testID="loading-root"
          style={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: '#F8FAFC',
          }}
        >
          <ActivityIndicator size="large" color="#2563EB" />
          <Text style={{ marginTop: 16, color: '#64748B' }}>Inicializando Mi Negocio Local…</Text>
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <ThemedRoot>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="sale/new" options={{ presentation: 'modal' }} />
          <Stack.Screen name="sale/[id]" />
          <Stack.Screen name="customer/new" options={{ presentation: 'modal' }} />
          <Stack.Screen name="customer/[id]" />
          <Stack.Screen name="product/new" options={{ presentation: 'modal' }} />
          <Stack.Screen name="product/[id]" />
          <Stack.Screen name="payment/[saleId]" options={{ presentation: 'modal' }} />
          <Stack.Screen name="expenses/index" />
          <Stack.Screen name="expenses/edit" options={{ presentation: 'modal' }} />
          <Stack.Screen name="orders/index" />
          <Stack.Screen name="orders/new" options={{ presentation: 'modal' }} />
          <Stack.Screen name="orders/[id]" />
          <Stack.Screen name="goals/index" />
          <Stack.Screen name="goals/new" options={{ presentation: 'modal' }} />
          <Stack.Screen name="settings/index" />
        </Stack>
      </ThemedRoot>
    </SafeAreaProvider>
  );
}
