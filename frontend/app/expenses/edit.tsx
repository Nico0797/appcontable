import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '../../src/theme/theme';
import { useAppStore } from '../../src/store/store';
import { Button, FilterChips, Input, ScreenHeader } from '../../src/components/UI';
import { createExpense, deleteExpense, getExpense, updateExpense } from '../../src/db/queries';
import { todayDateOnly } from '../../src/utils/format';
import { getBusinessKindConfig } from '../../src/utils/businessKind';

export default function EditExpense() {
  const t = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const eid = id ? Number(id) : null;
  const settings = useAppStore((s) => s.settings);
  const triggerRefresh = useAppStore((s) => s.triggerRefresh);
  const kindCfg = getBusinessKindConfig(settings?.business_type);
  const CATEGORIES = kindCfg.expenseCategories;

  const [date, setDate] = useState(todayDateOnly());
  const [category, setCategory] = useState(CATEGORIES[0] ?? 'Otro');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('cash');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (eid) {
      getExpense(eid).then((e) => {
        if (e) {
          setDate(e.expense_date);
          setCategory(e.category);
          setAmount(String(e.amount));
          setMethod(e.payment_method);
          setNotes(e.notes);
        }
      });
    }
  }, [eid]);

  const onSave = async () => {
    const amt = parseFloat(amount.replace(',', '.'));
    if (!isFinite(amt) || amt <= 0) {
      Alert.alert('Error', 'Monto inválido');
      return;
    }
    setSaving(true);
    try {
      if (eid) {
        await updateExpense(eid, {
          expense_date: date,
          category,
          amount: amt,
          payment_method: method,
          notes: notes.trim(),
        });
      } else {
        await createExpense({
          expense_date: date,
          category,
          amount: amt,
          payment_method: method,
          notes: notes.trim(),
        });
      }
      triggerRefresh();
      router.back();
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'No se pudo guardar el gasto');
    } finally {
      setSaving(false);
    }
  };

  const onDelete = () => {
    if (!eid) return;
    Alert.alert('Eliminar gasto', '¿Eliminar este gasto?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          await deleteExpense(eid);
          triggerRefresh();
          router.back();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.colors.background }}>
      <ScreenHeader title={eid ? 'Editar gasto' : 'Nuevo gasto'} onBack={() => router.back()} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
          <Input
            testID="exp-date"
            label="Fecha (YYYY-MM-DD)"
            value={date}
            onChangeText={setDate}
            placeholder="2026-01-15"
          />
          <View style={{ gap: 6 }}>
            <Text style={{ color: t.colors.text, fontWeight: '600' }}>Categoría</Text>
            <FilterChips
              value={category}
              onChange={(v) => setCategory(v as string)}
              options={CATEGORIES.map((c) => ({ label: c, value: c }))}
            />
          </View>
          <Input
            testID="exp-amount"
            label="Monto"
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
            placeholder="0"
          />
          <View style={{ gap: 6 }}>
            <Text style={{ color: t.colors.text, fontWeight: '600' }}>Método de pago</Text>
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
            testID="exp-notes"
            label="Notas"
            value={notes}
            onChangeText={setNotes}
            multiline
          />
          <Button testID="exp-save" title="Guardar gasto" onPress={onSave} loading={saving} icon="checkmark" />
          {eid ? <Button title="Eliminar gasto" onPress={onDelete} variant="danger" icon="trash" /> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
