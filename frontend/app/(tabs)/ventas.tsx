import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/theme/theme';
import { useAppStore } from '../../src/store/store';
import { listSales, SaleListRow } from '../../src/db/queries';
import { Badge, Button, EmptyState, FAB, FilterChips, SearchBar } from '../../src/components/UI';
import { QuickSaleSheet } from '../../src/components/QuickSaleSheet';
import { formatCurrency, formatDate, paymentStatusLabel } from '../../src/utils/format';

type StatusFilter = 'all' | 'paid' | 'partial' | 'pending';

export default function Ventas() {
  const t = useTheme();
  const router = useRouter();
  const settings = useAppStore((s) => s.settings);
  const refreshTick = useAppStore((s) => s.refreshTick);
  const currency = settings?.currency ?? 'COP';

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [sales, setSales] = useState<SaleListRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [showQuickSale, setShowQuickSale] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const rows = await listSales({ search, status });
    setSales(rows);
    setLoading(false);
  }, [search, status]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load, refreshTick])
  );

  const totalAmount = sales.reduce((s, r) => s + r.total, 0);
  const totalPending = sales.reduce((s, r) => s + (r.total - r.paid_amount), 0);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.colors.background }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12, gap: 10 }}>
        <Text style={{ color: t.colors.text, fontSize: 26, fontWeight: '800' }}>Ventas</Text>
        <Button
          testID="quick-sale-btn-ventas"
          title="+ Venta rápida"
          onPress={() => setShowQuickSale(true)}
          icon="flash"
        />
        <SearchBar
          testID="sales-search"
          value={search}
          onChangeText={setSearch}
          placeholder="Buscar por cliente o producto"
        />
        <FilterChips
          testID="sales-status"
          value={status}
          onChange={(v) => setStatus(v as StatusFilter)}
          options={[
            { label: 'Todas', value: 'all' },
            { label: 'Pagadas', value: 'paid' },
            { label: 'Parciales', value: 'partial' },
            { label: 'Pendientes', value: 'pending' },
          ]}
        />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.colors.textMuted, fontSize: 11 }}>Total mostrado</Text>
            <Text style={{ color: t.colors.text, fontSize: 16, fontWeight: '700' }}>
              {formatCurrency(totalAmount, currency)}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.colors.textMuted, fontSize: 11 }}>Por cobrar</Text>
            <Text style={{ color: t.colors.warning, fontSize: 16, fontWeight: '700' }}>
              {formatCurrency(totalPending, currency)}
            </Text>
          </View>
        </View>
      </View>

      <FlatList
        data={sales}
        keyExtractor={(it) => String(it.id)}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100, gap: 10 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
        ListEmptyComponent={
          loading ? null : (
            <EmptyState
              testID="empty-sales"
              icon="receipt-outline"
              title="Todavía no tienes ventas"
              message="Registra tu primera venta para empezar a ver el historial."
              actionLabel="Nueva venta"
              onAction={() => router.push('/sale/new')}
            />
          )
        }
        renderItem={({ item }) => (
          <SaleListItem item={item} currency={currency} onPress={() => router.push(`/sale/${item.id}`)} />
        )}
      />

      <FAB testID="sales-fab" icon="add" onPress={() => router.push('/sale/new')} />

      <QuickSaleSheet
        visible={showQuickSale}
        onClose={() => setShowQuickSale(false)}
        onSaved={load}
      />
    </SafeAreaView>
  );
}

function SaleListItem({
  item,
  currency,
  onPress,
}: {
  item: SaleListRow;
  currency: string;
  onPress: () => void;
}) {
  const t = useTheme();
  const variant =
    item.payment_status === 'paid'
      ? 'success'
      : item.payment_status === 'partial'
      ? 'warning'
      : 'error';
  return (
    <TouchableOpacity
      testID={`sale-${item.id}`}
      onPress={onPress}
      activeOpacity={0.85}
      style={{
        backgroundColor: t.colors.surface,
        borderRadius: 16,
        padding: 14,
        borderWidth: 1,
        borderColor: t.colors.border,
        gap: 6,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ color: t.colors.text, fontSize: 16, fontWeight: '700', flex: 1 }} numberOfLines={1}>
          {item.customer_name ?? 'Venta sin cliente'}
        </Text>
        <Badge label={paymentStatusLabel(item.payment_status)} variant={variant as any} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>
          {formatDate(item.sale_date)} · {item.item_count} {item.item_count === 1 ? 'producto' : 'productos'}
        </Text>
        <Text style={{ color: t.colors.text, fontSize: 16, fontWeight: '800' }}>
          {formatCurrency(item.total, currency)}
        </Text>
      </View>
      {item.total - item.paid_amount > 0.01 ? (
        <Text style={{ color: t.colors.warning, fontSize: 12, fontWeight: '600' }}>
          Pendiente: {formatCurrency(item.total - item.paid_amount, currency)}
        </Text>
      ) : null}
    </TouchableOpacity>
  );
}
