import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, Alert, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/theme/theme';
import { useAppStore } from '../../src/store/store';
import {
  deleteProduct,
  getProduct,
  listSales,
  Product,
  SaleListRow,
  updateProduct,
} from '../../src/db/queries';
import { getProductStats } from '../../src/utils/calculations';
import { Button, Card, Input, ScreenHeader, SectionHeader, Badge } from '../../src/components/UI';
import { formatCurrency, formatDate } from '../../src/utils/format';

export default function ProductDetail() {
  const t = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const pid = Number(id);
  const settings = useAppStore((s) => s.settings);
  const triggerRefresh = useAppStore((s) => s.triggerRefresh);
  const refreshTick = useAppStore((s) => s.refreshTick);
  const currency = settings?.currency ?? 'COP';

  const [product, setProduct] = useState<Product | null>(null);
  const [stats, setStats] = useState({ totalSold: 0, revenue: 0, profit: 0 });
  const [recent, setRecent] = useState<SaleListRow[]>([]);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Partial<Product>>({});

  const load = useCallback(async () => {
    const p = await getProduct(pid);
    setProduct(p);
    if (p) setForm(p);
    setStats(await getProductStats(pid));
    setRecent(await listSales({ productId: pid, limit: 8 }));
  }, [pid]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load, refreshTick])
  );

  if (!product)
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: t.colors.background }}>
        <ScreenHeader title="Producto" onBack={() => router.back()} />
      </SafeAreaView>
    );

  const margin = product.price > 0 ? ((product.price - product.cost) / product.price) * 100 : 0;

  const onSave = async () => {
    if (!form.name?.trim()) {
      Alert.alert('Error', 'Nombre obligatorio');
      return;
    }
    if (!isFinite(form.price ?? NaN) || (form.price ?? -1) < 0) {
      Alert.alert('Error', 'Precio inválido');
      return;
    }
    await updateProduct(pid, form);
    setEditing(false);
    triggerRefresh();
    load();
  };

  const onDelete = () => {
    Alert.alert('Eliminar producto', '¿Eliminar este producto del catálogo?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          await deleteProduct(pid);
          triggerRefresh();
          router.back();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.colors.background }}>
      <ScreenHeader
        title={product.name}
        onBack={() => router.back()}
        rightAction={
          <TouchableOpacity testID="prod-edit-toggle" onPress={() => setEditing(!editing)}>
            <Ionicons name={editing ? 'close' : 'create-outline'} size={22} color={t.colors.primary} />
          </TouchableOpacity>
        }
      />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 100 }}>
          {editing ? (
            <Card>
              <View style={{ gap: 10 }}>
                <Input
                  label="Nombre"
                  value={form.name ?? ''}
                  onChangeText={(v) => setForm({ ...form, name: v })}
                  testID="edit-prod-name"
                />
                <Input
                  label="SKU"
                  value={form.sku ?? ''}
                  onChangeText={(v) => setForm({ ...form, sku: v })}
                />
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Input
                      label="Precio"
                      value={String(form.price ?? '')}
                      onChangeText={(v) => setForm({ ...form, price: parseFloat(v.replace(',', '.')) || 0 })}
                      keyboardType="numeric"
                      testID="edit-prod-price"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Input
                      label="Costo"
                      value={String(form.cost ?? '')}
                      onChangeText={(v) => setForm({ ...form, cost: parseFloat(v.replace(',', '.')) || 0 })}
                      keyboardType="numeric"
                    />
                  </View>
                </View>
                <Input
                  label="Stock"
                  value={String(form.stock ?? '')}
                  onChangeText={(v) => setForm({ ...form, stock: parseFloat(v.replace(',', '.')) || 0 })}
                  keyboardType="numeric"
                  testID="edit-prod-stock"
                />
                <Input
                  label="Notas"
                  value={form.notes ?? ''}
                  onChangeText={(v) => setForm({ ...form, notes: v })}
                  multiline
                />
                <TouchableOpacity
                  onPress={() => setForm({ ...form, active: form.active ? 0 : 1 })}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
                >
                  <Ionicons
                    name={form.active ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={form.active ? t.colors.primary : t.colors.textMuted}
                  />
                  <Text style={{ color: t.colors.text }}>Producto activo</Text>
                </TouchableOpacity>
                <Button title="Guardar" onPress={onSave} icon="checkmark" testID="edit-prod-save" />
                <Button title="Eliminar producto" onPress={onDelete} variant="danger" icon="trash" />
              </View>
            </Card>
          ) : (
            <>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Stat label="Precio" value={formatCurrency(product.price, currency)} />
                <Stat label="Costo" value={formatCurrency(product.cost, currency)} />
              </View>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Stat label="Stock" value={String(product.stock)} highlight={product.stock <= 0} />
                <Stat label="Margen" value={`${margin.toFixed(0)}%`} />
              </View>
              {product.notes ? (
                <Card>
                  <Text style={{ color: t.colors.textMuted, fontSize: 12, marginBottom: 4 }}>Notas</Text>
                  <Text style={{ color: t.colors.text }}>{product.notes}</Text>
                </Card>
              ) : null}
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Badge
                  label={product.active ? 'Activo' : 'Inactivo'}
                  variant={product.active ? 'success' : 'neutral'}
                />
                {product.stock <= 0 ? <Badge label="Sin stock" variant="warning" /> : null}
              </View>
            </>
          )}

          <SectionHeader title="Estadísticas" />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Stat label="Vendidos" value={String(stats.totalSold)} />
            <Stat label="Ingresos" value={formatCurrency(stats.revenue, currency)} />
          </View>
          <Stat full label="Utilidad estimada" value={formatCurrency(stats.profit, currency)} />

          <SectionHeader title={`Últimas ventas (${recent.length})`} />
          {recent.length === 0 ? (
            <Text style={{ color: t.colors.textMuted, padding: 8 }}>Sin ventas registradas.</Text>
          ) : (
            recent.map((s) => (
              <TouchableOpacity
                key={s.id}
                onPress={() => router.push(`/sale/${s.id}`)}
                style={{
                  backgroundColor: t.colors.surface,
                  padding: 12,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: t.colors.border,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ color: t.colors.text, fontWeight: '600' }}>
                    {s.customer_name ?? 'Sin cliente'}
                  </Text>
                  <Text style={{ color: t.colors.text, fontWeight: '700' }}>
                    {formatCurrency(s.total, currency)}
                  </Text>
                </View>
                <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>{formatDate(s.sale_date)}</Text>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Stat({ label, value, full, highlight }: { label: string; value: string; full?: boolean; highlight?: boolean }) {
  const t = useTheme();
  return (
    <View
      style={{
        flex: full ? undefined : 1,
        backgroundColor: t.colors.surface,
        borderRadius: 14,
        padding: 12,
        borderWidth: 1,
        borderColor: t.colors.border,
      }}
    >
      <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>{label}</Text>
      <Text
        style={{
          color: highlight ? t.colors.warning : t.colors.text,
          fontSize: 16,
          fontWeight: '800',
          marginTop: 4,
        }}
      >
        {value}
      </Text>
    </View>
  );
}
