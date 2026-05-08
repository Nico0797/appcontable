import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, RefreshControl, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/theme/theme';
import { useAppStore } from '../../src/store/store';
import { deleteExpense, Expense, listExpenses } from '../../src/db/queries';
import { getPeriodRange, PeriodKey } from '../../src/utils/calculations';
import {
  Card,
  EmptyState,
  FAB,
  FilterChips,
  ScreenHeader,
  SectionHeader,
} from '../../src/components/UI';
import { formatCurrency, formatDate } from '../../src/utils/format';
import { format } from 'date-fns';

const CATEGORIES = ['Todas', 'Insumos', 'Transporte', 'Arriendo', 'Servicios', 'Nómina', 'Marketing', 'Otro'];

export default function ExpensesScreen() {
  const t = useTheme();
  const router = useRouter();
  const settings = useAppStore((s) => s.settings);
  const refreshTick = useAppStore((s) => s.refreshTick);
  const triggerRefresh = useAppStore((s) => s.triggerRefresh);
  const currency = settings?.currency ?? 'COP';

  const [period, setPeriod] = useState<PeriodKey>('month');
  const [category, setCategory] = useState('Todas');
  const [rows, setRows] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const r = getPeriodRange(period);
    const data = await listExpenses({
      startDate: format(r.start, 'yyyy-MM-dd'),
      endDate: format(r.end, 'yyyy-MM-dd'),
      category,
    });
    setRows(data);
    setLoading(false);
  }, [period, category]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load, refreshTick])
  );

  const total = rows.reduce((s, r) => s + r.amount, 0);
  const byCat = rows.reduce<Record<string, number>>((acc, r) => {
    acc[r.category] = (acc[r.category] || 0) + r.amount;
    return acc;
  }, {});

  const onDelete = (id: number) => {
    Alert.alert('Eliminar gasto', '¿Eliminar este gasto?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          await deleteExpense(id);
          triggerRefresh();
          load();
        },
      },
    ]);
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.colors.background }}>
      <ScreenHeader title="Gastos" onBack={() => router.back()} />
      <View style={{ paddingHorizontal: 16, gap: 10 }}>
        <FilterChips
          value={period}
          onChange={(v) => setPeriod(v as PeriodKey)}
          options={[
            { label: 'Hoy', value: 'today' },
            { label: 'Semana', value: 'week' },
            { label: 'Mes', value: 'month' },
            { label: 'Año', value: 'year' },
          ]}
        />
        <FilterChips
          value={category}
          onChange={(v) => setCategory(v as string)}
          options={CATEGORIES.map((c) => ({ label: c, value: c }))}
        />
        <Card>
          <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>Total del periodo</Text>
          <Text style={{ color: t.colors.error, fontSize: 22, fontWeight: '800' }}>
            {formatCurrency(total, currency)}
          </Text>
          {Object.keys(byCat).length > 0 ? (
            <View style={{ marginTop: 8, gap: 4 }}>
              {Object.entries(byCat).map(([cat, amt]) => (
                <View key={cat} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ color: t.colors.textMuted, fontSize: 13 }}>{cat}</Text>
                  <Text style={{ color: t.colors.text, fontWeight: '600', fontSize: 13 }}>
                    {formatCurrency(amt, currency)}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </Card>
      </View>

      <FlatList
        data={rows}
        keyExtractor={(it) => String(it.id)}
        contentContainerStyle={{ padding: 16, paddingBottom: 100, gap: 10 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
        ListEmptyComponent={
          loading ? null : (
            <EmptyState
              icon="wallet-outline"
              title="Sin gastos en este periodo"
              message="Registra tus gastos para tener una utilidad real."
              actionLabel="Nuevo gasto"
              onAction={() => router.push('/expenses/edit')}
            />
          )
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            testID={`expense-${item.id}`}
            onPress={() => router.push({ pathname: '/expenses/edit', params: { id: String(item.id) } })}
            onLongPress={() => onDelete(item.id)}
            style={{
              backgroundColor: t.colors.surface,
              padding: 14,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: t.colors.border,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <View
              style={{
                width: 38,
                height: 38,
                borderRadius: 19,
                backgroundColor: t.colors.error + '22',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="arrow-down" size={18} color={t.colors.error} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.colors.text, fontWeight: '700' }}>{item.category}</Text>
              <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>
                {formatDate(item.expense_date)}
                {item.notes ? ` · ${item.notes}` : ''}
              </Text>
            </View>
            <Text style={{ color: t.colors.error, fontWeight: '800' }}>
              {formatCurrency(item.amount, currency)}
            </Text>
          </TouchableOpacity>
        )}
      />
      <FAB testID="expenses-fab" onPress={() => router.push('/expenses/edit')} />
    </SafeAreaView>
  );
}
