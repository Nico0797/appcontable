import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { useTheme } from '../../src/theme/theme';
import { useAppStore } from '../../src/store/store';
import { listOrders, Order } from '../../src/db/queries';
import { Badge, EmptyState, FAB, FilterChips, ScreenHeader } from '../../src/components/UI';
import { formatCurrency, formatDate, orderStatusLabel } from '../../src/utils/format';

export default function OrdersScreen() {
  const t = useTheme();
  const router = useRouter();
  const settings = useAppStore((s) => s.settings);
  const refreshTick = useAppStore((s) => s.refreshTick);
  const currency = settings?.currency ?? 'COP';

  const [status, setStatus] = useState<string>('all');
  const [rows, setRows] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setRows(await listOrders(status));
    setLoading(false);
  }, [status]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load, refreshTick])
  );

  const variantOf = (s: string) =>
    s === 'delivered' ? 'success' : s === 'cancelled' ? 'error' : s === 'preparing' ? 'info' : 'warning';

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.colors.background }}>
      <ScreenHeader title="Pedidos" onBack={() => router.back()} />
      <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
        <FilterChips
          value={status}
          onChange={(v) => setStatus(v as string)}
          options={[
            { label: 'Todos', value: 'all' },
            { label: 'Pendiente', value: 'pending' },
            { label: 'Preparando', value: 'preparing' },
            { label: 'Entregado', value: 'delivered' },
            { label: 'Cancelado', value: 'cancelled' },
          ]}
        />
      </View>
      <FlatList
        data={rows}
        keyExtractor={(it) => String(it.id)}
        contentContainerStyle={{ padding: 16, paddingBottom: 100, gap: 10 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
        ListEmptyComponent={
          loading ? null : (
            <EmptyState
              icon="clipboard-outline"
              title="Sin pedidos"
              message="Crea tu primer pedido y conviértelo en venta cuando esté entregado."
              actionLabel="Nuevo pedido"
              onAction={() => router.push('/orders/new')}
            />
          )
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            testID={`order-${item.id}`}
            onPress={() => router.push(`/orders/${item.id}`)}
            style={{
              backgroundColor: t.colors.surface,
              padding: 14,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: t.colors.border,
              gap: 6,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ flex: 1, color: t.colors.text, fontWeight: '700' }} numberOfLines={1}>
                {item.customer_name_snapshot || 'Pedido sin cliente'}
              </Text>
              <Badge label={orderStatusLabel(item.status)} variant={variantOf(item.status) as any} />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>{formatDate(item.order_date)}</Text>
              <Text style={{ color: t.colors.text, fontWeight: '700' }}>
                {formatCurrency(item.total, currency)}
              </Text>
            </View>
          </TouchableOpacity>
        )}
      />
      <FAB testID="orders-fab" onPress={() => router.push('/orders/new')} />
    </SafeAreaView>
  );
}
