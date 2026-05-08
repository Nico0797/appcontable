import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { useTheme } from '../../src/theme/theme';
import { useAppStore } from '../../src/store/store';
import { listProducts, Product } from '../../src/db/queries';
import { Badge, EmptyState, FAB, SearchBar } from '../../src/components/UI';
import { formatCurrency } from '../../src/utils/format';
import { getBusinessKindConfig } from '../../src/utils/businessKind';

export default function Productos() {
  const t = useTheme();
  const router = useRouter();
  const settings = useAppStore((s) => s.settings);
  const refreshTick = useAppStore((s) => s.refreshTick);
  const currency = settings?.currency ?? 'COP';
  const kindCfg = getBusinessKindConfig(settings?.business_type);
  const [search, setSearch] = useState('');
  const [rows, setRows] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setRows(await listProducts(search));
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
        <Text style={{ color: t.colors.text, fontSize: 26, fontWeight: '800' }}>{kindCfg.productPlural}</Text>
        <SearchBar
          testID="products-search"
          value={search}
          onChangeText={setSearch}
          placeholder={`Buscar ${kindCfg.productSingular.toLowerCase()}`}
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
              testID="empty-products"
              icon="cube-outline"
              title={search ? `No hay ${kindCfg.productPlural.toLowerCase()} con esta búsqueda` : `Aún no tienes ${kindCfg.productPlural.toLowerCase()}`}
              message={
                search
                  ? 'Prueba con otro término.'
                  : `Crea tu catálogo para comenzar a registrar ventas más rápido.`
              }
              actionLabel={kindCfg.newProductLabel}
              onAction={() => router.push('/product/new')}
            />
          )
        }
        renderItem={({ item }) => {
          const margin = item.price > 0 ? ((item.price - item.cost) / item.price) * 100 : 0;
          const lowStock = item.stock <= 0;
          return (
            <TouchableOpacity
              testID={`product-${item.id}`}
              onPress={() => router.push(`/product/${item.id}`)}
              activeOpacity={0.85}
              style={{
                backgroundColor: t.colors.surface,
                borderRadius: 16,
                padding: 14,
                borderWidth: 1,
                borderColor: t.colors.border,
                gap: 6,
                opacity: item.active ? 1 : 0.6,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text
                  style={{ flex: 1, color: t.colors.text, fontSize: 16, fontWeight: '700' }}
                  numberOfLines={1}
                >
                  {item.name}
                </Text>
                {!item.active ? <Badge label="Inactivo" /> : null}
              </View>
              <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>
                {item.sku ? `SKU: ${item.sku} · ` : ''}Margen: {margin.toFixed(0)}%
              </Text>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
                <Text style={{ color: t.colors.text, fontSize: 16, fontWeight: '800' }}>
                  {formatCurrency(item.price, currency)}
                </Text>
                {kindCfg.showStock ? (
                  <Badge
                    label={lowStock ? 'Sin stock' : `${item.stock} en stock`}
                    variant={lowStock ? 'warning' : 'info'}
                  />
                ) : null}
              </View>
            </TouchableOpacity>
          );
        }}
      />
      <FAB testID="products-fab" icon="add" onPress={() => router.push('/product/new')} />
    </SafeAreaView>
  );
}
