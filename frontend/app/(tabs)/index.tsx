import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  LayoutChangeEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BarChart, LineChart } from 'react-native-gifted-charts';
import { useTheme } from '../../src/theme/theme';
import { useAppStore } from '../../src/store/store';
import { computeDashboard, DashboardData, getPeriodRange, PeriodKey } from '../../src/utils/calculations';
import { computeAlerts, computeMonthlyInsights, Alert as BizAlert, MonthlyInsight } from '../../src/utils/insights';
import { getBusinessKindConfig } from '../../src/utils/businessKind';
import { formatCurrency, formatCurrencyCompact, formatDate, shouldUseCompact } from '../../src/utils/format';
import { Card, FilterChips, KpiCard, SectionHeader, Badge, Button } from '../../src/components/UI';
import { QuickSaleSheet } from '../../src/components/QuickSaleSheet';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export default function Inicio() {
  const t = useTheme();
  const router = useRouter();
  const settings = useAppStore((s) => s.settings);
  const refreshTick = useAppStore((s) => s.refreshTick);
  const currency = settings?.currency ?? 'COP';
  const kindCfg = getBusinessKindConfig(settings?.business_type);

  const [period, setPeriod] = useState<PeriodKey>('month');
  const [data, setData] = useState<DashboardData | null>(null);
  const [alerts, setAlerts] = useState<BizAlert[]>([]);
  const [monthly, setMonthly] = useState<MonthlyInsight[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [chartCardWidth, setChartCardWidth] = useState(0);
  const [showQuickSale, setShowQuickSale] = useState(false);
  const [showAllAlerts, setShowAllAlerts] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    const range = getPeriodRange(period);
    const d = await computeDashboard(range);
    setData(d);
    const a = await computeAlerts({ showLowStock: kindCfg.showLowStockAlerts });
    setAlerts(a);
    const mi = await computeMonthlyInsights();
    setMonthly(mi);
    setRefreshing(false);
  }, [period, kindCfg.showLowStockAlerts]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load, refreshTick])
  );

  const range = getPeriodRange(period);
  const greeting = settings?.business_name ?? 'Mi Negocio Local';

  // Currency formatter that auto-switches to compact when value is too big
  const fc = (v: number) => (shouldUseCompact(v) ? formatCurrencyCompact(v, currency) : formatCurrency(v, currency));

  // Charts data — uses measured card width
  // Card padding (12*2) + yAxisLabelWidth (36) + safety margin (8) reserved for left axis area
  const Y_AXIS_LABEL_WIDTH = 36;
  const CHART_PADDING = 24;
  const chartInnerWidth = Math.max(0, chartCardWidth - CHART_PADDING - Y_AXIS_LABEL_WIDTH - 8);

  // Sales by day: thin out X labels to ~6 ticks max
  const lineData =
    data?.salesByDay.map((d, i, arr) => {
      const tickEvery = Math.max(1, Math.ceil(arr.length / 6));
      const showLabel = i === 0 || i === arr.length - 1 || i % tickEvery === 0;
      return {
        value: d.total,
        label: showLabel ? d.day.slice(8) : '', // just day-of-month "01"
      };
    }) ?? [];
  const lineSpacing =
    lineData.length > 1
      ? Math.max(8, Math.floor((chartInnerWidth - 50) / (lineData.length - 1)))
      : 30;

  // Expenses by category: top 5 + Otros
  const palette = ['#2563EB', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#94A3B8'];
  const expByCat = data?.expensesByCategory ?? [];
  let groupedExp = expByCat;
  if (expByCat.length > 5) {
    const top = expByCat.slice(0, 5);
    const rest = expByCat.slice(5);
    const otherTotal = rest.reduce((s, e) => s + e.total, 0);
    groupedExp = [...top, { category: 'Otros', total: otherTotal }];
  }
  const truncateCat = (c: string) => (c.length > 7 ? `${c.slice(0, 6)}…` : c);
  const expBarData = groupedExp.map((e, i) => ({
    value: e.total,
    label: truncateCat(e.category),
    frontColor: palette[i % palette.length],
    topLabelComponent: () => null,
  }));
  const barCount = Math.max(expBarData.length, 1);
  const barWidth = Math.max(
    18,
    Math.min(40, Math.floor((chartInnerWidth - 50) / barCount) - 8)
  );

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.colors.background }}>
      <ScrollView
        contentContainerStyle={{ padding: 14, paddingBottom: 90 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
        testID="dashboard-scroll"
      >
        {/* Header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14, gap: 10 }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ color: t.colors.textMuted, fontSize: 13, fontWeight: '600' }}>
              Hola{settings?.owner_name ? `, ${settings.owner_name}` : ''} 👋
            </Text>
            <Text
              testID="business-name"
              numberOfLines={1}
              style={{ color: t.colors.text, fontSize: 22, fontWeight: '800', marginTop: 2 }}
            >
              {greeting}
            </Text>
            <Text style={{ color: t.colors.textMuted, fontSize: 12, marginTop: 2 }}>
              {format(range.start, 'd MMM', { locale: es })} – {format(range.end, 'd MMM yyyy', { locale: es })}
            </Text>
          </View>
          <TouchableOpacity
            testID="header-settings"
            onPress={() => router.push('/settings')}
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: t.colors.surface,
              borderWidth: 1,
              borderColor: t.colors.border,
            }}
          >
            <Ionicons name="settings-outline" size={18} color={t.colors.text} />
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
              { label: 'Semana', value: 'week' },
              { label: 'Mes', value: 'month' },
              { label: 'Año', value: 'year' },
            ]}
          />
        </View>

        {/* Quick sale button */}
        <View style={{ marginBottom: 12 }}>
          <Button
            testID="quick-sale-btn"
            title="+ Venta rápida"
            onPress={() => setShowQuickSale(true)}
            icon="flash"
            size="lg"
          />
        </View>

        {/* KPIs — 2 columns grid */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <View style={{ flexBasis: '48%', flexGrow: 1, minWidth: 0 }}>
            <KpiCard
              testID="kpi-sales"
              label="Ventas"
              value={fc(data?.totalSales ?? 0)}
              icon="trending-up"
              color={t.colors.primary}
            />
          </View>
          <View style={{ flexBasis: '48%', flexGrow: 1, minWidth: 0 }}>
            <KpiCard
              testID="kpi-collected"
              label="Cobrado"
              value={fc(data?.totalCollected ?? 0)}
              icon="cash"
              color={t.colors.success}
            />
          </View>
          <View style={{ flexBasis: '48%', flexGrow: 1, minWidth: 0 }}>
            <KpiCard
              testID="kpi-pending"
              label="Pendiente"
              value={fc(data?.totalPending ?? 0)}
              icon="time"
              color={t.colors.warning}
            />
          </View>
          <View style={{ flexBasis: '48%', flexGrow: 1, minWidth: 0 }}>
            <KpiCard
              testID="kpi-expenses"
              label="Gastos"
              value={fc(data?.totalExpenses ?? 0)}
              icon="arrow-down"
              color={t.colors.error}
            />
          </View>
          <View style={{ flexBasis: '48%', flexGrow: 1, minWidth: 0 }}>
            <KpiCard
              testID="kpi-profit"
              label="Utilidad"
              value={fc(data?.estimatedProfit ?? 0)}
              icon="wallet"
              color={t.colors.info}
            />
          </View>
          <View style={{ flexBasis: '48%', flexGrow: 1, minWidth: 0 }}>
            <KpiCard
              testID="kpi-ticket"
              label="Ticket prom."
              value={fc(data?.averageTicket ?? 0)}
              icon="receipt"
            />
          </View>
          <View style={{ flexBasis: '48%', flexGrow: 1, minWidth: 0 }}>
            <KpiCard
              testID="kpi-count"
              label="Nº ventas"
              value={String(data?.salesCount ?? 0)}
              icon="cart"
            />
          </View>
          <View style={{ flexBasis: '48%', flexGrow: 1, minWidth: 0 }}>
            <KpiCard
              testID="kpi-margin"
              label="Margen"
              value={`${(data?.margin ?? 0).toFixed(1)}%`}
              icon="stats-chart"
            />
          </View>
        </View>

        {/* Goal */}
        {data?.goal ? (
          <Card style={{ marginTop: 14 }} testID="goal-card">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Ionicons name="flag" size={16} color={t.colors.primary} />
              <Text
                numberOfLines={1}
                style={{ color: t.colors.text, fontWeight: '700', flex: 1, minWidth: 0 }}
              >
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
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, gap: 8 }}>
              <Text
                style={{ color: t.colors.textMuted, fontSize: 11, flexShrink: 1 }}
                numberOfLines={1}
              >
                {fc(data.goal.achieved)} / {fc(data.goal.target)}
              </Text>
              <Text style={{ color: t.colors.textMuted, fontSize: 11 }} numberOfLines={1}>
                Falta {fc(data.goal.remaining)}
              </Text>
            </View>
            {data.goal.remaining > 0 ? (
              <Text style={{ color: t.colors.textMuted, fontSize: 11, marginTop: 4 }}>
                Promedio diario: {fc(data.goal.dailyAverageNeeded)} · {data.goal.daysLeft}{' '}
                {data.goal.daysLeft === 1 ? 'día' : 'días'} restantes
              </Text>
            ) : (
              <Text style={{ color: t.colors.success, fontSize: 12, marginTop: 4, fontWeight: '600' }}>
                ¡Meta cumplida! 🎉
              </Text>
            )}
          </Card>
        ) : null}

        {/* Alerts */}
        <SectionHeader
          title="Alertas"
          action={alerts.length > 5 ? (showAllAlerts ? 'Ver menos' : 'Ver todas') : undefined}
          onActionPress={() => setShowAllAlerts(!showAllAlerts)}
        />
        {alerts.length === 0 ? (
          <Card testID="alerts-empty">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Ionicons name="checkmark-circle" size={20} color={t.colors.success} />
              <Text style={{ color: t.colors.text, fontWeight: '600', flex: 1 }}>
                Todo está tranquilo por ahora.
              </Text>
            </View>
          </Card>
        ) : (
          <View style={{ gap: 8 }}>
            {(showAllAlerts ? alerts : alerts.slice(0, 5)).map((a) => (
              <AlertCard key={a.id} alert={a} onPress={() => router.push(a.actionRoute as any)} />
            ))}
          </View>
        )}

        {/* Monthly insights */}
        {monthly.length > 0 ? (
          <>
            <SectionHeader title="Resumen inteligente" />
            <Card testID="monthly-insights">
              <View style={{ gap: 10 }}>
                {monthly.map((mi) => (
                  <View key={mi.id} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
                    <Ionicons
                      name={mi.icon as any}
                      size={16}
                      color={
                        mi.positive === false
                          ? t.colors.error
                          : mi.positive === true
                          ? t.colors.success
                          : t.colors.primary
                      }
                      style={{ marginTop: 2 }}
                    />
                    <Text style={{ color: t.colors.text, fontSize: 14, flex: 1, lineHeight: 20 }}>
                      {mi.text}
                    </Text>
                  </View>
                ))}
              </View>
            </Card>
          </>
        ) : null}


        {/* Smart cards */}
        <SectionHeader title="Más detalles del periodo" />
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
              data?.topProductByRevenue ? formatCurrency(data.topProductByRevenue.revenue, currency) : ''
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
              data?.topCustomerByDebt ? formatCurrency(data.topCustomerByDebt.debt, currency) : 'Sin deudas'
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
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <OrderStatusPill label="Pendientes" count={data.ordersByStatus.pending} color={t.colors.warning} />
              <OrderStatusPill label="Preparando" count={data.ordersByStatus.preparing} color={t.colors.info} />
              <OrderStatusPill label="Entregados" count={data.ordersByStatus.delivered} color={t.colors.success} />
              <OrderStatusPill label="Cancelados" count={data.ordersByStatus.cancelled} color={t.colors.error} />
            </View>
          </>
        ) : null}

        {/* Sales chart */}
        {lineData.length > 1 ? (
          <>
            <SectionHeader title="Ventas por día" />
            <Card
              style={{ padding: 12, overflow: 'hidden' as any }}
            >
              <View
                onLayout={(e: LayoutChangeEvent) => {
                  const w = e.nativeEvent.layout.width;
                  if (Math.abs(w - chartCardWidth) > 1) setChartCardWidth(w);
                }}
              >
                {chartInnerWidth > 0 ? (
                  <LineChart
                    data={lineData}
                    width={chartInnerWidth}
                    height={170}
                    color={t.colors.primary}
                    thickness={3}
                    areaChart
                    startFillColor={t.colors.primary}
                    endFillColor={t.colors.primary}
                    startOpacity={0.25}
                    endOpacity={0.02}
                    noOfSections={4}
                    yAxisColor={'transparent'}
                    xAxisColor={t.colors.border}
                    rulesColor={t.colors.border}
                    rulesType="dashed"
                    yAxisTextStyle={{ color: t.colors.textMuted, fontSize: 9 }}
                    xAxisLabelTextStyle={{
                      color: t.colors.textMuted,
                      fontSize: 9,
                      width: 24,
                      textAlign: 'center',
                    }}
                    yAxisLabelWidth={Y_AXIS_LABEL_WIDTH}
                    formatYLabel={(v: string) => formatCurrencyCompact(parseFloat(v) || 0, currency).replace(/^\$\s?/, '')}
                    hideDataPoints={false}
                    dataPointsColor={t.colors.primary}
                    dataPointsRadius={3}
                    initialSpacing={8}
                    endSpacing={8}
                    spacing={lineSpacing}
                    isAnimated
                    animationDuration={500}
                    adjustToWidth
                  />
                ) : null}
              </View>
            </Card>
          </>
        ) : null}

        {/* Expenses by category */}
        {expBarData.length > 0 ? (
          <>
            <SectionHeader title="Gastos por categoría" />
            <Card style={{ padding: 12, overflow: 'hidden' as any }}>
              <View
                onLayout={(e: LayoutChangeEvent) => {
                  const w = e.nativeEvent.layout.width;
                  if (Math.abs(w - chartCardWidth) > 1) setChartCardWidth(w);
                }}
              >
                {chartInnerWidth > 0 ? (
                  <BarChart
                    data={expBarData}
                    width={chartInnerWidth}
                    height={170}
                    barWidth={barWidth}
                    noOfSections={4}
                    yAxisColor={'transparent'}
                    xAxisColor={t.colors.border}
                    rulesColor={t.colors.border}
                    rulesType="dashed"
                    yAxisTextStyle={{ color: t.colors.textMuted, fontSize: 9 }}
                    xAxisLabelTextStyle={{
                      color: t.colors.textMuted,
                      fontSize: 9,
                      width: barWidth + 8,
                      textAlign: 'center',
                    }}
                    yAxisLabelWidth={Y_AXIS_LABEL_WIDTH}
                    formatYLabel={(v: string) => formatCurrencyCompact(parseFloat(v) || 0, currency).replace(/^\$\s?/, '')}
                    isAnimated
                    animationDuration={500}
                    initialSpacing={8}
                    endSpacing={8}
                    spacing={Math.max(6, Math.floor(barWidth / 3))}
                    barBorderRadius={4}
                    adjustToWidth
                  />
                ) : null}
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                {groupedExp.map((e, i) => (
                  <View
                    key={`${e.category}-${i}`}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      paddingHorizontal: 6,
                      paddingVertical: 3,
                      backgroundColor: t.colors.surfaceAlt,
                      borderRadius: 999,
                    }}
                  >
                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: palette[i % palette.length] }} />
                    <Text
                      style={{ color: t.colors.text, fontSize: 11, fontWeight: '600' }}
                      numberOfLines={1}
                    >
                      {e.category}
                    </Text>
                    <Text style={{ color: t.colors.textMuted, fontSize: 11 }}>
                      {formatCurrencyCompact(e.total, currency)}
                    </Text>
                  </View>
                ))}
              </View>
            </Card>
          </>
        ) : null}

        {/* Insights (legacy short list) */}
      </ScrollView>

      <QuickSaleSheet
        visible={showQuickSale}
        onClose={() => setShowQuickSale(false)}
        onSaved={() => load()}
      />
    </SafeAreaView>
  );
}

