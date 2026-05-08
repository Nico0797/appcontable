import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, Alert, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '../../src/theme/theme';
import { useAppStore } from '../../src/store/store';
import {
  convertOrderToSale,
  deleteOrder,
  getOrder,
  getOrderItems,
  Order,
  OrderItem,
  updateOrderStatus,
} from '../../src/db/queries';
import { Badge, Button, Card, FilterChips, ScreenHeader } from '../../src/components/UI';
import { formatCurrency, formatDate, orderStatusLabel } from '../../src/utils/format';

export default function OrderDetail() {
  const t = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const oid = Number(id);
  const settings = useAppStore((s) => s.settings);
  const triggerRefresh = useAppStore((s) => s.triggerRefresh);
  const refreshTick = useAppStore((s) => s.refreshTick);
  const currency = settings?.currency ?? 'COP';

  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<OrderItem[]>([]);

  const load = useCallback(async () => {
    setOrder(await getOrder(oid));
    setItems(await getOrderItems(oid));
  }, [oid]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load, refreshTick])
  );

  if (!order)
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: t.colors.background }}>
        <ScreenHeader title="Pedido" onBack={() => router.back()} />
      </SafeAreaView>
    );

  const variant =
    order.status === 'delivered'
      ? 'success'
      : order.status === 'cancelled'
      ? 'error'
      : order.status === 'preparing'
      ? 'info'
      : 'warning';

  const onChangeStatus = async (s: 'pending' | 'preparing' | 'delivered' | 'cancelled') => {
    if (order.converted_sale_id) {
      Alert.alert('Aviso', 'Este pedido ya fue convertido en venta. No se puede cambiar el estado.');
      return;
    }
    await updateOrderStatus(oid, s);
    triggerRefresh();
    load();
  };

  const onConvert = () => {
    if (order.converted_sale_id) {
      Alert.alert('Ya convertido', 'Este pedido ya fue convertido en una venta.');
      return;
    }
    Alert.alert(
      'Convertir en venta',
      'Se creará una venta real y se descontará el stock. ¿Continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Convertir',
          onPress: async () => {
            try {
              const saleId = await convertOrderToSale(oid);
              triggerRefresh();
              router.replace(`/sale/${saleId}`);
            } catch (e: any) {
              Alert.alert('Error', e?.message ?? 'No se pudo convertir');
            }
          },
        },
      ]
    );
  };

  const onDelete = () => {
    Alert.alert('Eliminar pedido', '¿Eliminar este pedido?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          await deleteOrder(oid);
          triggerRefresh();
          router.back();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.colors.background }}>
      <ScreenHeader title={`Pedido #${order.id}`} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 100 }}>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
            <Text style={{ flex: 1, color: t.colors.text, fontSize: 16, fontWeight: '700' }}>
              {order.customer_name_snapshot || 'Sin cliente'}
            </Text>
            <Badge label={orderStatusLabel(order.status)} variant={variant as any} />
          </View>
          <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>
            {formatDate(order.order_date)}
            {order.delivery_date ? ` · Entrega: ${formatDate(order.delivery_date)}` : ''}
          </Text>
          {order.converted_sale_id ? (
            <TouchableOpacity
              onPress={() => router.push(`/sale/${order.converted_sale_id}`)}
              style={{ marginTop: 8 }}
            >
              <Text style={{ color: t.colors.primary, fontWeight: '600' }}>
                Ver venta generada #{order.converted_sale_id}
              </Text>
            </TouchableOpacity>
          ) : null}
          {order.notes ? (
            <Text style={{ color: t.colors.textMuted, fontSize: 13, marginTop: 6 }}>
              {order.notes}
            </Text>
          ) : null}
        </Card>

        <Card>
          <Text style={{ color: t.colors.text, fontWeight: '700', marginBottom: 6 }}>Productos</Text>
          {items.map((it) => (
            <View
              key={it.id}
              style={{
                flexDirection: 'row',
                paddingVertical: 6,
                borderBottomWidth: 1,
                borderBottomColor: t.colors.border,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.colors.text, fontWeight: '600' }}>{it.product_name_snapshot}</Text>
                <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>
                  {it.quantity} × {formatCurrency(it.unit_price, currency)}
                </Text>
              </View>
              <Text style={{ color: t.colors.text, fontWeight: '700' }}>
                {formatCurrency(it.line_total, currency)}
              </Text>
            </View>
          ))}
          <View style={{ marginTop: 8, flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ color: t.colors.text, fontWeight: '800' }}>Total</Text>
            <Text style={{ color: t.colors.text, fontWeight: '800' }}>
              {formatCurrency(order.total, currency)}
            </Text>
          </View>
        </Card>

        <View style={{ gap: 6 }}>
          <Text style={{ color: t.colors.text, fontWeight: '600' }}>Cambiar estado</Text>
          <FilterChips
            value={order.status}
            onChange={(v) => onChangeStatus(v as any)}
            options={[
              { label: 'Pendiente', value: 'pending' },
              { label: 'Preparando', value: 'preparing' },
              { label: 'Entregado', value: 'delivered' },
              { label: 'Cancelado', value: 'cancelled' },
            ]}
          />
        </View>

        {order.status === 'delivered' && !order.converted_sale_id ? (
          <Button
            testID="convert-to-sale"
            title="Convertir en venta"
            onPress={onConvert}
            icon="cash"
            variant="success"
          />
        ) : null}
        {order.converted_sale_id ? (
          <Button title="Convertido en venta" onPress={() => {}} disabled icon="checkmark-done" />
        ) : null}
        <Button title="Eliminar pedido" onPress={onDelete} variant="danger" icon="trash" />
      </ScrollView>
    </SafeAreaView>
  );
}
