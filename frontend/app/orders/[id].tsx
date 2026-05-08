import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, Alert, TouchableOpacity, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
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
import { Badge, Button, Card, FilterChips, Input, ScreenHeader } from '../../src/components/UI';
import { formatCurrency, formatDate, orderStatusLabel } from '../../src/utils/format';

type PayState = 'paid' | 'partial' | 'pending';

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
  const [showConvert, setShowConvert] = useState(false);
  const [payState, setPayState] = useState<PayState>('paid');
  const [paidAmount, setPaidAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [converting, setConverting] = useState(false);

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
    if (!order) return;
    if (order.converted_sale_id) {
      Alert.alert('Ya convertido', 'Este pedido ya fue convertido en una venta.');
      return;
    }
    if (order.status === 'cancelled') {
      Alert.alert('No permitido', 'No se puede convertir un pedido cancelado.');
      return;
    }
    if (order.status === 'pending') {
      Alert.alert(
        'Marcar como entregado',
        'El pedido está pendiente. ¿Marcarlo como entregado y convertir en venta?',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Continuar', onPress: () => setShowConvert(true) },
        ]
      );
      return;
    }
    setShowConvert(true);
  };

  const doConvert = async () => {
    if (!order) return;
    const total = order.total;
    const paid =
      payState === 'paid'
        ? total
        : payState === 'pending'
        ? 0
        : parseFloat(paidAmount.replace(',', '.')) || 0;
    if (paid > total + 0.001) {
      Alert.alert('Error', 'El monto pagado no puede ser mayor al total');
      return;
    }
    if (payState !== 'paid' && !order.customer_id) {
      Alert.alert(
        'Falta cliente',
        'Selecciona un cliente para guardar ventas pendientes o parciales. Asigna un cliente al pedido antes de convertir.'
      );
      return;
    }
    setConverting(true);
    try {
      const saleId = await convertOrderToSale(oid, {
        paid_amount: paid,
        payment_method: paymentMethod,
      });
      setShowConvert(false);
      triggerRefresh();
      router.replace(`/sale/${saleId}`);
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'No se pudo convertir');
    } finally {
      setConverting(false);
    }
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
        {order.status === 'preparing' && !order.converted_sale_id ? (
          <Button
            testID="convert-prep-to-sale"
            title="Convertir en venta"
            onPress={onConvert}
            icon="cash"
            variant="success"
          />
        ) : null}
        {order.status === 'pending' && !order.converted_sale_id ? (
          <Button
            testID="convert-pending-to-sale"
            title="Entregar y convertir en venta"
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

      {/* Conversion modal */}
      <Modal
        visible={showConvert}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowConvert(false)}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: t.colors.background }} testID="convert-modal">
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              padding: 14,
              borderBottomWidth: 1,
              borderBottomColor: t.colors.border,
            }}
          >
            <Text style={{ flex: 1, color: t.colors.text, fontSize: 20, fontWeight: '800' }}>
              Convertir en venta
            </Text>
            <TouchableOpacity onPress={() => setShowConvert(false)}>
              <Ionicons name="close" size={26} color={t.colors.text} />
            </TouchableOpacity>
          </View>
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView contentContainerStyle={{ padding: 14, gap: 12, paddingBottom: 30 }}>
              <Card>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ color: t.colors.textMuted }}>Total a cobrar</Text>
                  <Text style={{ color: t.colors.text, fontSize: 22, fontWeight: '800' }}>
                    {formatCurrency(order.total, currency)}
                  </Text>
                </View>
                <Text style={{ color: t.colors.textMuted, fontSize: 12, marginTop: 4 }}>
                  Se descontará el stock y se creará la venta.
                </Text>
              </Card>

              <View style={{ gap: 6 }}>
                <Text style={{ color: t.colors.text, fontWeight: '600' }}>Estado del pago</Text>
                <FilterChips
                  value={payState}
                  onChange={(v) => setPayState(v as PayState)}
                  options={[
                    { label: 'Pagada', value: 'paid' },
                    { label: 'Parcial', value: 'partial' },
                    { label: 'Pendiente', value: 'pending' },
                  ]}
                />
              </View>

              {payState === 'partial' ? (
                <Input
                  testID="convert-paid"
                  label="Monto pagado"
                  value={paidAmount}
                  onChangeText={setPaidAmount}
                  keyboardType="numeric"
                  rightIcon="cash"
                  onRightIconPress={() => setPaidAmount(String(order.total))}
                />
              ) : null}

              {payState !== 'pending' ? (
                <View style={{ gap: 6 }}>
                  <Text style={{ color: t.colors.text, fontWeight: '600' }}>Método</Text>
                  <FilterChips
                    value={paymentMethod}
                    onChange={(v) => setPaymentMethod(v as string)}
                    options={[
                      { label: 'Efectivo', value: 'cash' },
                      { label: 'Transferencia', value: 'transfer' },
                      { label: 'Tarjeta', value: 'card' },
                      { label: 'Otro', value: 'other' },
                    ]}
                  />
                </View>
              ) : null}

              {payState !== 'paid' && !order.customer_id ? (
                <Text style={{ color: t.colors.error, fontSize: 12 }}>
                  ⚠ Este pedido no tiene cliente. Asigna un cliente al pedido antes de convertir con saldo
                  pendiente.
                </Text>
              ) : null}

              <Button
                testID="confirm-convert"
                title="Confirmar conversión"
                onPress={doConvert}
                loading={converting}
                icon="checkmark-circle"
                size="lg"
                variant="success"
              />
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}
