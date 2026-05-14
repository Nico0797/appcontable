import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/theme/theme';
import { useAppStore } from '../../src/store/store';
import { Button, Card, Input, ScreenHeader, FilterChips, Badge } from '../../src/components/UI';
import { CustomerPicker, ProductPicker } from '../../src/components/Pickers';
import { createSale, Customer, NewSaleItemInput, Product } from '../../src/db/queries';
import { formatCurrency } from '../../src/utils/format';

interface DraftItem extends NewSaleItemInput {
  key: string;
  stock: number;
}

export default function NewSale() {
  const t = useTheme();
  const router = useRouter();
  const settings = useAppStore((s) => s.settings);
  const triggerRefresh = useAppStore((s) => s.triggerRefresh);
  const currency = settings?.currency ?? 'COP';

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [items, setItems] = useState<DraftItem[]>([]);
  const [discount, setDiscount] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paid, setPaid] = useState('');
  const [notes, setNotes] = useState('');
  const [showCustPicker, setShowCustPicker] = useState(false);
  const [showProdPicker, setShowProdPicker] = useState(false);
  const [saving, setSaving] = useState(false);

  const subtotal = items.reduce((s, it) => s + it.unit_price * it.quantity, 0);
  const discountN = Math.max(0, parseFloat(discount.replace(',', '.')) || 0);
  const total = Math.max(0, subtotal - discountN);
  const profit = items.reduce((s, it) => s + (it.unit_price - it.unit_cost) * it.quantity, 0);
  const paidN = parseFloat(paid.replace(',', '.')) || 0;
  const status = paidN <= 0 ? 'pending' : paidN >= total - 0.001 ? 'paid' : 'partial';

  const onAddProduct = (p: Product) => {
    setItems([
      ...items,
      {
        key: `${p.id}-${Date.now()}-${Math.random()}`,
        product_id: p.id,
        product_name_snapshot: p.name,
        quantity: 1,
        unit_price: p.price,
        unit_cost: p.cost,
        stock: p.stock,
      },
    ]);
  };

  const updateItem = (key: string, patch: Partial<DraftItem>) => {
    setItems(items.map((it) => (it.key === key ? { ...it, ...patch } : it)));
  };

  const removeItem = (key: string) => {
    setItems(items.filter((it) => it.key !== key));
  };

  const onSave = async () => {
    if (items.length === 0) {
      Alert.alert('Falta información', 'Agrega al menos un producto a la venta');
      return;
    }
    if (items.some((it) => it.quantity <= 0)) {
      Alert.alert('Cantidad inválida', 'Las cantidades deben ser mayores a cero');
      return;
    }
    if (paidN > total + 0.001) {
      Alert.alert('Monto inválido', 'El monto pagado no puede ser mayor al total');
      return;
    }
    if (paidN < total - 0.001 && !customer) {
      Alert.alert(
        'Falta cliente',
        'Selecciona un cliente para guardar ventas pendientes o parciales.'
      );
      return;
    }
    const lowStock = items.find((it) => it.product_id != null && it.quantity > it.stock);
    if (lowStock) {
      const proceed = await new Promise<boolean>((resolve) => {
        Alert.alert(
          'Stock insuficiente',
          `${lowStock.product_name_snapshot} tiene stock ${lowStock.stock}. ¿Continuar de todos modos?`,
          [
            { text: 'Cancelar', style: 'cancel', onPress: () => resolve(false) },
            { text: 'Continuar', onPress: () => resolve(true) },
          ]
        );
      });
      if (!proceed) return;
    }
    setSaving(true);
    try {
      await createSale({
        sale_date: new Date().toISOString(),
        customer_id: customer?.id ?? null,
        discount: discountN,
        payment_method: paymentMethod,
        paid_amount: Math.min(paidN, total),
        notes: notes.trim(),
        items: items.map((it) => ({
          product_id: it.product_id,
          product_name_snapshot: it.product_name_snapshot,
          quantity: it.quantity,
          unit_price: it.unit_price,
          unit_cost: it.unit_cost,
        })),
      });
      triggerRefresh();
      router.back();
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'No se pudo crear la venta');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.colors.background }}>
      <ScreenHeader title="Nueva venta" onBack={() => router.back()} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 120 }}>
          {/* Customer */}
          <TouchableOpacity
            testID="select-customer"
            onPress={() => setShowCustPicker(true)}
            style={{
              padding: 14,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: t.colors.border,
              backgroundColor: t.colors.surface,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <Ionicons name="person" size={20} color={t.colors.textMuted} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>Cliente</Text>
              <Text style={{ color: t.colors.text, fontWeight: '600' }}>
                {customer ? customer.name : 'Sin cliente'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={t.colors.textMuted} />
          </TouchableOpacity>

          {/* Items */}
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
              <Text style={{ flex: 1, color: t.colors.text, fontWeight: '700' }}>Productos</Text>
              <TouchableOpacity
                testID="add-product"
                onPress={() => setShowProdPicker(true)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  backgroundColor: t.colors.primary + '22',
                  borderRadius: 999,
                }}
              >
                <Ionicons name="add" size={16} color={t.colors.primary} />
                <Text style={{ color: t.colors.primary, fontWeight: '700', fontSize: 13 }}>Agregar</Text>
              </TouchableOpacity>
            </View>
            {items.length === 0 ? (
              <Text style={{ color: t.colors.textMuted, padding: 8, textAlign: 'center' }}>
                Agrega productos para esta venta
              </Text>
            ) : (
              <View style={{ gap: 10 }}>
                {items.map((it) => {
                  const overStock = it.product_id != null && it.quantity > it.stock;
                  return (
                    <View
                      key={it.key}
                      style={{
                        backgroundColor: t.colors.surfaceAlt,
                        borderRadius: 12,
                        padding: 10,
                        gap: 6,
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Text
                          style={{ flex: 1, color: t.colors.text, fontWeight: '600' }}
                          numberOfLines={1}
                        >
                          {it.product_name_snapshot}
                        </Text>
                        <TouchableOpacity onPress={() => removeItem(it.key)} testID={`remove-${it.key}`}>
                          <Ionicons name="trash" size={18} color={t.colors.error} />
                        </TouchableOpacity>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: t.colors.textMuted, fontSize: 11 }}>Cantidad</Text>
                          <View
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              backgroundColor: t.colors.surface,
                              borderRadius: 10,
                              borderWidth: 1,
                              borderColor: t.colors.border,
                              marginTop: 2,
                            }}
                          >
                            <TouchableOpacity
                              onPress={() =>
                                updateItem(it.key, { quantity: Math.max(0.01, it.quantity - 1) })
                              }
                              style={{ paddingHorizontal: 10, paddingVertical: 8 }}
                            >
                              <Ionicons name="remove" size={16} color={t.colors.text} />
                            </TouchableOpacity>
                            <Text style={{ flex: 1, textAlign: 'center', color: t.colors.text, fontWeight: '700' }}>
                              {it.quantity}
                            </Text>
                            <TouchableOpacity
                              onPress={() => updateItem(it.key, { quantity: it.quantity + 1 })}
                              style={{ paddingHorizontal: 10, paddingVertical: 8 }}
                            >
                              <Ionicons name="add" size={16} color={t.colors.text} />
                            </TouchableOpacity>
                          </View>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: t.colors.textMuted, fontSize: 11 }}>Precio unit.</Text>
                          <Input
                            value={String(it.unit_price)}
                            onChangeText={(v) =>
                              updateItem(it.key, {
                                unit_price: parseFloat(v.replace(',', '.')) || 0,
                              })
                            }
                            keyboardType="numeric"
                          />
                        </View>
                      </View>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>Subtotal</Text>
                        <Text style={{ color: t.colors.text, fontWeight: '700' }}>
                          {formatCurrency(it.unit_price * it.quantity, currency)}
                        </Text>
                      </View>
                      {overStock ? <Badge label={`Excede stock (${it.stock})`} variant="warning" /> : null}
                    </View>
                  );
                })}
              </View>
            )}
          </Card>

          {/* Discount + payment */}
          <Input
            testID="sale-discount"
            label="Descuento"
            value={discount}
            onChangeText={setDiscount}
            keyboardType="numeric"
          />

          <View style={{ gap: 6 }}>
            <Text style={{ color: t.colors.text, fontWeight: '600' }}>Método de pago</Text>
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

          <Input
            testID="sale-paid"
            label="Monto pagado"
            value={paid}
            onChangeText={setPaid}
            placeholder="0"
            keyboardType="numeric"
            rightIcon="cash"
            onRightIconPress={() => setPaid(String(total))}
          />

          <Input
            testID="sale-notes"
            label="Notas"
            value={notes}
            onChangeText={setNotes}
            multiline
          />

          <Card>
            <Row label="Subtotal" value={formatCurrency(subtotal, currency)} />
            <Row label="Descuento" value={`- ${formatCurrency(discountN, currency)}`} />
            <View style={{ height: 1, backgroundColor: t.colors.border, marginVertical: 6 }} />
            <Row label="Total" value={formatCurrency(total, currency)} bold />
            <Row label="Utilidad estimada" value={formatCurrency(profit, currency)} muted />
            <Row
              label="Estado"
              value={status === 'paid' ? 'Pagada' : status === 'partial' ? 'Parcial' : 'Pendiente'}
              muted
            />
          </Card>

          <Button
            testID="save-sale"
            title="Registrar venta"
            onPress={onSave}
            loading={saving}
            icon="checkmark-circle"
            size="lg"
          />
        </ScrollView>
      </KeyboardAvoidingView>

      <CustomerPicker
        visible={showCustPicker}
        onClose={() => setShowCustPicker(false)}
        onSelect={setCustomer}
      />
      <ProductPicker
        visible={showProdPicker}
        onClose={() => setShowProdPicker(false)}
        onSelect={onAddProduct}
      />
    </SafeAreaView>
  );
}

function Row({
  label,
  value,
  bold,
  muted,
}: {
  label: string;
  value: string;
  bold?: boolean;
  muted?: boolean;
}) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 }}>
      <Text style={{ color: muted ? t.colors.textMuted : t.colors.text, fontSize: 14 }}>{label}</Text>
      <Text
        style={{
          color: muted ? t.colors.textMuted : t.colors.text,
          fontWeight: bold ? '800' : '600',
          fontSize: bold ? 16 : 14,
        }}
      >
        {value}
      </Text>
    </View>
  );
}
