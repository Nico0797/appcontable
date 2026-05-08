import { getDb } from '../db/database';
import {
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
  format,
  eachDayOfInterval,
  differenceInDays,
} from 'date-fns';

export type PeriodKey = 'today' | 'week' | 'month' | 'year' | 'custom';

export interface PeriodRange {
  start: Date;
  end: Date;
  label: string;
}

export function getPeriodRange(
  period: PeriodKey,
  custom?: { start: Date; end: Date }
): PeriodRange {
  const now = new Date();
  switch (period) {
    case 'today':
      return { start: startOfDay(now), end: endOfDay(now), label: 'Hoy' };
    case 'week':
      return {
        start: startOfWeek(now, { weekStartsOn: 1 }),
        end: endOfWeek(now, { weekStartsOn: 1 }),
        label: 'Esta semana',
      };
    case 'month':
      return { start: startOfMonth(now), end: endOfMonth(now), label: 'Este mes' };
    case 'year':
      return { start: startOfYear(now), end: endOfYear(now), label: 'Este año' };
    case 'custom':
      if (custom) return { start: custom.start, end: custom.end, label: 'Personalizado' };
      return { start: startOfMonth(now), end: endOfMonth(now), label: 'Este mes' };
  }
}

export function rangeToISO(r: PeriodRange): { startISO: string; endISO: string } {
  return { startISO: r.start.toISOString(), endISO: r.end.toISOString() };
}

export interface DashboardData {
  totalSales: number;
  totalCollected: number;
  totalPending: number;
  totalExpenses: number;
  estimatedProfit: number;
  salesCount: number;
  averageTicket: number;
  productsSold: number;
  margin: number;
  topProductByQty: { name: string; qty: number } | null;
  topProductByRevenue: { name: string; revenue: number } | null;
  topCustomerByPurchases: { name: string; total: number } | null;
  topCustomerByDebt: { name: string; debt: number } | null;
  bestDay: { date: string; total: number } | null;
  topExpenseCategory: { category: string; total: number } | null;
  ordersByStatus: { pending: number; preparing: number; delivered: number; cancelled: number };
  salesByDay: { day: string; total: number }[];
  expensesByCategory: { category: string; total: number }[];
  goal: {
    id: number;
    title: string;
    target: number;
    achieved: number;
    percent: number;
    remaining: number;
    dailyAverageNeeded: number;
    daysLeft: number;
    start_date: string;
    end_date: string;
  } | null;
}

