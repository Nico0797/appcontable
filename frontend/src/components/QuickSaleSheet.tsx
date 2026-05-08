import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert as RNAlert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/theme';
import { useAppStore } from '../store/store';
import { Button, Card, FilterChips, Input } from './UI';
import { CustomerPicker, ProductPicker } from './Pickers';
import { createSale, Customer, Product } from '../db/queries';
import { formatCurrency } from '../utils/format';
import { getBusinessKindConfig } from '../utils/businessKind';

type PayState = 'paid' | 'partial' | 'pending';

export function QuickSaleSheet({
  visible,
  onClose,
  onSaved,
}: {
  visible: boolean;
  onClose: () => void;
  onSaved?: (saleId: number) => void;
}) {
  const t = useTheme();
  const settings = useAppStore((s) => s.settings);
  const triggerRefresh = useAppStore((s) => s.triggerRefresh);
  const currency = settings?.currency ?? 'COP';
  const kindCfg = getBusinessKindConfig(settings?.business_type);

  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState('1');
  const [unitPrice, setUnitPrice] = useState('');
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [payState, setPayState] = useState<PayState>('paid');
  const [paidAmount, setPaidAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [showProdPicker, setShowProdPicker] = useState(false);
  const [showCustPicker, setShowCustPicker] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) {
      setProduct(null);
      setQuantity('1');
      setUnitPrice('');
      setCustomer(null);
      setPayState('paid');
      setPaidAmount('');
      setPaymentMethod('cash');
    }
  }, [visible]);

  const onPickProduct = (p: Product) => {
    setProduct(p);
    setUnitPrice(String(p.price));
  };

  const qty = parseFloat(quantity.replace(',', '.')) || 0;
  const price = parseFloat(unitPrice.replace(',', '.')) || 0;
  const total = qty * price;
  const profit = product ? (price - product.cost) * qty : 0;
  const computedPaid =
    payState === 'paid' ? total : payState === 'pending' ? 0 : parseFloat(paidAmount.replace(',', '.')) || 0;
  const remaining = Math.max(0, total - computedPaid);

  const onSave = async () => {
    if (!product) {
      RNAlert.alert('Falta información', `Selecciona un ${kindCfg.productSingular.toLowerCase()}`);
      return;
    }
    if (qty <= 0) {
      RNAlert.alert('Cantidad inválida', 'La cantidad debe ser mayor a cero');
      return;
    }
    if (price < 0) {
      RNAlert.alert('Precio inválido', 'El precio no puede ser negativo');
      return;
    }
    if (computedPaid > total + 0.001) {
      RNAlert.alert('Monto inválido', 'El monto pagado no puede ser mayor al total');
      return;
    }
    if (payState !== 'paid' && !customer) {
      RNAlert.alert(
        'Falta cliente',
        'Selecciona un cliente para guardar ventas pendientes o parciales.'
      );
      return;
    }
    if (kindCfg.showStock && product.stock < qty) {
      const proceed = await new Promise<boolean>((resolve) => {
        RNAlert.alert(
          'Stock insuficiente',
          `${product.name} tiene stock ${product.stock}. ¿Continuar de todos modos?`,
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
      const saleId = await createSale({
        sale_date: new Date().toISOString(),
        customer_id: customer?.id ?? null,
        discount: 0,
        payment_method: paymentMethod,
        paid_amount: computedPaid,
        notes: '',
        items: [
          {
            product_id: product.id,
            product_name_snapshot: product.name,
            quantity: qty,
            unit_price: price,
            unit_cost: product.cost,
          },
        ],
      });
      triggerRefresh();
      onSaved?.(saleId);
      onClose();
    } catch (e: any) {
      RNAlert.alert('Error', e?.message ?? 'No se pudo guardar la venta');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: t.colors.background }} testID="quick-sale-sheet">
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
            Venta rápida
          </Text>
          <TouchableOpacity onPress={onClose} testID="quick-sale-close">
            <Ionicons name="close" size={26} color={t.colors.text} />
          </TouchableOpacity>
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView contentContainerStyle={{ padding: 14, gap: 12, paddingBottom: 30 }}>
            {/* Product picker */}
            <TouchableOpacity
              testID="quick-pick-product"
              onPress={() => setShowProdPicker(true)}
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
              <Ionicons name="cube" size={20} color={t.colors.primary} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>
                  {kindCfg.productSingular}
                </Text>
                <Text
                  style={{ color: t.colors.text, fontWeight: '700' }}
                  numberOfLines={1}
                >
                  {product ? product.name : `Selecciona un ${kindCfg.productSingular.toLowerCase()}`}
                </Text>
                {product ? (
                  <Text style={{ color: t.colors.textMuted, fontSize: 11 }}>
                    {formatCurrency(product.price, currency)}
                    {kindCfg.showStock ? ` · Stock: ${product.stock}` : ''}
                  </Text>
                ) : null}
              </View>
              <Ionicons name="chevron-forward" size={18} color={t.colors.textMuted} />
            </TouchableOpacity>

            {/* Qty + price */}
            {product ? (
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Input
                    testID="quick-qty"
                    label="Cantidad"
                    value={quantity}
                    onChangeText={setQuantity}
                    keyboardType="numeric"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Input
                    testID="quick-price"
                    label="Precio unit."
                    value={unitPrice}
                    onChangeText={setUnitPrice}
                    keyboardType="numeric"
                  />
                </View>
              </View>
            ) : null}

            {/* Customer */}
            <TouchableOpacity
              testID="quick-pick-customer"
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
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>Cliente (opcional)</Text>
                <Text
                  style={{ color: t.colors.text, fontWeight: '700' }}
                  numberOfLines={1}
                >
                  {customer ? customer.name : 'Sin cliente'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={t.colors.textMuted} />
            </TouchableOpacity>

            {/* Payment status */}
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
                testID="quick-paid-amount"
                label="Monto pagado"
                value={paidAmount}
                onChangeText={setPaidAmount}
                keyboardType="numeric"
                rightIcon="cash"
                onRightIconPress={() => setPaidAmount(String(total))}
              />
            ) : null}

            {payState !== 'pending' ? (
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
            ) : null}

            {/* Total summary */}
            <Card style={{ backgroundColor: t.colors.surfaceAlt }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: t.colors.textMuted, fontSize: 13 }}>Total</Text>
                <Text style={{ color: t.colors.text, fontSize: 26, fontWeight: '800' }}>
                  {formatCurrency(total, currency)}
                </Text>
              </View>
              {product ? (
                <Text style={{ color: t.colors.textMuted, fontSize: 12, marginTop: 4 }}>
                  Utilidad estimada: {formatCurrency(profit, currency)}
                </Text>
              ) : null}
              {remaining > 0.01 ? (
                <Text style={{ color: t.colors.warning, fontSize: 13, marginTop: 6, fontWeight: '600' }}>
                  Saldo pendiente: {formatCurrency(remaining, currency)}
                </Text>
              ) : null}
            </Card>

            <Button
              testID="quick-save"
              title="Guardar venta"
              onPress={onSave}
              loading={saving}
              icon="checkmark-circle"
              size="lg"
            />
          </ScrollView>
        </KeyboardAvoidingView>

        <ProductPicker
          visible={showProdPicker}
          onClose={() => setShowProdPicker(false)}
          onSelect={onPickProduct}
        />
        <CustomerPicker
          visible={showCustPicker}
          onClose={() => setShowCustPicker(false)}
          onSelect={setCustomer}
        />
      </View>
    </Modal>
  );
}
