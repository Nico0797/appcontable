import { getDb } from '../db/database';
import { startOfMonth, endOfMonth, subMonths, differenceInDays, getDaysInMonth } from 'date-fns';
import { listProducts } from '../db/queries';

export interface Alert {
  id: string;
  type: 'low_stock' | 'customer_debt' | 'goal_risk' | 'high_expenses' | 'pending_orders';
  level: 'info' | 'warning' | 'danger';
  icon: string;
  title: string;
  message: string;
  actionLabel: string;
  actionRoute: string;
}

export async function computeAlerts(opts: {
  showLowStock: boolean;
  lowStockThreshold?: number;
  debtThreshold?: number;
}): Promise<Alert[]> {
  const db = await getDb();
  const alerts: Alert[] = [];
  const lowStockTh = opts.lowStockThreshold ?? 3;
  const debtTh = opts.debtThreshold ?? 0;

  // A. Stock bajo
  if (opts.showLowStock) {
    const products = await listProducts();
    const low = products.filter((p) => p.active && p.stock <= lowStockTh).slice(0, 5);
    for (const p of low) {
      alerts.push({
        id: `stock-${p.id}`,
        type: 'low_stock',
        level: p.stock <= 0 ? 'danger' : 'warning',
        icon: 'cube',
        title: 'Stock bajo',
        message:
          p.stock <= 0
            ? `${p.name} está sin stock.`
            : `Te quedan ${p.stock} ${p.stock === 1 ? 'unidad' : 'unidades'} de ${p.name}.`,
        actionLabel: 'Ver producto',
        actionRoute: `/product/${p.id}`,
      });
    }
  }

  // B. Clientes con deuda
  const debtors = await db.getAllAsync<{ id: number; name: string; debt: number }>(
    `SELECT c.id, c.name, COALESCE(SUM(s.total - s.paid_amount), 0) as debt
     FROM customers c
     INNER JOIN sales s ON s.customer_id = c.id
     WHERE s.payment_status != 'paid'
     GROUP BY c.id
     HAVING debt > ?
     ORDER BY debt DESC LIMIT 5`,
    [debtTh]
  );
  for (const d of debtors) {
    alerts.push({
      id: `debt-${d.id}`,
      type: 'customer_debt',
      level: d.debt >= 100000 ? 'danger' : 'warning',
      icon: 'person',
      title: 'Cliente con deuda',
      message: `${d.name} tiene ${formatCop(d.debt)} pendiente por pagar.`,
      actionLabel: 'Ver cliente',
      actionRoute: `/customer/${d.id}`,
    });
  }

  // C. Meta en riesgo
  const goal = await db.getFirstAsync<{
    id: number;
    title: string;
    start_date: string;
    end_date: string;
    target_amount: number;
  }>(
    `SELECT id, title, start_date, end_date, target_amount FROM sales_goals WHERE active = 1 ORDER BY start_date DESC LIMIT 1`
  );
  if (goal) {
    const ach = await db.getFirstAsync<{ total: number }>(
      `SELECT COALESCE(SUM(total), 0) as total FROM sales WHERE sale_date >= ? AND sale_date <= ?`,
      [`${goal.start_date}T00:00:00`, `${goal.end_date}T23:59:59`]
    );
    const achieved = ach?.total ?? 0;
    const start = new Date(`${goal.start_date}T00:00:00`);
    const end = new Date(`${goal.end_date}T23:59:59`);
    const today = new Date();
    const totalDays = Math.max(1, differenceInDays(end, start) + 1);
    const elapsed = Math.max(0, Math.min(totalDays, differenceInDays(today, start) + 1));
    const expectedRatio = elapsed / totalDays;
    const expectedAmount = goal.target_amount * expectedRatio;
    const remaining = Math.max(0, goal.target_amount - achieved);
    if (today <= end && achieved < expectedAmount * 0.85 && remaining > 0) {
      alerts.push({
        id: `goal-${goal.id}`,
        type: 'goal_risk',
        level: 'warning',
        icon: 'flag',
        title: 'Meta en riesgo',
        message: `Tu meta "${goal.title}" va atrasada. Te faltan ${formatCop(remaining)}.`,
        actionLabel: 'Ver meta',
        actionRoute: '/goals',
      });
    }
  }

  // D. Gastos altos del mes
  const now = new Date();
  const startMonth = startOfMonth(now);
  const endMonth = endOfMonth(now);
  const sm = startMonth.toISOString().slice(0, 10);
  const em = endMonth.toISOString().slice(0, 10);
  const monthSales = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(total), 0) as total FROM sales WHERE sale_date >= ? AND sale_date <= ?`,
    [startMonth.toISOString(), endMonth.toISOString()]
  );
  const monthExpenses = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE expense_date >= ? AND expense_date <= ?`,
    [sm, em]
  );
  const sales = monthSales?.total ?? 0;
  const expenses = monthExpenses?.total ?? 0;
  if (sales > 0 && expenses / sales > 0.4) {
    alerts.push({
      id: `expenses-${sm}`,
      type: 'high_expenses',
      level: 'warning',
      icon: 'trending-down',
      title: 'Gastos altos',
      message: `Tus gastos del mes (${formatCop(expenses)}) superan el 40% de tus ventas.`,
      actionLabel: 'Ver gastos',
      actionRoute: '/expenses',
    });
  }

  // E. Pedidos pendientes
  const pendOrders = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) as c FROM orders WHERE status IN ('pending', 'preparing') AND converted_sale_id IS NULL`
  );
  const pCount = pendOrders?.c ?? 0;
  if (pCount > 0) {
    alerts.push({
      id: 'pending-orders',
      type: 'pending_orders',
      level: 'info',
      icon: 'clipboard',
      title: 'Pedidos por entregar',
      message:
        pCount === 1
          ? 'Tienes 1 pedido pendiente por entregar.'
          : `Tienes ${pCount} pedidos pendientes por entregar.`,
      actionLabel: 'Ver pedidos',
      actionRoute: '/orders',
    });
  }

  return alerts;
}

function formatCop(value: number): string {
  return `$ ${Math.round(value).toLocaleString('es-CO', { maximumFractionDigits: 0 })}`;
}

export interface MonthlyInsight {
  id: string;
  icon: string;
  text: string;
  positive?: boolean;
}

export async function computeMonthlyInsights(): Promise<MonthlyInsight[]> {
  const db = await getDb();
  const now = new Date();
  const thisStart = startOfMonth(now);
  const thisEnd = endOfMonth(now);
  const lastStart = startOfMonth(subMonths(now, 1));
  const lastEnd = endOfMonth(subMonths(now, 1));

  const insights: MonthlyInsight[] = [];

  const thisSales = await db.getFirstAsync<{ total: number; profit: number }>(
    `SELECT COALESCE(SUM(s.total), 0) as total,
            COALESCE((SELECT SUM(si.line_profit) FROM sale_items si INNER JOIN sales sa ON sa.id = si.sale_id WHERE sa.sale_date >= ? AND sa.sale_date <= ?), 0) as profit
     FROM sales s WHERE s.sale_date >= ? AND s.sale_date <= ?`,
    [thisStart.toISOString(), thisEnd.toISOString(), thisStart.toISOString(), thisEnd.toISOString()]
  );
  const lastSales = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(total), 0) as total FROM sales WHERE sale_date >= ? AND sale_date <= ?`,
    [lastStart.toISOString(), lastEnd.toISOString()]
  );
  const thisExpenses = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE expense_date >= ? AND expense_date <= ?`,
    [thisStart.toISOString().slice(0, 10), thisEnd.toISOString().slice(0, 10)]
  );

  const tSales = thisSales?.total ?? 0;
  const tProfit = thisSales?.profit ?? 0;
  const lSales = lastSales?.total ?? 0;
  const tExp = thisExpenses?.total ?? 0;
  const utility = tProfit - tExp;

  if (tSales > 0) {
    insights.push({
      id: 'sales',
      icon: 'trending-up',
      text: `Este mes has vendido ${formatCop(tSales)}.`,
    });
  } else {
    insights.push({
      id: 'sales',
      icon: 'trending-up',
      text: 'Este mes aún no tienes ventas registradas.',
    });
  }

  if (lSales > 0) {
    const diff = tSales - lSales;
    const pct = lSales > 0 ? (diff / lSales) * 100 : 0;
    if (Math.abs(diff) >= 1) {
      if (diff >= 0) {
        insights.push({
          id: 'mom',
          icon: 'arrow-up',
          positive: true,
          text: `Vas mejor que el mes pasado por ${formatCop(diff)} (+${pct.toFixed(0)}%).`,
        });
      } else {
        insights.push({
          id: 'mom',
          icon: 'arrow-down',
          positive: false,
          text: `Vas por debajo del mes pasado por ${formatCop(Math.abs(diff))} (${pct.toFixed(0)}%).`,
        });
      }
    }
  } else if (tSales > 0) {
    insights.push({
      id: 'mom',
      icon: 'information-circle',
      text: 'Aún no hay suficientes datos para comparar con el mes anterior.',
    });
  }

  const topProd = await db.getFirstAsync<{ name: string; qty: number }>(
    `SELECT si.product_name_snapshot as name, SUM(si.quantity) as qty
     FROM sale_items si INNER JOIN sales s ON s.id = si.sale_id
     WHERE s.sale_date >= ? AND s.sale_date <= ?
     GROUP BY si.product_name_snapshot ORDER BY qty DESC LIMIT 1`,
    [thisStart.toISOString(), thisEnd.toISOString()]
  );
  if (topProd?.name) {
    insights.push({
      id: 'top-prod',
      icon: 'star',
      text: `Tu producto más vendido fue ${topProd.name}.`,
    });
  }

  const topCust = await db.getFirstAsync<{ name: string; total: number }>(
    `SELECT c.name as name, SUM(s.total) as total
     FROM sales s INNER JOIN customers c ON c.id = s.customer_id
     WHERE s.sale_date >= ? AND s.sale_date <= ?
     GROUP BY s.customer_id ORDER BY total DESC LIMIT 1`,
    [thisStart.toISOString(), thisEnd.toISOString()]
  );
  if (topCust?.name) {
    insights.push({
      id: 'top-cust',
      icon: 'person',
      text: `Tu mejor cliente fue ${topCust.name}.`,
    });
  }

  const topExp = await db.getFirstAsync<{ category: string; total: number }>(
    `SELECT category, SUM(amount) as total FROM expenses WHERE expense_date >= ? AND expense_date <= ?
     GROUP BY category ORDER BY total DESC LIMIT 1`,
    [thisStart.toISOString().slice(0, 10), thisEnd.toISOString().slice(0, 10)]
  );
  if (topExp?.category) {
    insights.push({
      id: 'top-exp',
      icon: 'arrow-down',
      text: `Tu gasto más alto fue ${topExp.category} con ${formatCop(topExp.total)}.`,
    });
  }

  const pending = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(total - paid_amount), 0) as total FROM sales WHERE payment_status != 'paid'`
  );
  if ((pending?.total ?? 0) > 0) {
    insights.push({
      id: 'pending',
      icon: 'time',
      text: `Tienes ${formatCop(pending!.total)} pendiente por cobrar.`,
    });
  }

  const goal = await db.getFirstAsync<{ target_amount: number; start_date: string; end_date: string; title: string }>(
    `SELECT title, target_amount, start_date, end_date FROM sales_goals WHERE active = 1 ORDER BY start_date DESC LIMIT 1`
  );
  if (goal) {
    const ach = await db.getFirstAsync<{ total: number }>(
      `SELECT COALESCE(SUM(total), 0) as total FROM sales WHERE sale_date >= ? AND sale_date <= ?`,
      [`${goal.start_date}T00:00:00`, `${goal.end_date}T23:59:59`]
    );
    const remaining = Math.max(0, goal.target_amount - (ach?.total ?? 0));
    if (remaining > 0) {
      insights.push({
        id: 'goal',
        icon: 'flag',
        text: `Te falta ${formatCop(remaining)} para cumplir tu meta "${goal.title}".`,
      });
    } else {
      insights.push({ id: 'goal', icon: 'flag', text: `¡Cumpliste tu meta "${goal.title}"! 🎉`, positive: true });
    }
  }

  insights.push({
    id: 'utility',
    icon: 'wallet',
    text: `Tu utilidad estimada este mes es ${formatCop(utility)}.`,
    positive: utility >= 0,
  });

  return insights.slice(0, 7);
}