export async function computeDashboard(period: PeriodRange): Promise<DashboardData> {
  const db = await getDb();
  const startISO = period.start.toISOString();
  const endISO = period.end.toISOString();
  const startDate = format(period.start, 'yyyy-MM-dd');
  const endDate = format(period.end, 'yyyy-MM-dd');

  const salesAgg = await db.getFirstAsync<{
    totalSales: number;
    totalCollected: number;
    totalPending: number;
    salesCount: number;
  }>(
    `SELECT
      COALESCE(SUM(total), 0) as totalSales,
      COALESCE(SUM(paid_amount), 0) as totalCollected,
      COALESCE(SUM(total - paid_amount), 0) as totalPending,
      COUNT(*) as salesCount
     FROM sales WHERE sale_date >= ? AND sale_date <= ?`,
    [startISO, endISO]
  );

  const itemsAgg = await db.getFirstAsync<{ productsSold: number; profit: number; revenue: number; cost: number }>(
    `SELECT
      COALESCE(SUM(si.quantity), 0) as productsSold,
      COALESCE(SUM(si.line_profit), 0) as profit,
      COALESCE(SUM(si.line_total), 0) as revenue,
      COALESCE(SUM(si.unit_cost * si.quantity), 0) as cost
     FROM sale_items si
     INNER JOIN sales s ON s.id = si.sale_id
     WHERE s.sale_date >= ? AND s.sale_date <= ?`,
    [startISO, endISO]
  );

  const expAgg = await db.getFirstAsync<{ totalExpenses: number }>(
    `SELECT COALESCE(SUM(amount), 0) as totalExpenses
     FROM expenses WHERE expense_date >= ? AND expense_date <= ?`,
    [startDate, endDate]
  );

  const totalSales = salesAgg?.totalSales ?? 0;
  const totalCollected = salesAgg?.totalCollected ?? 0;
  const totalPending = salesAgg?.totalPending ?? 0;
  const salesCount = salesAgg?.salesCount ?? 0;
  const totalExpenses = expAgg?.totalExpenses ?? 0;
  const productsSold = itemsAgg?.productsSold ?? 0;
  const grossProfit = itemsAgg?.profit ?? 0;
  const revenue = itemsAgg?.revenue ?? 0;
  const estimatedProfit = grossProfit - totalExpenses;
  const margin = revenue > 0 ? (grossProfit / revenue) * 100 : 0;
  const averageTicket = salesCount > 0 ? totalSales / salesCount : 0;

  const topQty = await db.getFirstAsync<{ name: string; qty: number }>(
    `SELECT si.product_name_snapshot as name, SUM(si.quantity) as qty
     FROM sale_items si INNER JOIN sales s ON s.id = si.sale_id
     WHERE s.sale_date >= ? AND s.sale_date <= ?
     GROUP BY si.product_name_snapshot ORDER BY qty DESC LIMIT 1`,
    [startISO, endISO]
  );

  const topRev = await db.getFirstAsync<{ name: string; revenue: number }>(
    `SELECT si.product_name_snapshot as name, SUM(si.line_total) as revenue
     FROM sale_items si INNER JOIN sales s ON s.id = si.sale_id
     WHERE s.sale_date >= ? AND s.sale_date <= ?
     GROUP BY si.product_name_snapshot ORDER BY revenue DESC LIMIT 1`,
    [startISO, endISO]
  );

  const topCust = await db.getFirstAsync<{ name: string; total: number }>(
    `SELECT c.name as name, SUM(s.total) as total
     FROM sales s INNER JOIN customers c ON c.id = s.customer_id
     WHERE s.sale_date >= ? AND s.sale_date <= ?
     GROUP BY s.customer_id ORDER BY total DESC LIMIT 1`,
    [startISO, endISO]
  );

  const topDebt = await db.getFirstAsync<{ name: string; debt: number }>(
    `SELECT c.name as name, SUM(s.total - s.paid_amount) as debt
     FROM sales s INNER JOIN customers c ON c.id = s.customer_id
     WHERE s.payment_status != 'paid'
     GROUP BY s.customer_id ORDER BY debt DESC LIMIT 1`
  );

  const bestDay = await db.getFirstAsync<{ day: string; total: number }>(
    `SELECT substr(sale_date, 1, 10) as day, SUM(total) as total
     FROM sales WHERE sale_date >= ? AND sale_date <= ?
     GROUP BY day ORDER BY total DESC LIMIT 1`,
    [startISO, endISO]
  );

  const topExp = await db.getFirstAsync<{ category: string; total: number }>(
    `SELECT category, SUM(amount) as total
     FROM expenses WHERE expense_date >= ? AND expense_date <= ?
     GROUP BY category ORDER BY total DESC LIMIT 1`,
    [startDate, endDate]
  );

  const ordersByStatusRows = await db.getAllAsync<{ status: string; c: number }>(
    `SELECT status, COUNT(*) as c FROM orders GROUP BY status`
  );
  const ordersByStatus = { pending: 0, preparing: 0, delivered: 0, cancelled: 0 };
  for (const r of ordersByStatusRows) {
    if (r.status in ordersByStatus) (ordersByStatus as any)[r.status] = r.c;
  }

  // Sales by day
  const salesByDayRows = await db.getAllAsync<{ day: string; total: number }>(
    `SELECT substr(sale_date, 1, 10) as day, COALESCE(SUM(total), 0) as total
     FROM sales WHERE sale_date >= ? AND sale_date <= ?
     GROUP BY day ORDER BY day ASC`,
    [startISO, endISO]
  );
  const dayMap = new Map(salesByDayRows.map((r) => [r.day, r.total]));
  const days = eachDayOfInterval({ start: period.start, end: period.end });
  // Cap to last 30 days
  const cappedDays = days.length > 30 ? days.slice(days.length - 30) : days;
  const salesByDay = cappedDays.map((d) => {
    const key = format(d, 'yyyy-MM-dd');
    return { day: key, total: dayMap.get(key) ?? 0 };
  });

  const expByCat = await db.getAllAsync<{ category: string; total: number }>(
    `SELECT category, SUM(amount) as total
     FROM expenses WHERE expense_date >= ? AND expense_date <= ?
     GROUP BY category ORDER BY total DESC`,
    [startDate, endDate]
  );

  // Active goal
  const goalRow = await db.getFirstAsync<{
    id: number;
    title: string;
    start_date: string;
    end_date: string;
    target_amount: number;
  }>(
    `SELECT id, title, start_date, end_date, target_amount FROM sales_goals
     WHERE active = 1 ORDER BY start_date DESC LIMIT 1`
  );

  let goal: DashboardData['goal'] = null;
  if (goalRow) {
    const gStartISO = `${goalRow.start_date}T00:00:00`;
    const gEndISO = `${goalRow.end_date}T23:59:59`;
    const ach = await db.getFirstAsync<{ total: number }>(
      `SELECT COALESCE(SUM(total), 0) as total FROM sales WHERE sale_date >= ? AND sale_date <= ?`,
      [gStartISO, gEndISO]
    );
    const achieved = ach?.total ?? 0;
    const percent = goalRow.target_amount > 0 ? (achieved / goalRow.target_amount) * 100 : 0;
    const remaining = Math.max(0, goalRow.target_amount - achieved);
    const today = new Date();
    const endD = new Date(gEndISO);
    const daysLeft = Math.max(1, differenceInDays(endD, today) + 1);
    const dailyAverageNeeded = remaining / daysLeft;
    goal = {
      id: goalRow.id,
      title: goalRow.title,
      target: goalRow.target_amount,
      achieved,
      percent: Math.min(100, percent),
      remaining,
      dailyAverageNeeded,
      daysLeft,
      start_date: goalRow.start_date,
      end_date: goalRow.end_date,
    };
  }

  return {
    totalSales,
    totalCollected,
    totalPending,
    totalExpenses,
    estimatedProfit,
    salesCount,
    averageTicket,
    productsSold,
    margin,
    topProductByQty: topQty ?? null,
    topProductByRevenue: topRev ?? null,
    topCustomerByPurchases: topCust ?? null,
    topCustomerByDebt: topDebt ?? null,
    bestDay: bestDay ?? null,
    topExpenseCategory: topExp ?? null,
    ordersByStatus,
    salesByDay,
    expensesByCategory: expByCat,
    goal,
  };
}

