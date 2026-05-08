import React, { useState } from 'react';
import { View, Text, ScrollView, Alert, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/theme/theme';
import { useAppStore } from '../../src/store/store';
import { Button, Card, Input, ScreenHeader } from '../../src/components/UI';
import { CustomerPicker, ProductPicker } from '../../src/components/Pickers';
import { createOrder, Customer, NewOrderItemInput, Product } from '../../src/db/queries';
import { formatCurrency, todayDateOnly } from '../../src/utils/format';

interface DraftItem extends NewOrderItemInput {
  key: string;
}

export default function NewOrder() {
  const t = useTheme();
  const router = useRouter();
  const settings = useAppStore((s) => s.settings);
  const triggerRefresh = useAppStore((s) => s.triggerRefresh);
  const currency = settings?.currency ?? 'COP';

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [items, setItems] = useState<DraftItem[]>([]);
  const [discount, setDiscount] = useState('0');
  const [orderDate] = useState(todayDateOnly());
  const [deliveryDate, setDeliveryDate] = useState('');
  const [notes, setNotes] = useState('');
  const [showCust, setShowCust] = useState(false);
  const [showProd, setShowProd] = useState(false);
  const [saving, setSaving] = useState(false);

  const subtotal = items.reduce((s, it) => s + it.unit_price * it.quantity, 0);
  const discountN = Math.max(0, parseFloat(discount.replace(',', '.')) || 0);
  const total = Math.max(0, subtotal - discountN);

  const addProduct = (p: Product) => {
    setItems([
      ...items,
      {
        key: `${p.id}-${Date.now()}-${Math.random()}`,
        product_id: p.id,
        product_name_snapshot: p.name,
        quantity: 1,
        unit_price: p.price,
      },
    ]);
  };

  const onSave = async () => {
    if (items.length === 0) {
      Alert.alert('Faltan productos', 'Agrega al menos un producto al pedido');
      return;
    }
    if (items.some((it) => it.quantity <= 0)) {
      Alert.alert('Cantidad inválida', 'Las cantidades deben ser mayores a 0');
      return;
    }
    setSaving(true);
    try {
      await createOrder({
        order_date: new Date().toISOString(),
        customer_id: customer?.id ?? null,
        customer_name_snapshot: customer?.name ?? '',
        status: 'pending',
        delivery_date: deliveryDate || null,
        discount: discountN,
        notes: notes.trim(),
        items: items.map(({ key, ...rest }) => rest),
      });
      triggerRefresh();
      router.back();
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'No se pudo crear el pedido');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.colors.background }}>
      <ScreenHeader title="Nuevo pedido" onBack={() => router.back()} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 120 }}>
          <TouchableOpacity
            testID="ord-customer"
            onPress={() => setShowCust(true)}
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
          </TouchableOpacity>

          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
              <Text style={{ flex: 1, color: t.colors.text, fontWeight: '700' }}>Productos</Text>
              <TouchableOpacity
                testID="ord-add-product"
                onPress={() => setShowProd(true)}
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
                <Text style={{ color: t.colors.primary, fontWeight: '700', fontSize: 13 }}>
                  Agregar
                </Text>
              </TouchableOpacity>
            </View>
            {items.length === 0 ? (
              <Text style={{ color: t.colors.textMuted, padding: 8, textAlign: 'center' }}>
                Agrega productos al pedido
              </Text>
            ) : (
              items.map((it) => (
                <View
                  key={it.key}
                  style={{
                    backgroundColor: t.colors.surfaceAlt,
                    borderRadius: 12,
                    padding: 10,
                    marginBottom: 8,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text
                      style={{ flex: 1, color: t.colors.text, fontWeight: '600' }}
                      numberOfLines={1}
                    >
                      {it.product_name_snapshot}
                    </Text>
                    <TouchableOpacity onPress={() => setItems(items.filter((x) => x.key !== it.key))}>
                      <Ionicons name="trash" size={18} color={t.colors.error} />
                    </TouchableOpacity>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: t.colors.textMuted, fontSize: 11 }}>Cantidad</Text>
                      <Input
                        value={String(it.quantity)}
                        onChangeText={(v) =>
                          setItems(
                            items.map((x) =>
                              x.key === it.key
                                ? { ...x, quantity: parseFloat(v.replace(',', '.')) || 0 }
                                : x
                            )
                          )
                        }
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: t.colors.textMuted, fontSize: 11 }}>Precio</Text>
                      <Input
                        value={String(it.unit_price)}
                        onChangeText={(v) =>
                          setItems(
                            items.map((x) =>
                              x.key === it.key
                                ? { ...x, unit_price: parseFloat(v.replace(',', '.')) || 0 }
                                : x
                            )
                          )
                        }
                        keyboardType="numeric"
                      />
                    </View>
                  </View>
                </View>
              ))
            )}
          </Card>

          <Input
            label="Descuento"
            value={discount}
            onChangeText={setDiscount}
            keyboardType="numeric"
          />
          <Input
            label="Fecha de entrega (opcional)"
            value={deliveryDate}
            onChangeText={setDeliveryDate}
            placeholder="YYYY-MM-DD"
          />
          <Input label="Notas" value={notes} onChangeText={setNotes} multiline />

          <Card>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: t.colors.textMuted }}>Subtotal</Text>
              <Text style={{ color: t.colors.text }}>{formatCurrency(subtotal, currency)}</Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
              <Text style={{ color: t.colors.textMuted }}>Descuento</Text>
              <Text style={{ color: t.colors.text }}>- {formatCurrency(discountN, currency)}</Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
              <Text style={{ color: t.colors.text, fontWeight: '700' }}>Total</Text>
              <Text style={{ color: t.colors.text, fontWeight: '800' }}>
                {formatCurrency(total, currency)}
              </Text>
            </View>
          </Card>

          <Button testID="ord-save" title="Crear pedido" onPress={onSave} loading={saving} icon="checkmark" />
        </ScrollView>
      </KeyboardAvoidingView>

      <CustomerPicker visible={showCust} onClose={() => setShowCust(false)} onSelect={setCustomer} />
      <ProductPicker visible={showProd} onClose={() => setShowProd(false)} onSelect={addProduct} />
    </SafeAreaView>
  );
}
