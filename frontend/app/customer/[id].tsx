import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, Alert, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/theme/theme';
import { useAppStore } from '../../src/store/store';
import {
  Customer,
  deleteCustomer,
  getCustomer,
  listPaymentsByCustomer,
  listSales,
  Payment,
  SaleListRow,
  updateCustomer,
} from '../../src/db/queries';
import { getCustomerStats } from '../../src/utils/calculations';
import {
  Badge,
  Button,
  Card,
  Input,
  ScreenHeader,
  SectionHeader,
} from '../../src/components/UI';
import { formatCurrency, formatDate, paymentStatusLabel } from '../../src/utils/format';

export default function CustomerDetail() {
  const t = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const cid = Number(id);
  const settings = useAppStore((s) => s.settings);
  const refreshTick = useAppStore((s) => s.refreshTick);
  const triggerRefresh = useAppStore((s) => s.triggerRefresh);
  const currency = settings?.currency ?? 'COP';

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [stats, setStats] = useState({ totalPurchased: 0, totalPaid: 0, pendingBalance: 0 });
  const [sales, setSales] = useState<SaleListRow[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<Partial<Customer>>({});

  const load = useCallback(async () => {
    const c = await getCustomer(cid);
    setCustomer(c);
    if (c) setEditForm(c);
    setStats(await getCustomerStats(cid));
    setSales(await listSales({ customerId: cid }));
    setPayments(await listPaymentsByCustomer(cid));
  }, [cid]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load, refreshTick])
  );

  const onSaveEdit = async () => {
    if (!editForm.name?.trim()) {
      Alert.alert('Error', 'El nombre es obligatorio');
      return;
    }
    await updateCustomer(cid, editForm);
    setEditing(false);
    triggerRefresh();
    load();
  };

  const onDelete = () => {
    Alert.alert('Eliminar cliente', '¿Eliminar este cliente? Las ventas asociadas se mantendrán sin cliente.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          await deleteCustomer(cid);
          triggerRefresh();
          router.back();
        },
      },
    ]);
  };

  const pendingSale = sales.find((s) => s.payment_status !== 'paid');

  if (!customer) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: t.colors.background }}>
        <ScreenHeader title="Cliente" onBack={() => router.back()} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.colors.background }}>
      <ScreenHeader
        title={customer.name}
        onBack={() => router.back()}
        rightAction={
          <TouchableOpacity testID="customer-edit-toggle" onPress={() => setEditing(!editing)}>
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
                  testID="edit-name"
                  label="Nombre"
                  value={editForm.name ?? ''}
                  onChangeText={(v) => setEditForm({ ...editForm, name: v })}
                />
                <Input
                  testID="edit-phone"
                  label="Teléfono"
                  value={editForm.phone ?? ''}
                  onChangeText={(v) => setEditForm({ ...editForm, phone: v })}
                  keyboardType="phone-pad"
                />
                <Input
                  testID="edit-address"
                  label="Dirección"
                  value={editForm.address ?? ''}
                  onChangeText={(v) => setEditForm({ ...editForm, address: v })}
                />
                <Input
                  testID="edit-notes"
                  label="Notas"
                  value={editForm.notes ?? ''}
                  onChangeText={(v) => setEditForm({ ...editForm, notes: v })}
                  multiline
                />
                <TouchableOpacity
                  onPress={() => setEditForm({ ...editForm, active: editForm.active ? 0 : 1 })}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
                  testID="edit-active"
                >
                  <Ionicons
                    name={editForm.active ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={editForm.active ? t.colors.primary : t.colors.textMuted}
                  />
                  <Text style={{ color: t.colors.text }}>Cliente activo</Text>
                </TouchableOpacity>
                <Button testID="edit-save" title="Guardar cambios" onPress={onSaveEdit} icon="checkmark" />
                <Button
                  testID="edit-delete"
                  title="Eliminar cliente"
                  onPress={onDelete}
                  variant="danger"
                  icon="trash"
                />
              </View>
            </Card>
          ) : (
            <Card>
              <View style={{ gap: 6 }}>
                <Row icon="call" label="Teléfono" value={customer.phone || '—'} />
                <Row icon="location" label="Dirección" value={customer.address || '—'} />
                <Row icon="document-text" label="Notas" value={customer.notes || '—'} />
                <View style={{ marginTop: 6 }}>
                  <Badge
                    label={customer.active ? 'Activo' : 'Inactivo'}
                    variant={customer.active ? 'success' : 'neutral'}
                  />
                </View>
              </View>
            </Card>
          )}

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <StatCard label="Total comprado" value={formatCurrency(stats.totalPurchased, currency)} color={t.colors.primary} />
            <StatCard label="Pagado" value={formatCurrency(stats.totalPaid, currency)} color={t.colors.success} />
          </View>
          <StatCard
            full
            label="Saldo pendiente"
            value={formatCurrency(stats.pendingBalance, currency)}
            color={stats.pendingBalance > 0 ? t.colors.warning : t.colors.success}
          />

          {pendingSale ? (
            <Button
              testID="register-payment-cust"
              title="Registrar abono"
              onPress={() => router.push(`/payment/${pendingSale.id}`)}
              icon="cash"
            />
          ) : null}

          <SectionHeader title={`Ventas (${sales.length})`} />
          {sales.length === 0 ? (
            <Text style={{ color: t.colors.textMuted, padding: 8 }}>
              Este cliente no tiene ventas registradas.
            </Text>
          ) : (
            sales.map((s) => (
              <TouchableOpacity
                key={s.id}
                testID={`cust-sale-${s.id}`}
                onPress={() => router.push(`/sale/${s.id}`)}
                style={{
                  backgroundColor: t.colors.surface,
                  padding: 12,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: t.colors.border,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ color: t.colors.text, fontWeight: '600' }}>
                    {formatCurrency(s.total, currency)}
                  </Text>
                  <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>{formatDate(s.sale_date)}</Text>
                </View>
                <Badge
                  label={paymentStatusLabel(s.payment_status)}
                  variant={
                    s.payment_status === 'paid' ? 'success' : s.payment_status === 'partial' ? 'warning' : 'error'
                  }
                />
              </TouchableOpacity>
            ))
          )}

          <SectionHeader title={`Abonos (${payments.length})`} />
          {payments.length === 0 ? (
            <Text style={{ color: t.colors.textMuted, padding: 8 }}>Sin abonos registrados.</Text>
          ) : (
            payments.map((p) => (
              <View
                key={p.id}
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
                    {formatCurrency(p.amount, currency)}
                  </Text>
                  <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>{formatDate(p.payment_date)}</Text>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Row({ icon, label, value }: { icon: any; label: string; value: string }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 }}>
      <Ionicons name={icon} size={16} color={t.colors.textMuted} />
      <Text style={{ color: t.colors.textMuted, fontSize: 13, width: 80 }}>{label}</Text>
      <Text style={{ color: t.colors.text, flex: 1 }}>{value}</Text>
    </View>
  );
}

function StatCard({
  label,
  value,
  color,
  full,
}: {
  label: string;
  value: string;
  color: string;
  full?: boolean;
}) {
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
      <Text style={{ color, fontSize: 18, fontWeight: '800', marginTop: 4 }}>{value}</Text>
    </View>
  );
}
