import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/theme/theme';
import { useAppStore } from '../../src/store/store';
import { Customer, getCustomerBalance, listCustomers } from '../../src/db/queries';
import { Badge, EmptyState, FAB, SearchBar } from '../../src/components/UI';
import { formatCurrency } from '../../src/utils/format';

interface CustomerRow extends Customer {
  balance: number;
}

export default function Clientes() {
  const t = useTheme();
  const router = useRouter();
  const settings = useAppStore((s) => s.settings);
  const refreshTick = useAppStore((s) => s.refreshTick);
  const currency = settings?.currency ?? 'COP';
  const [search, setSearch] = useState('');
  const [rows, setRows] = useState<CustomerRow[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const list = await listCustomers(search);
    const withBalance = await Promise.all(
      list.map(async (c) => ({ ...c, balance: await getCustomerBalance(c.id) }))
    );
    setRows(withBalance);
    setLoading(false);
  }, [search]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load, refreshTick])
  );

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.colors.background }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12, gap: 10 }}>
        <Text style={{ color: t.colors.text, fontSize: 26, fontWeight: '800' }}>Clientes</Text>
        <SearchBar
          testID="customers-search"
          value={search}
          onChangeText={setSearch}
          placeholder="Buscar por nombre o teléfono"
        />
      </View>
      <FlatList
        data={rows}
        keyExtractor={(it) => String(it.id)}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100, gap: 10 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
        ListEmptyComponent={
          loading ? null : (
            <EmptyState
              testID="empty-customers"
              icon="people-outline"
              title={search ? 'No hay clientes con esta búsqueda' : 'Aún no tienes clientes'}
              message={
                search ? 'Prueba con otro nombre o número.' : 'Crea tu primer cliente para gestionar sus compras.'
              }
              actionLabel="Nuevo cliente"
              onAction={() => router.push('/customer/new')}
            />
          )
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            testID={`customer-${item.id}`}
            onPress={() => router.push(`/customer/${item.id}`)}
            activeOpacity={0.85}
            style={{
              backgroundColor: t.colors.surface,
              borderRadius: 16,
              padding: 14,
              borderWidth: 1,
              borderColor: t.colors.border,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              opacity: item.active ? 1 : 0.6,
            }}
          >
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: t.colors.primary + '22',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ color: t.colors.primary, fontWeight: '800', fontSize: 16 }}>
                {item.name.slice(0, 1).toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.colors.text, fontWeight: '700', fontSize: 16 }} numberOfLines={1}>
                {item.name}
              </Text>
              {item.phone ? (
                <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>{item.phone}</Text>
              ) : (
                <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>Sin teléfono</Text>
              )}
            </View>
            <View style={{ alignItems: 'flex-end', gap: 4 }}>
              {item.balance > 0.01 ? (
                <>
                  <Badge label="Debe" variant="warning" />
                  <Text style={{ color: t.colors.warning, fontWeight: '700', fontSize: 13 }}>
                    {formatCurrency(item.balance, currency)}
                  </Text>
                </>
              ) : (
                <Badge label="Al día" variant="success" />
              )}
            </View>
          </TouchableOpacity>
        )}
      />
      <FAB testID="customers-fab" icon="add" onPress={() => router.push('/customer/new')} />
    </SafeAreaView>
  );
}