function AlertCard({ alert, onPress }: { alert: BizAlert; onPress: () => void }) {
  const t = useTheme();
  const colorMap = {
    info: { bg: t.colors.infoBg, fg: t.colors.info },
    warning: { bg: t.colors.warningBg, fg: t.colors.warning },
    danger: { bg: t.colors.errorBg, fg: t.colors.error },
  };
  const c = colorMap[alert.level];
  return (
    <TouchableOpacity
      testID={`alert-${alert.id}`}
      onPress={onPress}
      activeOpacity={0.85}
      style={{
        backgroundColor: t.colors.surface,
        borderRadius: 14,
        padding: 12,
        borderWidth: 1,
        borderColor: t.colors.border,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
      }}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          backgroundColor: c.bg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name={alert.icon as any} size={18} color={c.fg} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ color: t.colors.text, fontWeight: '700', fontSize: 13 }} numberOfLines={1}>
          {alert.title}
        </Text>
        <Text style={{ color: t.colors.textMuted, fontSize: 12, lineHeight: 16 }} numberOfLines={2}>
          {alert.message}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={t.colors.textMuted} />
    </TouchableOpacity>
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
            width: 38,
            height: 38,
            borderRadius: 19,
            backgroundColor: iconColor + '22',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name={icon} size={18} color={iconColor} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            numberOfLines={1}
            style={{ color: t.colors.textMuted, fontSize: 12, fontWeight: '600' }}
          >
            {title}
          </Text>
          <Text
            style={{ color: t.colors.text, fontSize: 15, fontWeight: '700' }}
            numberOfLines={1}
          >
            {value}
          </Text>
          {secondary ? (
            <Text
              numberOfLines={1}
              style={{ color: t.colors.textMuted, fontSize: 12, marginTop: 2 }}
            >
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
        flexBasis: '48%',
        flexGrow: 1,
        minWidth: 0,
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
        <Text
          numberOfLines={1}
          style={{ color: t.colors.textMuted, fontSize: 12, fontWeight: '600', flex: 1, minWidth: 0 }}
        >
          {label}
        </Text>
      </View>
      <Text style={{ color: t.colors.text, fontSize: 22, fontWeight: '800' }}>{count}</Text>
    </View>
  );
}

