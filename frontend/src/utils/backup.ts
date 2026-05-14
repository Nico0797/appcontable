import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { Platform } from 'react-native';
import { getDb } from '../db/database';

const TABLES = [
  'business_settings',
  'customers',
  'products',
  'sales',
  'sale_items',
  'payments',
  'expenses',
  'orders',
  'order_items',
  'sales_goals',
];

function fileStamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
}

function csvEscape(value: any): string {
  if (value === null || value === undefined) return '';
  const s = String(value);
  if (/[",\n\r;]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function rowsToCsv(rows: any[], columns: string[]): string {
  const lines = [columns.join(',')];
  for (const r of rows) {
    lines.push(columns.map((c) => csvEscape(r[c])).join(','));
  }
  return lines.join('\n');
}

async function shareTextFile(filename: string, content: string, mime: string): Promise<{ ok: boolean; message: string }> {
  if (Platform.OS === 'web') {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    return { ok: true, message: `Descargado ${filename}` };
  }
  const fileUri = `${FileSystem.documentDirectory}${filename}`;
  await FileSystem.writeAsStringAsync(fileUri, content, {
    encoding: FileSystem.EncodingType.UTF8,
  });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(fileUri, { mimeType: mime });
  }
  return { ok: true, message: `Generado ${filename}` };
}

export async function exportBackup(): Promise<{ ok: boolean; message: string }> {
  try {
    const db = await getDb();
    const data: Record<string, any[]> = {};
    for (const table of TABLES) {
      data[table] = await db.getAllAsync(`SELECT * FROM ${table}`);
    }
    const payload = {
      app: 'Mi Negocio Local',
      version: 1,
      exported_at: new Date().toISOString(),
      data,
    };
    const json = JSON.stringify(payload, null, 2);
    return await shareTextFile(`mi-negocio-${fileStamp()}.json`, json, 'application/json');
  } catch (e: any) {
    return { ok: false, message: `Error al exportar: ${e?.message ?? 'desconocido'}` };
  }
}

export async function exportSalesCsv(): Promise<{ ok: boolean; message: string }> {
  try {
    const db = await getDb();
    const rows = await db.getAllAsync<any>(
      `SELECT s.id, s.sale_date, c.name as cliente, s.subtotal, s.discount, s.total, s.paid_amount,
              (s.total - s.paid_amount) as pendiente, s.payment_status, s.payment_method, s.notes
       FROM sales s LEFT JOIN customers c ON c.id = s.customer_id
       ORDER BY s.sale_date DESC`
    );
    const csv = rowsToCsv(rows, [
      'id', 'sale_date', 'cliente', 'subtotal', 'discount', 'total', 'paid_amount', 'pendiente', 'payment_status', 'payment_method', 'notes',
    ]);
    return await shareTextFile(`ventas-${fileStamp()}.csv`, csv, 'text/csv');
  } catch (e: any) {
    return { ok: false, message: `Error: ${e?.message ?? 'desconocido'}` };
  }
}

export async function exportExpensesCsv(): Promise<{ ok: boolean; message: string }> {
  try {
    const db = await getDb();
    const rows = await db.getAllAsync<any>(
      `SELECT id, expense_date, category, amount, payment_method, notes FROM expenses ORDER BY expense_date DESC`
    );
    const csv = rowsToCsv(rows, ['id', 'expense_date', 'category', 'amount', 'payment_method', 'notes']);
    return await shareTextFile(`gastos-${fileStamp()}.csv`, csv, 'text/csv');
  } catch (e: any) {
    return { ok: false, message: `Error: ${e?.message ?? 'desconocido'}` };
  }
}

export async function exportCustomersCsv(): Promise<{ ok: boolean; message: string }> {
  try {
    const db = await getDb();
    const rows = await db.getAllAsync<any>(
      `SELECT c.id, c.name, c.phone, c.address, c.notes, c.active,
              COALESCE((SELECT SUM(s.total) FROM sales s WHERE s.customer_id = c.id), 0) as total_comprado,
              COALESCE((SELECT SUM(s.paid_amount) FROM sales s WHERE s.customer_id = c.id), 0) as total_pagado,
              COALESCE((SELECT SUM(s.total - s.paid_amount) FROM sales s WHERE s.customer_id = c.id AND s.payment_status != 'paid'), 0) as saldo_pendiente
       FROM customers c ORDER BY c.name ASC`
    );
    const csv = rowsToCsv(rows, [
      'id', 'name', 'phone', 'address', 'notes', 'active', 'total_comprado', 'total_pagado', 'saldo_pendiente',
    ]);
    return await shareTextFile(`clientes-${fileStamp()}.csv`, csv, 'text/csv');
  } catch (e: any) {
    return { ok: false, message: `Error: ${e?.message ?? 'desconocido'}` };
  }
}

export async function exportProductsCsv(): Promise<{ ok: boolean; message: string }> {
  try {
    const db = await getDb();
    const rows = await db.getAllAsync<any>(
      `SELECT p.id, p.name, p.sku, p.price, p.cost, p.stock, p.active, p.notes,
              COALESCE((SELECT SUM(si.quantity) FROM sale_items si WHERE si.product_id = p.id), 0) as total_vendido,
              COALESCE((SELECT SUM(si.line_total) FROM sale_items si WHERE si.product_id = p.id), 0) as ingresos,
              COALESCE((SELECT SUM(si.line_profit) FROM sale_items si WHERE si.product_id = p.id), 0) as utilidad
       FROM products p ORDER BY p.name ASC`
    );
    const csv = rowsToCsv(rows, [
      'id', 'name', 'sku', 'price', 'cost', 'stock', 'active', 'notes', 'total_vendido', 'ingresos', 'utilidad',
    ]);
    return await shareTextFile(`productos-${fileStamp()}.csv`, csv, 'text/csv');
  } catch (e: any) {
    return { ok: false, message: `Error: ${e?.message ?? 'desconocido'}` };
  }
}

export async function importBackup(): Promise<{ ok: boolean; message: string }> {
  try {
    const res = await DocumentPicker.getDocumentAsync({
      type: 'application/json',
      copyToCacheDirectory: true,
    });
    if (res.canceled || !res.assets || res.assets.length === 0) {
      return { ok: false, message: 'Importación cancelada' };
    }
    const asset = res.assets[0];
    let json = '';
    if (Platform.OS === 'web' && (asset as any).file) {
      json = await (asset as any).file.text();
    } else {
      json = await FileSystem.readAsStringAsync(asset.uri, {
        encoding: FileSystem.EncodingType.UTF8,
      });
    }
    const parsed = JSON.parse(json);
    if (!parsed?.data || typeof parsed.data !== 'object') {
      return { ok: false, message: 'Archivo de respaldo inválido o corrupto' };
    }
    const hasAnyKnownTable = TABLES.some((t) => Array.isArray(parsed.data[t]));
    if (!hasAnyKnownTable) {
      return { ok: false, message: 'El archivo no parece un respaldo de Mi Negocio Local' };
    }

    const db = await getDb();
    await db.withTransactionAsync(async () => {
      // Clear all
      for (const t of [
        'sale_items',
        'payments',
        'sales',
        'order_items',
        'orders',
        'expenses',
        'sales_goals',
        'customers',
        'products',
      ]) {
        await db.runAsync(`DELETE FROM ${t}`);
      }

      // Restore in order
      for (const table of TABLES) {
        const rows = parsed.data[table] ?? [];
        if (table === 'business_settings' && rows.length > 0) {
          const r = rows[0];
          await db.runAsync(
            `INSERT OR REPLACE INTO business_settings
             (id, business_name, owner_name, currency, business_type, primary_color, created_at, updated_at)
             VALUES (1, ?, ?, ?, ?, ?, ?, ?)`,
            [
              r.business_name ?? 'Mi Negocio Local',
              r.owner_name ?? '',
              r.currency ?? 'COP',
              r.business_type ?? '',
              r.primary_color ?? '#2563EB',
              r.created_at ?? new Date().toISOString(),
              new Date().toISOString(),
            ]
          );
          continue;
        }
        for (const row of rows) {
          const cols = Object.keys(row);
          const placeholders = cols.map(() => '?').join(',');
          const values = cols.map((c) => row[c]);
          await db.runAsync(
            `INSERT OR REPLACE INTO ${table} (${cols.join(',')}) VALUES (${placeholders})`,
            values
          );
        }
      }
    });
    return { ok: true, message: 'Respaldo importado correctamente' };
  } catch (e: any) {
    return { ok: false, message: `Error al importar: ${e?.message ?? 'desconocido'}` };
  }
}
