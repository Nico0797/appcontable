import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, RefreshControl, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { useTheme } from '../../src/theme/theme';
import { useAppStore } from '../../src/store/store';
import { deleteGoal, listGoals, listSales, SalesGoal, updateGoal } from '../../src/db/queries';
import { Badge, Card, EmptyState, FAB, ScreenHeader } from '../../src/components/UI';
import { formatCurrency, formatDate } from '../../src/utils/format';

export default function GoalsScreen() {
  const t = useTheme();
  const router = useRouter();
  const settings = useAppStore((s) => s.settings);
  const refreshTick = useAppStore((s) => s.refreshTick);
  const triggerRefresh = useAppStore((s) => s.triggerRefresh);
  const currency = settings?.currency ?? 'COP';

  const [rows, setRows] = useState<{ goal: SalesGoal; achieved: number }[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const goals = await listGoals();
    const enriched: { goal: SalesGoal; achieved: number }[] = [];
    for (const g of goals) {
      const sales = await listSales({
        startDate: `${g.start_date}T00:00:00`,
        endDate: `${g.end_date}T23:59:59`,
      });
      const achieved = sales.reduce((s, x) => s + x.total, 0);
      enriched.push({ goal: g, achieved });
    }
    setRows(enriched);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load, refreshTick])
  );

  const onToggle = async (g: SalesGoal) => {
    await updateGoal(g.id, { active: g.active ? 0 : 1 });
    triggerRefresh();
    load();
  };

  const onDelete = (g: SalesGoal) => {
    Alert.alert('Eliminar meta', `¿Eliminar "${g.title}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          await deleteGoal(g.id);
          triggerRefresh();
          load();
        },
      },
    ]);
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.colors.background }}>
      <ScreenHeader title="Metas de ventas" onBack={() => router.back()} />
      <FlatList
        data={rows}
        keyExtractor={(it) => String(it.goal.id)}
        contentContainerStyle={{ padding: 16, paddingBottom: 100, gap: 12 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
        ListEmptyComponent={
          loading ? null : (
            <EmptyState
              icon="flag-outline"
              title="Sin metas creadas"
              message="Define tu primera meta para medir tu progreso."
              actionLabel="Nueva meta"
              onAction={() => router.push('/goals/new')}
            />
          )
        }
        renderItem={({ item }) => {
          const { goal, achieved } = item;
          const percent = goal.target_amount > 0 ? Math.min(100, (achieved / goal.target_amount) * 100) : 0;
          return (
            <Card>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ flex: 1, color: t.colors.text, fontSize: 16, fontWeight: '700' }}>
                  {goal.title}
                </Text>
                <Badge
                  label={goal.active ? 'Activa' : 'Inactiva'}
                  variant={goal.active ? 'success' : 'neutral'}
                />
              </View>
              <Text style={{ color: t.colors.textMuted, fontSize: 12, marginTop: 2 }}>
                {formatDate(goal.start_date)} – {formatDate(goal.end_date)}
              </Text>
              <View
                style={{
                  height: 10,
                  backgroundColor: t.colors.surfaceAlt,
                  borderRadius: 999,
                  overflow: 'hidden',
                  marginTop: 10,
                }}
              >
                <View
                  style={{ width: `${percent}%`, height: '100%', backgroundColor: t.colors.primary }}
                />
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
                <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>
                  {formatCurrency(achieved, currency)} / {formatCurrency(goal.target_amount, currency)}
                </Text>
                <Text style={{ color: t.colors.text, fontSize: 12, fontWeight: '700' }}>
                  {percent.toFixed(0)}%
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                <TouchableOpacity
                  onPress={() => onToggle(goal)}
                  style={{
                    flex: 1,
                    paddingVertical: 10,
                    backgroundColor: t.colors.surfaceAlt,
                    borderRadius: 10,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: t.colors.text, fontWeight: '600' }}>
                    {goal.active ? 'Desactivar' : 'Activar'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => onDelete(goal)}
                  style={{
                    flex: 1,
                    paddingVertical: 10,
                    backgroundColor: t.colors.errorBg,
                    borderRadius: 10,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: t.colors.error, fontWeight: '600' }}>Eliminar</Text>
                </TouchableOpacity>
              </View>
            </Card>
          );
        }}
      />
      <FAB testID="goals-fab" onPress={() => router.push('/goals/new')} />
    </SafeAreaView>
  );
}
