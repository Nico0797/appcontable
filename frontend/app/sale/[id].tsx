import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, Alert, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/theme/theme';
import { useAppStore } from '../../src/store/store';
import {
  deleteSale,
  getCustomer,
  getSale,
  getSaleItems,
  getSalePayments,
  Sale,
  SaleItem,
  Payment,
  Customer,
} from '../../src/db/queries';
import { Badge, Button, Card, ScreenHeader, SectionHeader } from '../../src/components/UI';
import { formatCurrency, formatDate, formatDateTime, paymentMethodLabel, paymentStatusLabel } from '../../src/utils/format';

export default function SaleDetail() {
  const t = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const sid = Number(id);
  const settings = useAppStore((s) => s.settings);
  const triggerRefresh = useAppStore((s) => s.triggerRefresh);
  const refreshTick = useAppStore((s) => s.refreshTick);
  const currency = settings?.currency ?? 'COP';

  const [sale, setSale] = useState<Sale | null>(null);
  const [items, setItems] = useState<SaleItem[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [customer, setCustomer] = useState<Customer | null>(null);

  const load = useCallback(async () => {
    const s = await getSale(sid);
    setSale(s);
    setItems(await getSaleItems(sid));
    setPayments(await getSalePayments(sid));
    if (s?.customer_id) setCustomer(await getCustomer(s.customer_id));
    else setCustomer(null);
  }, [sid]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load, refreshTick])
  );

  if (!sale) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: t.colors.background }}>
        <ScreenHeader title="Venta" onBack={() => router.back()} />
      </SafeAreaView>
    );
  }

  const pending = sale.total - sale.paid_amount;
  const profit = items.reduce((s, it) => s + it.line_profit, 0);
  const variant =
    sale.payment_status === 'paid'
      ? 'success'
      : sale.payment_status === 'partial'
      ? 'warning'
      : 'error';

  const onDelete = () => {
    Alert.alert(
      'Eliminar venta',
      'Se eliminará la venta y se devolverá el stock al inventario. ¿Continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            await deleteSale(sid);
            triggerRefresh();
            router.back();
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.colors.background }}>
      <ScreenHeader title={`Venta #${sale.id}`} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 100 }}>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
            <Text style={{ color: t.colors.text, fontSize: 16, fontWeight: '700', flex: 1 }}>
              {customer?.name ?? 'Sin cliente'}
            </Text>
            <Badge label={paymentStatusLabel(sale.payment_status)} variant={variant as any} />
          </View>
          <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>
            {formatDateTime(sale.sale_date)} · {paymentMethodLabel(sale.payment_method)}
          </Text>
          {sale.notes ? (
            <Text style={{ color: t.colors.textMuted, fontSize: 13, marginTop: 6 }}>
              {sale.notes}
            </Text>
          ) : null}
        </Card>

        <Card>
          <SectionHeader title="Productos" />
          {items.map((it) => (
            <View
              key={it.id}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 8,
                borderBottomWidth: 1,
                borderBottomColor: t.colors.border,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.colors.text, fontWeight: '600' }}>
                  {it.product_name_snapshot}
                </Text>
                <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>
                  {it.quantity} × {formatCurrency(it.unit_price, currency)}
                </Text>
              </View>
              <Text style={{ color: t.colors.text, fontWeight: '700' }}>
                {formatCurrency(it.line_total, currency)}
              </Text>
            </View>
          ))}
          <View style={{ marginTop: 8, gap: 4 }}>
            <Row label="Subtotal" value={formatCurrency(sale.subtotal, currency)} />
            <Row label="Descuento" value={`- ${formatCurrency(sale.discount, currency)}`} />
            <View style={{ height: 1, backgroundColor: t.colors.border, marginVertical: 6 }} />
            <Row label="Total" value={formatCurrency(sale.total, currency)} bold />
            <Row label="Pagado" value={formatCurrency(sale.paid_amount, currency)} />
            <Row
              label="Pendiente"
              value={formatCurrency(pending, currency)}
              color={pending > 0 ? t.colors.warning : t.colors.success}
            />
            <Row label="Utilidad estimada" value={formatCurrency(profit, currency)} muted />
          </View>
        </Card>

        <Card>
          <SectionHeader title={`Abonos (${payments.length})`} />
          {payments.length === 0 ? (
            <Text style={{ color: t.colors.textMuted }}>Sin abonos.</Text>
          ) : (
            payments.map((p) => (
              <View
                key={p.id}
                style={{
                  flexDirection: 'row',
                  paddingVertical: 8,
                  borderBottomWidth: 1,
                  borderBottomColor: t.colors.border,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ color: t.colors.text, fontWeight: '600' }}>
                    {formatCurrency(p.amount, currency)}
                  </Text>
                  <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>
                    {formatDate(p.payment_date)} · {paymentMethodLabel(p.payment_method)}
                  </Text>
                </View>
              </View>
            ))
          )}
        </Card>

        {pending > 0.01 ? (
          <Button
            testID="register-payment"
            title="Registrar abono"
            onPress={() => router.push(`/payment/${sale.id}`)}
            icon="cash"
          />
        ) : null}
        <Button
          testID="delete-sale"
          title="Eliminar venta"
          onPress={onDelete}
          variant="danger"
          icon="trash"
        />
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({
  label,
  value,
  bold,
  muted,
  color,
}: {
  label: string;
  value: string;
  bold?: boolean;
  muted?: boolean;
  color?: string;
}) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Text style={{ color: muted ? t.colors.textMuted : t.colors.text }}>{label}</Text>
      <Text
        style={{
          color: color ?? (muted ? t.colors.textMuted : t.colors.text),
          fontWeight: bold ? '800' : '600',
        }}
      >
        {value}
      </Text>
    </View>
  );
}
