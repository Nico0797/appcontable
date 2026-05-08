export type BusinessKind = 'general' | 'products' | 'services' | 'food';

export interface BusinessKindConfig {
  kind: BusinessKind;
  label: string;
  productSingular: string;
  productPlural: string;
  newProductLabel: string;
  showStock: boolean;
  showLowStockAlerts: boolean;
  expenseCategories: string[];
}

export function normalizeBusinessKind(value?: string | null): BusinessKind {
  const v = (value ?? '').toLowerCase().trim();
  if (v === 'products' || v === 'productos' || v === 'producto') return 'products';
  if (v === 'services' || v === 'servicios' || v === 'servicio') return 'services';
  if (v === 'food' || v === 'comida' || v === 'alimentos') return 'food';
  return 'general';
}

const DEFAULT_EXPENSE_CATEGORIES = [
  'Insumos',
  'Transporte',
  'Arriendo',
  'Servicios',
  'Nómina',
  'Marketing',
  'Otro',
];

const FOOD_EXPENSE_CATEGORIES = [
  'Insumos',
  'Empaques',
  'Transporte',
  'Servicios',
  'Arriendo',
  'Nómina',
  'Marketing',
  'Otro',
];

const SERVICES_EXPENSE_CATEGORIES = [
  'Herramientas',
  'Transporte',
  'Servicios',
  'Arriendo',
  'Nómina',
  'Marketing',
  'Otro',
];

export function getBusinessKindConfig(value?: string | null): BusinessKindConfig {
  const kind = normalizeBusinessKind(value);
  switch (kind) {
    case 'services':
      return {
        kind,
        label: 'Servicios',
        productSingular: 'Servicio',
        productPlural: 'Servicios',
        newProductLabel: 'Nuevo servicio',
        showStock: false,
        showLowStockAlerts: false,
        expenseCategories: SERVICES_EXPENSE_CATEGORIES,
      };
    case 'food':
      return {
        kind,
        label: 'Comida / alimentos',
        productSingular: 'Producto',
        productPlural: 'Productos',
        newProductLabel: 'Nuevo producto',
        showStock: true,
        showLowStockAlerts: true,
        expenseCategories: FOOD_EXPENSE_CATEGORIES,
      };
    case 'products':
      return {
        kind,
        label: 'Productos',
        productSingular: 'Producto',
        productPlural: 'Productos',
        newProductLabel: 'Nuevo producto',
        showStock: true,
        showLowStockAlerts: true,
        expenseCategories: DEFAULT_EXPENSE_CATEGORIES,
      };
    case 'general':
    default:
      return {
        kind: 'general',
        label: 'General',
        productSingular: 'Producto',
        productPlural: 'Productos',
        newProductLabel: 'Nuevo producto',
        showStock: true,
        showLowStockAlerts: true,
        expenseCategories: DEFAULT_EXPENSE_CATEGORIES,
      };
  }
}
