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

    if (Platform.OS === 'web') {
      // Browser fallback
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mi-negocio-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      return { ok: true, message: 'Respaldo descargado' };
    }

    const fileUri = `${FileSystem.documentDirectory}mi-negocio-${Date.now()}.json`;
    await FileSystem.writeAsStringAsync(fileUri, json, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri, { mimeType: 'application/json' });
    }
    return { ok: true, message: 'Respaldo exportado' };
  } catch (e: any) {
    return { ok: false, message: `Error al exportar: ${e?.message ?? 'desconocido'}` };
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
    if (!parsed?.data) return { ok: false, message: 'Archivo inválido' };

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
