import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '../../src/theme/theme';
import { useAppStore } from '../../src/store/store';
import { Button, Card, FilterChips, Input, ScreenHeader } from '../../src/components/UI';
import { addPayment, getSale, Sale } from '../../src/db/queries';
import { formatCurrency } from '../../src/utils/format';

export default function PaymentModal() {
  const t = useTheme();
  const router = useRouter();
  const { saleId } = useLocalSearchParams<{ saleId: string }>();
  const sid = Number(saleId);
  const settings = useAppStore((s) => s.settings);
  const triggerRefresh = useAppStore((s) => s.triggerRefresh);
  const currency = settings?.currency ?? 'COP';

  const [sale, setSale] = useState<Sale | null>(null);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('cash');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getSale(sid).then(setSale);
  }, [sid]);

  if (!sale)
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: t.colors.background }}>
        <ScreenHeader title="Abono" onBack={() => router.back()} />
      </SafeAreaView>
    );

  const remaining = sale.total - sale.paid_amount;

  const onSave = async () => {
    const amt = parseFloat(amount.replace(',', '.'));
    if (!isFinite(amt) || amt <= 0) {
      Alert.alert('Error', 'Ingresa un monto válido');
      return;
    }
    if (amt > remaining + 0.001) {
      Alert.alert('Error', `El abono no puede ser mayor al saldo pendiente (${formatCurrency(remaining, currency)})`);
      return;
    }
    setSaving(true);
    try {
      await addPayment({
        sale_id: sid,
        amount: amt,
        payment_date: new Date().toISOString(),
        payment_method: method,
        notes: notes.trim(),
      });
      triggerRefresh();
      router.back();
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'No se pudo registrar el abono');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.colors.background }}>
      <ScreenHeader title="Registrar abono" onBack={() => router.back()} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
          <Card>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: t.colors.textMuted }}>Total venta</Text>
              <Text style={{ color: t.colors.text, fontWeight: '700' }}>
                {formatCurrency(sale.total, currency)}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
              <Text style={{ color: t.colors.textMuted }}>Pagado</Text>
              <Text style={{ color: t.colors.text, fontWeight: '700' }}>
                {formatCurrency(sale.paid_amount, currency)}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
              <Text style={{ color: t.colors.textMuted }}>Saldo pendiente</Text>
              <Text style={{ color: t.colors.warning, fontWeight: '800' }}>
                {formatCurrency(remaining, currency)}
              </Text>
            </View>
          </Card>

          <Input
            testID="payment-amount"
            label="Monto del abono"
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
            placeholder="0"
            rightIcon="cash"
            onRightIconPress={() => setAmount(String(remaining))}
          />

          <View style={{ gap: 6 }}>
            <Text style={{ color: t.colors.text, fontWeight: '600' }}>Método</Text>
            <FilterChips
              value={method}
              onChange={(v) => setMethod(v as string)}
              options={[
                { label: 'Efectivo', value: 'cash' },
                { label: 'Transferencia', value: 'transfer' },
                { label: 'Tarjeta', value: 'card' },
                { label: 'Otro', value: 'other' },
              ]}
            />
          </View>

          <Input
            testID="payment-notes"
            label="Notas"
            value={notes}
            onChangeText={setNotes}
            multiline
          />

          <Button
            testID="save-payment"
            title="Registrar abono"
            onPress={onSave}
            loading={saving}
            icon="checkmark"
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
