import React from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/theme/theme';

interface Item {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  href: string;
  color: string;
  testID: string;
}

export default function Mas() {
  const t = useTheme();
  const router = useRouter();

  const items: Item[] = [
    {
      icon: 'wallet',
      title: 'Gastos',
      subtitle: 'Registra y analiza los gastos de tu negocio',
      href: '/expenses',
      color: t.colors.error,
      testID: 'menu-expenses',
    },
    {
      icon: 'clipboard',
      title: 'Pedidos',
      subtitle: 'Pendientes, preparando, entregados o cancelados',
      href: '/orders',
      color: t.colors.warning,
      testID: 'menu-orders',
    },
    {
      icon: 'flag',
      title: 'Metas de ventas',
      subtitle: 'Define objetivos y mide tu progreso',
      href: '/goals',
      color: t.colors.info,
      testID: 'menu-goals',
    },
    {
      icon: 'settings',
      title: 'Configuración',
      subtitle: 'Negocio, moneda, color y respaldos',
      href: '/settings',
      color: t.colors.primary,
      testID: 'menu-settings',
    },
  ];

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.colors.background }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 80, gap: 12 }}>
        <Text style={{ color: t.colors.text, fontSize: 26, fontWeight: '800', marginBottom: 8 }}>
          Más
        </Text>
        {items.map((it) => (
          <TouchableOpacity
            key={it.href}
            testID={it.testID}
            onPress={() => router.push(it.href as any)}
            activeOpacity={0.85}
            style={{
              backgroundColor: t.colors.surface,
              borderRadius: 16,
              padding: 16,
              borderWidth: 1,
              borderColor: t.colors.border,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 14,
            }}
          >
            <View
              style={{
                width: 46,
                height: 46,
                borderRadius: 14,
                backgroundColor: it.color + '22',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name={it.icon} size={22} color={it.color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.colors.text, fontSize: 16, fontWeight: '700' }}>{it.title}</Text>
              <Text style={{ color: t.colors.textMuted, fontSize: 12, marginTop: 2 }}>
                {it.subtitle}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={t.colors.textMuted} />
          </TouchableOpacity>
        ))}

        <View style={{ marginTop: 24, alignItems: 'center', gap: 4 }}>
          <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>Mi Negocio Local</Text>
          <Text style={{ color: t.colors.textMuted, fontSize: 11 }}>
            App offline · Datos locales · v1.0
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
