import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BarChart, LineChart } from 'react-native-gifted-charts';
import { useTheme } from '../../src/theme/theme';
import { useAppStore } from '../../src/store/store';
import { computeDashboard, DashboardData, getPeriodRange, PeriodKey } from '../../src/utils/calculations';
import { formatCurrency, formatDate } from '../../src/utils/format';
import { Card, FilterChips, KpiCard, SectionHeader, Badge } from '../../src/components/UI';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const SCREEN_WIDTH = Dimensions.get('window').width;

export default function Inicio() {
  const t = useTheme();
  const router = useRouter();
  const settings = useAppStore((s) => s.settings);
  const refreshTick = useAppStore((s) => s.refreshTick);
  const currency = settings?.currency ?? 'COP';

  const [period, setPeriod] = useState<PeriodKey>('month');
  const [data, setData] = useState<DashboardData | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    const range = getPeriodRange(period);
    const d = await computeDashboard(range);
    setData(d);
    setRefreshing(false);
  }, [period]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load, refreshTick])
  );

  const range = getPeriodRange(period);
  const greeting = settings?.business_name ?? 'Mi Negocio Local';

  const insights: string[] = [];
  if (data) {
    if (data.topProductByQty)
      insights.push(`Tu producto más vendido fue ${data.topProductByQty.name}.`);
    if (data.totalSales > 0)
      insights.push(`Has vendido ${formatCurrency(data.totalSales, currency)} en este periodo.`);
    if (data.goal && data.goal.remaining > 0)
      insights.push(
        `Te falta ${formatCurrency(data.goal.remaining, currency)} para cumplir tu meta.`
      );
    if (data.totalPending > 0)
      insights.push(
        `Tienes ${formatCurrency(data.totalPending, currency)} pendiente por cobrar.`
      );
    if (data.topExpenseCategory)
      insights.push(`Tu mayor gasto fue en ${data.topExpenseCategory.category}.`);
    if (data.estimatedProfit !== 0)
      insights.push(
        `Tu utilidad estimada es ${formatCurrency(data.estimatedProfit, currency)}.`
      );
  }

  // Chart data
  const chartWidth = SCREEN_WIDTH - 64;
  const lineData =
    data?.salesByDay.map((d, i) => ({
      value: d.total,
      label: i % Math.max(1, Math.ceil(data.salesByDay.length / 6)) === 0 ? d.day.slice(5) : '',
      dataPointText: '',
    })) ?? [];

  const palette = [
    t.colors.primary,
    '#10B981',
    '#F59E0B',
    '#EF4444',
    '#8B5CF6',
    '#06B6D4',
    '#F97316',
  ];
  const expBarData =
    data?.expensesByCategory.slice(0, 7).map((e, i) => ({
      value: e.total,
      label: e.category.slice(0, 8),
      frontColor: palette[i % palette.length],
      topLabelComponent: () => null,
    })) ?? [];

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.colors.background }}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 80 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
        testID="dashboard-scroll"
      >
        {/* Header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.colors.textMuted, fontSize: 13, fontWeight: '600' }}>
              Hola{settings?.owner_name ? `, ${settings.owner_name}` : ''} 👋
            </Text>
            <Text
              testID="business-name"
              numberOfLines={1}
              style={{ color: t.colors.text, fontSize: 24, fontWeight: '800', marginTop: 2 }}
            >
              {greeting}
            </Text>
            <Text style={{ color: t.colors.textMuted, fontSize: 12, marginTop: 2 }}>
              {format(range.start, "d MMM", { locale: es })} – {format(range.end, "d MMM yyyy", { locale: es })}
            </Text>
          </View>
          <TouchableOpacity
            testID="header-settings"
            onPress={() => router.push('/settings')}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: t.colors.surface,
              borderWidth: 1,
              borderColor: t.colors.border,
            }}
          >
            <Ionicons name="settings-outline" size={20} color={t.colors.text} />
          </TouchableOpacity>
        </View>

        {/* Filters */}
        <View style={{ marginBottom: 12 }}>
          <FilterChips
            testID="period-chips"
            value={period}
            onChange={(v) => setPeriod(v as PeriodKey)}
            options={[
              { label: 'Hoy', value: 'today' },
              { label: 'Esta semana', value: 'week' },
              { label: 'Este mes', value: 'month' },
              { label: 'Este año', value: 'year' },
            ]}
          />
        </View>

        {/* KPIs */}
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
          <KpiCard
            testID="kpi-sales"
            label="Ventas"
            value={formatCurrency(data?.totalSales ?? 0, currency)}
            icon="trending-up"
            color={t.colors.primary}
          />
          <KpiCard
            testID="kpi-collected"
            label="Cobrado"
            value={formatCurrency(data?.totalCollected ?? 0, currency)}
            icon="cash"
            color={t.colors.success}
          />
        </View>
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
          <KpiCard
            testID="kpi-pending"
            label="Por cobrar"
            value={formatCurrency(data?.totalPending ?? 0, currency)}
            icon="time"
            color={t.colors.warning}
          />
          <KpiCard
            testID="kpi-expenses"
            label="Gastos"
            value={formatCurrency(data?.totalExpenses ?? 0, currency)}
            icon="arrow-down"
            color={t.colors.error}
          />
        </View>
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
          <KpiCard
            testID="kpi-profit"
            label="Utilidad estimada"
            value={formatCurrency(data?.estimatedProfit ?? 0, currency)}
            icon="wallet"
            color={t.colors.info}
          />
          <KpiCard
            testID="kpi-ticket"
            label="Ticket promedio"
            value={formatCurrency(data?.averageTicket ?? 0, currency)}
            icon="receipt"
          />
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <KpiCard
            testID="kpi-count"
            label="N° de ventas"
            value={String(data?.salesCount ?? 0)}
            icon="cart"
          />
          <KpiCard
            testID="kpi-products"
            label="Productos vendidos"
            value={String(Math.round((data?.productsSold ?? 0) * 100) / 100)}
            icon="cube"
          />
          <KpiCard
            testID="kpi-margin"
            label="Margen"
            value={`${(data?.margin ?? 0).toFixed(1)}%`}
            icon="stats-chart"
          />
        </View>

        {/* Goal */}
        {data?.goal ? (
          <Card style={{ marginTop: 16 }} testID="goal-card">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <Ionicons name="flag" size={18} color={t.colors.primary} />
              <Text style={{ color: t.colors.text, fontWeight: '700', flex: 1 }}>
                {data.goal.title}
              </Text>
              <Badge label={`${data.goal.percent.toFixed(0)}%`} variant="info" />
            </View>
            <View
              style={{
                height: 10,
                backgroundColor: t.colors.surfaceAlt,
                borderRadius: 999,
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  width: `${Math.min(100, data.goal.percent)}%`,
                  height: '100%',
                  backgroundColor: t.colors.primary,
                }}
              />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
              <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>
                {formatCurrency(data.goal.achieved, currency)} de{' '}
                {formatCurrency(data.goal.target, currency)}
              </Text>
              <Text style={{ color: t.colors.textMuted, fontSize: 12 }}>
                Falta {formatCurrency(data.goal.remaining, currency)}
              </Text>
            </View>
            {data.goal.remaining > 0 ? (
              <Text style={{ color: t.colors.textMuted, fontSize: 12, marginTop: 4 }}>
                Promedio diario necesario: {formatCurrency(data.goal.dailyAverageNeeded, currency)} ·{' '}
                {data.goal.daysLeft} {data.goal.daysLeft === 1 ? 'día' : 'días'} restantes
              </Text>
            ) : (
              <Text style={{ color: t.colors.success, fontSize: 12, marginTop: 4, fontWeight: '600' }}>
                ¡Meta cumplida! 🎉
              </Text>
            )}
          </Card>
        ) : null}

        {/* Smart cards */}
        <SectionHeader title="Resumen inteligente" />
        <View style={{ gap: 10 }}>
          <SmartCard
            icon="star"
            iconColor={t.colors.warning}
            title="Producto más vendido"
            value={data?.topProductByQty?.name ?? '—'}
            secondary={
              data?.topProductByQty
                ? `${Math.round(data.topProductByQty.qty * 100) / 100} uds.`
                : 'Sin ventas en el periodo'
            }
          />
          <SmartCard
            icon="trending-up"
            iconColor={t.colors.success}
            title="Producto con más ingresos"
            value={data?.topProductByRevenue?.name ?? '—'}
            secondary={
              data?.topProductByRevenue
                ? formatCurrency(data.topProductByRevenue.revenue, currency)
                : ''
            }
          />
          <SmartCard
            icon="person"
            iconColor={t.colors.primary}
            title="Cliente que más compró"
            value={data?.topCustomerByPurchases?.name ?? '—'}
            secondary={
              data?.topCustomerByPurchases
                ? formatCurrency(data.topCustomerByPurchases.total, currency)
                : ''
            }
          />
          <SmartCard
            icon="alert-circle"
            iconColor={t.colors.error}
            title="Cliente con más saldo pendiente"
            value={data?.topCustomerByDebt?.name ?? '—'}
            secondary={
              data?.topCustomerByDebt
                ? formatCurrency(data.topCustomerByDebt.debt, currency)
                : 'Sin deudas'
            }
          />
          <SmartCard
            icon="calendar"
            iconColor={t.colors.info}
            title="Día con más ventas"
            value={data?.bestDay ? formatDate(data.bestDay.day) : '—'}
            secondary={data?.bestDay ? formatCurrency(data.bestDay.total, currency) : ''}
          />
          <SmartCard
            icon="pie-chart"
            iconColor={t.colors.warning}
            title="Categoría con más gasto"
            value={data?.topExpenseCategory?.category ?? '—'}
            secondary={
              data?.topExpenseCategory
                ? formatCurrency(data.topExpenseCategory.total, currency)
                : ''
            }
          />
        </View>

        {/* Orders status */}
        {data ? (
          <>
            <SectionHeader title="Pedidos" action="Ver todos" onActionPress={() => router.push('/orders')} />
            <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
              <OrderStatusPill
                label="Pendientes"
                count={data.ordersByStatus.pending}
                color={t.colors.warning}
              />
              <OrderStatusPill
                label="Preparando"
                count={data.ordersByStatus.preparing}
                color={t.colors.info}
              />
              <OrderStatusPill
                label="Entregados"
                count={data.ordersByStatus.delivered}
                color={t.colors.success}
              />
              <OrderStatusPill
                label="Cancelados"
                count={data.ordersByStatus.cancelled}
                color={t.colors.error}
              />
            </View>
          </>
        ) : null}

        {/* Sales chart */}
        {lineData.length > 1 ? (
          <>
            <SectionHeader title="Ventas por día" />
            <Card>
              <LineChart
                data={lineData}
                width={chartWidth}
                height={180}
                color={t.colors.primary}
                thickness={3}
                areaChart
                startFillColor={t.colors.primary}
                endFillColor={t.colors.primary}
                startOpacity={0.3}
                endOpacity={0.02}
                noOfSections={4}
                yAxisColor={'transparent'}
                xAxisColor={t.colors.border}
                rulesColor={t.colors.border}
                rulesType="dashed"
                yAxisTextStyle={{ color: t.colors.textMuted, fontSize: 10 }}
                xAxisLabelTextStyle={{ color: t.colors.textMuted, fontSize: 10 }}
                hideDataPoints={false}
                dataPointsColor={t.colors.primary}
                initialSpacing={10}
                spacing={Math.max(10, chartWidth / Math.max(lineData.length, 1) - 4)}
                isAnimated
                animationDuration={600}
              />
            </Card>
          </>
        ) : null}

        {/* Expenses by category */}
        {expBarData.length > 0 ? (
          <>
            <SectionHeader title="Gastos por categoría" />
            <Card>
              <BarChart
                data={expBarData}
                width={chartWidth}
                height={180}
                barWidth={Math.max(20, chartWidth / Math.max(expBarData.length, 1) - 16)}
                noOfSections={4}
                yAxisColor={'transparent'}
                xAxisColor={t.colors.border}
                rulesColor={t.colors.border}
                rulesType="dashed"
                yAxisTextStyle={{ color: t.colors.textMuted, fontSize: 10 }}
                xAxisLabelTextStyle={{ color: t.colors.textMuted, fontSize: 10 }}
                isAnimated
                animationDuration={600}
                spacing={10}
              />
            </Card>
          </>
        ) : null}

        {/* Insights */}
        {insights.length > 0 ? (
          <>
            <SectionHeader title="Insights" />
            <Card>
              <View style={{ gap: 10 }}>
                {insights.map((tx, i) => (
                  <View key={i} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
                    <Ionicons name="bulb" size={16} color={t.colors.primary} style={{ marginTop: 2 }} />
                    <Text style={{ color: t.colors.text, fontSize: 14, flex: 1, lineHeight: 20 }}>
                      {tx}
                    </Text>
                  </View>
                ))}
              </View>
            </Card>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function SmartCard({
  icon,
  iconColor,
  title,
  value,
  secondary,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  title: string;
  value: string;
  secondary?: string;
}) {
  const t = useTheme();
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: iconColor + '22',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name={icon} size={20} color={iconColor} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.colors.textMuted, fontSize: 12, fontWeight: '600' }}>
            {title}
          </Text>
          <Text style={{ color: t.colors.text, fontSize: 16, fontWeight: '700' }} numberOfLines={1}>
            {value}
          </Text>
          {secondary ? (
            <Text style={{ color: t.colors.textMuted, fontSize: 12, marginTop: 2 }}>
              {secondary}
            </Text>
          ) : null}
        </View>
      </View>
    </Card>
  );
}

function OrderStatusPill({ label, count, color }: { label: string; count: number; color: string }) {
  const t = useTheme();
  return (
    <View
      style={{
        flex: 1,
        minWidth: 100,
        backgroundColor: t.colors.surface,
        borderRadius: 14,
        padding: 12,
        borderWidth: 1,
        borderColor: t.colors.border,
        gap: 4,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
        <Text style={{ color: t.colors.textMuted, fontSize: 12, fontWeight: '600' }}>{label}</Text>
      </View>
      <Text style={{ color: t.colors.text, fontSize: 22, fontWeight: '800' }}>{count}</Text>
    </View>
  );
}
