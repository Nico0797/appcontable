import { create } from 'zustand';
import { getDb } from '../db/database';

export interface BusinessSettings {
  id: number;
  business_name: string;
  owner_name: string;
  currency: string;
  business_type: string;
  primary_color: string;
  created_at: string;
  updated_at: string;
}

interface AppState {
  settings: BusinessSettings | null;
  refreshTick: number;
  setSettings: (s: BusinessSettings) => void;
  loadSettings: () => Promise<void>;
  triggerRefresh: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  settings: null,
  refreshTick: 0,
  setSettings: (s) => set({ settings: s }),
  loadSettings: async () => {
    const db = await getDb();
    const row = await db.getFirstAsync<BusinessSettings>(
      'SELECT * FROM business_settings WHERE id = 1'
    );
    if (row) set({ settings: row });
  },
  triggerRefresh: () => set((s) => ({ refreshTick: s.refreshTick + 1 })),
}));

export async function updateBusinessSettings(
  patch: Partial<Omit<BusinessSettings, 'id' | 'created_at' | 'updated_at'>>
): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();
  const current = await db.getFirstAsync<BusinessSettings>(
    'SELECT * FROM business_settings WHERE id = 1'
  );
  if (!current) return;
  const next = { ...current, ...patch, updated_at: now };
  await db.runAsync(
    `UPDATE business_settings
     SET business_name = ?, owner_name = ?, currency = ?, business_type = ?, primary_color = ?, updated_at = ?
     WHERE id = 1`,
    [
      next.business_name,
      next.owner_name,
      next.currency,
      next.business_type,
      next.primary_color,
      now,
    ]
  );
  useAppStore.getState().setSettings(next);
}
