import { getDb } from './database';
import { addDays, format, startOfMonth } from 'date-fns';

export async function maybeSeedInitialData(): Promise<boolean> {
  const db = await getDb();
  const meta = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM app_meta WHERE key = 'seeded'"
  );
  if (meta?.value === '1') return false;

  const customerCount = await db.getFirstAsync<{ c: number }>(
    'SELECT COUNT(*) as c FROM customers'
  );
  if ((customerCount?.c ?? 0) > 0) {
    await db.runAsync(
      "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('seeded', '1')"
    );
    return false;
  }

  const now = new Date().toISOString();
  const today = new Date();

  // Customers
  const c1 = await db.runAsync(
    `INSERT INTO customers (name, phone, address, notes, active, created_at, updated_at)
     VALUES (?, ?, ?, ?, 1, ?, ?)`,
    ['María González', '3001234567', 'Calle 10 #5-20', 'Cliente frecuente', now, now]
  );
  const c2 = await db.runAsync(
    `INSERT INTO customers (name, phone, address, notes, active, created_at, updated_at)
     VALUES (?, ?, ?, ?, 1, ?, ?)`,
    ['Carlos Pérez', '3009876543', 'Av. Siempre Viva 123', '', now, now]
  );

  // Products
  const p1 = await db.runAsync(
    `INSERT INTO products (name, sku, price, cost, stock, active, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)`,
    ['Camiseta básica', 'CAM-001', 35000, 15000, 25, '', now, now]
  );
  const p2 = await db.runAsync(
    `INSERT INTO products (name, sku, price, cost, stock, active, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)`,
    ['Pantalón jean', 'PAN-002', 80000, 40000, 10, '', now, now]
  );
  const p3 = await db.runAsync(
    `INSERT INTO products (name, sku, price, cost, stock, active, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)`,
    ['Gorra deportiva', 'GOR-003', 25000, 10000, 30, '', now, now]
  );

  // Sale 1: paid (today)
  const saleDate1 = format(today, "yyyy-MM-dd'T'HH:mm:ss");
  const s1 = await db.runAsync(
    `INSERT INTO sales (sale_date, customer_id, subtotal, discount, total, paid_amount, payment_status, payment_method, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 'paid', 'cash', '', ?, ?)`,
    [saleDate1, c1.lastInsertRowId, 70000, 0, 70000, 70000, now, now]
  );
  await db.runAsync(
    `INSERT INTO sale_items (sale_id, product_id, product_name_snapshot, quantity, unit_price, unit_cost, line_total, line_profit)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [s1.lastInsertRowId, p1.lastInsertRowId, 'Camiseta básica', 2, 35000, 15000, 70000, 40000]
  );
  await db.runAsync('UPDATE products SET stock = stock - 2 WHERE id = ?', [p1.lastInsertRowId]);

  // Sale 2: partial (yesterday)
  const saleDate2 = format(addDays(today, -1), "yyyy-MM-dd'T'HH:mm:ss");
  const s2 = await db.runAsync(
    `INSERT INTO sales (sale_date, customer_id, subtotal, discount, total, paid_amount, payment_status, payment_method, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 'partial', 'transfer', 'Abono inicial', ?, ?)`,
    [saleDate2, c2.lastInsertRowId, 80000, 0, 80000, 30000, now, now]
  );
  await db.runAsync(
    `INSERT INTO sale_items (sale_id, product_id, product_name_snapshot, quantity, unit_price, unit_cost, line_total, line_profit)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [s2.lastInsertRowId, p2.lastInsertRowId, 'Pantalón jean', 1, 80000, 40000, 80000, 40000]
  );
  await db.runAsync(
    `INSERT INTO payments (sale_id, customer_id, amount, payment_date, payment_method, notes, created_at)
     VALUES (?, ?, ?, ?, 'transfer', '', ?)`,
    [s2.lastInsertRowId, c2.lastInsertRowId, 30000, saleDate2, now]
  );
  await db.runAsync('UPDATE products SET stock = stock - 1 WHERE id = ?', [p2.lastInsertRowId]);

  // Sale 3: pending (3 days ago)
  const saleDate3 = format(addDays(today, -3), "yyyy-MM-dd'T'HH:mm:ss");
  const s3 = await db.runAsync(
    `INSERT INTO sales (sale_date, customer_id, subtotal, discount, total, paid_amount, payment_status, payment_method, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 'pending', 'cash', '', ?, ?)`,
    [saleDate3, c1.lastInsertRowId, 50000, 0, 50000, 0, now, now]
  );
  await db.runAsync(
    `INSERT INTO sale_items (sale_id, product_id, product_name_snapshot, quantity, unit_price, unit_cost, line_total, line_profit)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [s3.lastInsertRowId, p3.lastInsertRowId, 'Gorra deportiva', 2, 25000, 10000, 50000, 30000]
  );
  await db.runAsync('UPDATE products SET stock = stock - 2 WHERE id = ?', [p3.lastInsertRowId]);

  // Expenses
  await db.runAsync(
    `INSERT INTO expenses (expense_date, category, amount, payment_method, notes, created_at, updated_at)
     VALUES (?, 'Insumos', 50000, 'cash', 'Bolsas y empaques', ?, ?)`,
    [format(today, 'yyyy-MM-dd'), now, now]
  );
  await db.runAsync(
    `INSERT INTO expenses (expense_date, category, amount, payment_method, notes, created_at, updated_at)
     VALUES (?, 'Transporte', 15000, 'cash', '', ?, ?)`,
    [format(addDays(today, -2), 'yyyy-MM-dd'), now, now]
  );

  // Goal: monthly active
  const start = format(startOfMonth(today), 'yyyy-MM-dd');
  const end = format(addDays(startOfMonth(today), 30), 'yyyy-MM-dd');
  await db.runAsync(
    `INSERT INTO sales_goals (title, period_type, start_date, end_date, target_amount, active, created_at, updated_at)
     VALUES (?, 'monthly', ?, ?, ?, 1, ?, ?)`,
    ['Meta del mes', start, end, 1000000, now, now]
  );

  await db.runAsync(
    "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('seeded', '1')"
  );
  return true;
}
