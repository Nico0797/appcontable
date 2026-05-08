import { getDb } from './database';

// ===================== TYPES =====================

export interface Customer {
  id: number;
  name: string;
  phone: string;
  address: string;
  notes: string;
  active: number;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: number;
  name: string;
  sku: string;
  price: number;
  cost: number;
  stock: number;
  active: number;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface Sale {
  id: number;
  sale_date: string;
  customer_id: number | null;
  subtotal: number;
  discount: number;
  total: number;
  paid_amount: number;
  payment_status: 'paid' | 'partial' | 'pending';
  payment_method: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface SaleItem {
  id: number;
  sale_id: number;
  product_id: number | null;
  product_name_snapshot: string;
  quantity: number;
  unit_price: number;
  unit_cost: number;
  line_total: number;
  line_profit: number;
}

export interface Payment {
  id: number;
  sale_id: number;
  customer_id: number | null;
  amount: number;
  payment_date: string;
  payment_method: string;
  notes: string;
  created_at: string;
}

export interface Expense {
  id: number;
  expense_date: string;
  category: string;
  amount: number;
  payment_method: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: number;
  order_date: string;
  customer_id: number | null;
  customer_name_snapshot: string;
  status: 'pending' | 'preparing' | 'delivered' | 'cancelled';
  delivery_date: string | null;
  subtotal: number;
  discount: number;
  total: number;
  notes: string;
  converted_sale_id: number | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number | null;
  product_name_snapshot: string;
  quantity: number;
  unit_price: number;
  line_total: number;
}

export interface SalesGoal {
  id: number;
  title: string;
  period_type: 'daily' | 'weekly' | 'monthly' | 'custom';
  start_date: string;
  end_date: string;
  target_amount: number;
  active: number;
  created_at: string;
  updated_at: string;
}

const now = () => new Date().toISOString();

// ===================== CUSTOMERS =====================

export async function listCustomers(search: string = ''): Promise<Customer[]> {
  const db = await getDb();
  if (search.trim()) {
    const q = `%${search.trim()}%`;
    return db.getAllAsync<Customer>(
      `SELECT * FROM customers WHERE name LIKE ? OR phone LIKE ? ORDER BY active DESC, name ASC`,
      [q, q]
    );
  }
  return db.getAllAsync<Customer>('SELECT * FROM customers ORDER BY active DESC, name ASC');
}

export async function getCustomer(id: number): Promise<Customer | null> {
  const db = await getDb();
  return (await db.getFirstAsync<Customer>('SELECT * FROM customers WHERE id = ?', [id])) ?? null;
}

export async function createCustomer(
  c: Omit<Customer, 'id' | 'created_at' | 'updated_at'>
): Promise<number> {
  const db = await getDb();
  const t = now();
  const r = await db.runAsync(
    `INSERT INTO customers (name, phone, address, notes, active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [c.name, c.phone, c.address, c.notes, c.active, t, t]
  );
  return r.lastInsertRowId as number;
}

export async function updateCustomer(id: number, c: Partial<Customer>): Promise<void> {
  const db = await getDb();
  const cur = await getCustomer(id);
  if (!cur) return;
  const next = { ...cur, ...c };
  await db.runAsync(
    `UPDATE customers SET name=?, phone=?, address=?, notes=?, active=?, updated_at=? WHERE id=?`,
    [next.name, next.phone, next.address, next.notes, next.active, now(), id]
  );
}

export async function deleteCustomer(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM customers WHERE id = ?', [id]);
}

export async function getCustomerBalance(customerId: number): Promise<number> {
  const db = await getDb();
  const r = await db.getFirstAsync<{ pending: number }>(
    `SELECT COALESCE(SUM(total - paid_amount), 0) as pending
     FROM sales WHERE customer_id = ? AND payment_status != 'paid'`,
    [customerId]
  );
  return r?.pending ?? 0;
}

// ===================== PRODUCTS =====================

export async function listProducts(search: string = ''): Promise<Product[]> {
  const db = await getDb();
  if (search.trim()) {
    const q = `%${search.trim()}%`;
    return db.getAllAsync<Product>(
      `SELECT * FROM products WHERE name LIKE ? OR sku LIKE ? ORDER BY active DESC, name ASC`,
      [q, q]
    );
  }
  return db.getAllAsync<Product>('SELECT * FROM products ORDER BY active DESC, name ASC');
}

export async function getProduct(id: number): Promise<Product | null> {
  const db = await getDb();
  return (await db.getFirstAsync<Product>('SELECT * FROM products WHERE id = ?', [id])) ?? null;
}

export async function createProduct(
  p: Omit<Product, 'id' | 'created_at' | 'updated_at'>
): Promise<number> {
  const db = await getDb();
  const t = now();
  const r = await db.runAsync(
    `INSERT INTO products (name, sku, price, cost, stock, active, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [p.name, p.sku, p.price, p.cost, p.stock, p.active, p.notes, t, t]
  );
  return r.lastInsertRowId as number;
}

export async function updateProduct(id: number, p: Partial<Product>): Promise<void> {
  const db = await getDb();
  const cur = await getProduct(id);
  if (!cur) return;
  const next = { ...cur, ...p };
  await db.runAsync(
    `UPDATE products SET name=?, sku=?, price=?, cost=?, stock=?, active=?, notes=?, updated_at=? WHERE id=?`,
    [next.name, next.sku, next.price, next.cost, next.stock, next.active, next.notes, now(), id]
  );
}

export async function deleteProduct(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM products WHERE id = ?', [id]);
}

// ===================== SALES =====================

export interface NewSaleItemInput {
  product_id: number | null;
  product_name_snapshot: string;
  quantity: number;
  unit_price: number;
  unit_cost: number;
}

export interface NewSaleInput {
  sale_date: string;
  customer_id: number | null;
  discount: number;
  payment_method: string;
  paid_amount: number;
  notes: string;
  items: NewSaleItemInput[];
}

function computePaymentStatus(total: number, paid: number): 'paid' | 'partial' | 'pending' {
  if (paid <= 0) return 'pending';
  if (paid >= total - 0.001) return 'paid';
  return 'partial';
}

export async function createSale(input: NewSaleInput): Promise<number> {
  const db = await getDb();
  let saleId = 0;
  await db.withTransactionAsync(async () => {
    const subtotal = input.items.reduce((s, it) => s + it.unit_price * it.quantity, 0);
    const total = Math.max(0, subtotal - input.discount);
    const paid = Math.min(input.paid_amount, total);
    const status = computePaymentStatus(total, paid);
    const t = now();
    const r = await db.runAsync(
      `INSERT INTO sales (sale_date, customer_id, subtotal, discount, total, paid_amount, payment_status, payment_method, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.sale_date,
        input.customer_id,
        subtotal,
        input.discount,
        total,
        paid,
        status,
        input.payment_method,
        input.notes,
        t,
        t,
      ]
    );
    saleId = r.lastInsertRowId as number;

    for (const it of input.items) {
      const lineTotal = it.unit_price * it.quantity;
      const lineProfit = (it.unit_price - it.unit_cost) * it.quantity;
      await db.runAsync(
        `INSERT INTO sale_items (sale_id, product_id, product_name_snapshot, quantity, unit_price, unit_cost, line_total, line_profit)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          saleId,
          it.product_id,
          it.product_name_snapshot,
          it.quantity,
          it.unit_price,
          it.unit_cost,
          lineTotal,
          lineProfit,
        ]
      );
      if (it.product_id) {
        await db.runAsync('UPDATE products SET stock = stock - ? WHERE id = ?', [
          it.quantity,
          it.product_id,
        ]);
      }
    }

    if (paid > 0) {
      await db.runAsync(
        `INSERT INTO payments (sale_id, customer_id, amount, payment_date, payment_method, notes, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [saleId, input.customer_id, paid, input.sale_date, input.payment_method, '', t]
      );
    }
  });
  return saleId;
}

export interface SaleListRow extends Sale {
  customer_name: string | null;
  item_count: number;
}

export async function listSales(opts: {
  search?: string;
  status?: 'all' | 'paid' | 'partial' | 'pending';
  startDate?: string;
  endDate?: string;
  customerId?: number;
  productId?: number;
  limit?: number;
} = {}): Promise<SaleListRow[]> {
  const db = await getDb();
  const where: string[] = [];
  const params: any[] = [];
  if (opts.status && opts.status !== 'all') {
    where.push('s.payment_status = ?');
    params.push(opts.status);
  }
  if (opts.startDate) {
    where.push('s.sale_date >= ?');
    params.push(opts.startDate);
  }
  if (opts.endDate) {
    where.push('s.sale_date <= ?');
    params.push(opts.endDate);
  }
  if (opts.customerId) {
    where.push('s.customer_id = ?');
    params.push(opts.customerId);
  }
  if (opts.productId) {
    where.push('EXISTS (SELECT 1 FROM sale_items si WHERE si.sale_id = s.id AND si.product_id = ?)');
    params.push(opts.productId);
  }
  if (opts.search && opts.search.trim()) {
    const q = `%${opts.search.trim()}%`;
    where.push(
      '(c.name LIKE ? OR EXISTS (SELECT 1 FROM sale_items si WHERE si.sale_id = s.id AND si.product_name_snapshot LIKE ?))'
    );
    params.push(q, q);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const limitSql = opts.limit ? `LIMIT ${opts.limit}` : '';
  return db.getAllAsync<SaleListRow>(
    `SELECT s.*, c.name as customer_name,
      (SELECT COUNT(*) FROM sale_items si WHERE si.sale_id = s.id) as item_count
     FROM sales s
     LEFT JOIN customers c ON c.id = s.customer_id
     ${whereSql}
     ORDER BY s.sale_date DESC, s.id DESC
     ${limitSql}`,
    params
  );
}

export async function getSale(id: number): Promise<Sale | null> {
  const db = await getDb();
  return (await db.getFirstAsync<Sale>('SELECT * FROM sales WHERE id = ?', [id])) ?? null;
}

export async function getSaleItems(saleId: number): Promise<SaleItem[]> {
  const db = await getDb();
  return db.getAllAsync<SaleItem>(
    'SELECT * FROM sale_items WHERE sale_id = ? ORDER BY id',
    [saleId]
  );
}

export async function getSalePayments(saleId: number): Promise<Payment[]> {
  const db = await getDb();
  return db.getAllAsync<Payment>(
    'SELECT * FROM payments WHERE sale_id = ? ORDER BY payment_date DESC, id DESC',
    [saleId]
  );
}

export async function deleteSale(id: number): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    const items = await db.getAllAsync<SaleItem>(
      'SELECT * FROM sale_items WHERE sale_id = ?',
      [id]
    );
    for (const it of items) {
      if (it.product_id) {
        await db.runAsync('UPDATE products SET stock = stock + ? WHERE id = ?', [
          it.quantity,
          it.product_id,
        ]);
      }
    }
    await db.runAsync('DELETE FROM sales WHERE id = ?', [id]);
  });
}

// ===================== PAYMENTS =====================

export async function addPayment(input: {
  sale_id: number;
  amount: number;
  payment_date: string;
  payment_method: string;
  notes: string;
}): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    const sale = await db.getFirstAsync<Sale>('SELECT * FROM sales WHERE id = ?', [
      input.sale_id,
    ]);
    if (!sale) throw new Error('Venta no encontrada');
    const remaining = sale.total - sale.paid_amount;
    if (input.amount <= 0) throw new Error('El abono debe ser mayor a 0');
    if (input.amount > remaining + 0.001)
      throw new Error('El abono no puede ser mayor al saldo pendiente');
    const t = now();
    await db.runAsync(
      `INSERT INTO payments (sale_id, customer_id, amount, payment_date, payment_method, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        input.sale_id,
        sale.customer_id,
        input.amount,
        input.payment_date,
        input.payment_method,
        input.notes,
        t,
      ]
    );
    const newPaid = sale.paid_amount + input.amount;
    const newStatus = computePaymentStatus(sale.total, newPaid);
    await db.runAsync(
      'UPDATE sales SET paid_amount = ?, payment_status = ?, updated_at = ? WHERE id = ?',
      [newPaid, newStatus, t, input.sale_id]
    );
  });
}

export async function listPaymentsByCustomer(customerId: number): Promise<Payment[]> {
  const db = await getDb();
  return db.getAllAsync<Payment>(
    'SELECT * FROM payments WHERE customer_id = ? ORDER BY payment_date DESC, id DESC',
    [customerId]
  );
}

// ===================== EXPENSES =====================

export async function listExpenses(opts: {
  startDate?: string;
  endDate?: string;
  category?: string;
} = {}): Promise<Expense[]> {
  const db = await getDb();
  const where: string[] = [];
  const params: any[] = [];
  if (opts.startDate) {
    where.push('expense_date >= ?');
    params.push(opts.startDate);
  }
  if (opts.endDate) {
    where.push('expense_date <= ?');
    params.push(opts.endDate);
  }
  if (opts.category && opts.category !== 'Todas') {
    where.push('category = ?');
    params.push(opts.category);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  return db.getAllAsync<Expense>(
    `SELECT * FROM expenses ${whereSql} ORDER BY expense_date DESC, id DESC`,
    params
  );
}

export async function getExpense(id: number): Promise<Expense | null> {
  const db = await getDb();
  return (await db.getFirstAsync<Expense>('SELECT * FROM expenses WHERE id = ?', [id])) ?? null;
}

export async function createExpense(
  e: Omit<Expense, 'id' | 'created_at' | 'updated_at'>
): Promise<number> {
  const db = await getDb();
  const t = now();
  const r = await db.runAsync(
    `INSERT INTO expenses (expense_date, category, amount, payment_method, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [e.expense_date, e.category, e.amount, e.payment_method, e.notes, t, t]
  );
  return r.lastInsertRowId as number;
}

export async function updateExpense(id: number, e: Partial<Expense>): Promise<void> {
  const db = await getDb();
  const cur = await getExpense(id);
  if (!cur) return;
  const next = { ...cur, ...e };
  await db.runAsync(
    `UPDATE expenses SET expense_date=?, category=?, amount=?, payment_method=?, notes=?, updated_at=? WHERE id=?`,
    [next.expense_date, next.category, next.amount, next.payment_method, next.notes, now(), id]
  );
}

export async function deleteExpense(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM expenses WHERE id = ?', [id]);
}

// ===================== ORDERS =====================

export interface NewOrderItemInput {
  product_id: number | null;
  product_name_snapshot: string;
  quantity: number;
  unit_price: number;
}

export interface NewOrderInput {
  order_date: string;
  customer_id: number | null;
  customer_name_snapshot: string;
  status: 'pending' | 'preparing' | 'delivered' | 'cancelled';
  delivery_date: string | null;
  discount: number;
  notes: string;
  items: NewOrderItemInput[];
}

export async function createOrder(input: NewOrderInput): Promise<number> {
  const db = await getDb();
  const subtotal = input.items.reduce((s, it) => s + it.unit_price * it.quantity, 0);
  const total = Math.max(0, subtotal - input.discount);
  const t = now();
  let id = 0;
  await db.withTransactionAsync(async () => {
    const r = await db.runAsync(
      `INSERT INTO orders (order_date, customer_id, customer_name_snapshot, status, delivery_date, subtotal, discount, total, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.order_date,
        input.customer_id,
        input.customer_name_snapshot,
        input.status,
        input.delivery_date,
        subtotal,
        input.discount,
        total,
        input.notes,
        t,
        t,
      ]
    );
    id = r.lastInsertRowId as number;
    for (const it of input.items) {
      await db.runAsync(
        `INSERT INTO order_items (order_id, product_id, product_name_snapshot, quantity, unit_price, line_total)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          id,
          it.product_id,
          it.product_name_snapshot,
          it.quantity,
          it.unit_price,
          it.unit_price * it.quantity,
        ]
      );
    }
  });
  return id;
}

export async function listOrders(status?: string): Promise<Order[]> {
  const db = await getDb();
  if (status && status !== 'all') {
    return db.getAllAsync<Order>(
      'SELECT * FROM orders WHERE status = ? ORDER BY order_date DESC, id DESC',
      [status]
    );
  }
  return db.getAllAsync<Order>('SELECT * FROM orders ORDER BY order_date DESC, id DESC');
}

export async function getOrder(id: number): Promise<Order | null> {
  const db = await getDb();
  return (await db.getFirstAsync<Order>('SELECT * FROM orders WHERE id = ?', [id])) ?? null;
}

export async function getOrderItems(orderId: number): Promise<OrderItem[]> {
  const db = await getDb();
  return db.getAllAsync<OrderItem>(
    'SELECT * FROM order_items WHERE order_id = ? ORDER BY id',
    [orderId]
  );
}

export async function updateOrderStatus(
  id: number,
  status: 'pending' | 'preparing' | 'delivered' | 'cancelled'
): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?', [
    status,
    now(),
    id,
  ]);
}

export async function deleteOrder(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM orders WHERE id = ?', [id]);
}

export async function convertOrderToSale(
  orderId: number,
  options: { paid_amount?: number; payment_method?: string } = {}
): Promise<number> {
  const db = await getDb();
  const order = await getOrder(orderId);
  if (!order) throw new Error('Pedido no encontrado');
  if (order.converted_sale_id) throw new Error('Este pedido ya fue convertido en venta');
  if (order.status === 'cancelled') throw new Error('No se puede convertir un pedido cancelado');

  const items = await getOrderItems(orderId);

  // Get current product costs
  const itemsWithCost: NewSaleItemInput[] = [];
  for (const it of items) {
    let cost = 0;
    if (it.product_id) {
      const p = await db.getFirstAsync<{ cost: number }>(
        'SELECT cost FROM products WHERE id = ?',
        [it.product_id]
      );
      cost = p?.cost ?? 0;
    }
    itemsWithCost.push({
      product_id: it.product_id,
      product_name_snapshot: it.product_name_snapshot,
      quantity: it.quantity,
      unit_price: it.unit_price,
      unit_cost: cost,
    });
  }

  const saleId = await createSale({
    sale_date: new Date().toISOString(),
    customer_id: order.customer_id,
    discount: order.discount,
    payment_method: options.payment_method ?? 'cash',
    paid_amount: options.paid_amount ?? 0,
    notes: `Convertido del pedido #${orderId}`,
    items: itemsWithCost,
  });

  await db.runAsync(
    "UPDATE orders SET status = 'delivered', converted_sale_id = ?, updated_at = ? WHERE id = ?",
    [saleId, now(), orderId]
  );
  return saleId;
}

// ===================== GOALS =====================

export async function listGoals(): Promise<SalesGoal[]> {
  const db = await getDb();
  return db.getAllAsync<SalesGoal>(
    'SELECT * FROM sales_goals ORDER BY active DESC, start_date DESC'
  );
}

export async function getActiveGoal(): Promise<SalesGoal | null> {
  const db = await getDb();
  return (
    (await db.getFirstAsync<SalesGoal>(
      `SELECT * FROM sales_goals WHERE active = 1
       ORDER BY start_date DESC LIMIT 1`
    )) ?? null
  );
}

export async function createGoal(
  g: Omit<SalesGoal, 'id' | 'created_at' | 'updated_at'>
): Promise<number> {
  const db = await getDb();
  const t = now();
  const r = await db.runAsync(
    `INSERT INTO sales_goals (title, period_type, start_date, end_date, target_amount, active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [g.title, g.period_type, g.start_date, g.end_date, g.target_amount, g.active, t, t]
  );
  return r.lastInsertRowId as number;
}

export async function updateGoal(id: number, g: Partial<SalesGoal>): Promise<void> {
  const db = await getDb();
  const cur = await db.getFirstAsync<SalesGoal>(
    'SELECT * FROM sales_goals WHERE id = ?',
    [id]
  );
  if (!cur) return;
  const next = { ...cur, ...g };
  await db.runAsync(
    `UPDATE sales_goals SET title=?, period_type=?, start_date=?, end_date=?, target_amount=?, active=?, updated_at=? WHERE id=?`,
    [
      next.title,
      next.period_type,
      next.start_date,
      next.end_date,
      next.target_amount,
      next.active,
      now(),
      id,
    ]
  );
}

export async function deleteGoal(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM sales_goals WHERE id = ?', [id]);
}