export interface CustomerDetailStats {
  totalPurchased: number;
  totalPaid: number;
  pendingBalance: number;
}

export async function getCustomerStats(customerId: number): Promise<CustomerDetailStats> {
  const db = await getDb();
  const r = await db.getFirstAsync<CustomerDetailStats & {
    totalPurchased: number;
    totalPaid: number;
    pendingBalance: number;
  }>(
    `SELECT
      COALESCE(SUM(total), 0) as totalPurchased,
      COALESCE(SUM(paid_amount), 0) as totalPaid,
      COALESCE(SUM(total - paid_amount), 0) as pendingBalance
     FROM sales WHERE customer_id = ?`,
    [customerId]
  );
  return {
    totalPurchased: r?.totalPurchased ?? 0,
    totalPaid: r?.totalPaid ?? 0,
    pendingBalance: r?.pendingBalance ?? 0,
  };
}

export interface ProductStats {
  totalSold: number;
  revenue: number;
  profit: number;
}

export async function getProductStats(productId: number): Promise<ProductStats> {
  const db = await getDb();
  const r = await db.getFirstAsync<ProductStats>(
    `SELECT
      COALESCE(SUM(quantity), 0) as totalSold,
      COALESCE(SUM(line_total), 0) as revenue,
      COALESCE(SUM(line_profit), 0) as profit
     FROM sale_items WHERE product_id = ?`,
    [productId]
  );
  return {
    totalSold: r?.totalSold ?? 0,
    revenue: r?.revenue ?? 0,
    profit: r?.profit ?? 0,
  };
}
