# Mi Negocio Local - PRD

## Iteration 3 — 5 nuevas funcionalidades (Feb 2026)

### Archivos creados
- `/app/frontend/src/utils/businessKind.ts` — `getBusinessKindConfig()`: mapea tipo de negocio (general/products/services/food) a labels (Producto vs Servicio), `showStock`, `showLowStockAlerts`, categorías de gastos sugeridas (food agrega "Empaques"; services usa "Herramientas").
- `/app/frontend/src/utils/insights.ts` — `computeAlerts()` (5 tipos: stock bajo ≤3, deuda cliente, meta en riesgo <85% del ritmo, gastos >40% ventas, pedidos pendientes) y `computeMonthlyInsights()` (7 mensajes con MoM real, fallback "Aún no hay suficientes datos").
- `/app/frontend/src/components/QuickSaleSheet.tsx` — Bottom sheet modal con producto/cantidad/precio/cliente/estado de pago/método/total grande/utilidad estimada. Validaciones completas (sin producto, qty>0, paid≤total, cliente requerido si parcial/pendiente, warning de stock).

### Archivos modificados
- `/app/frontend/app/(tabs)/index.tsx` — Botón "+ Venta rápida", sección "Alertas" con cards (info/warning/danger) tap-navigables, sección "Resumen inteligente" con 7 bullets MoM, renombrado "Más detalles del periodo" para evitar conflicto.
- `/app/frontend/app/(tabs)/ventas.tsx` — Botón "+ Venta rápida" arriba de la lista.
- `/app/frontend/app/(tabs)/productos.tsx` — Labels dinámicos (Productos/Servicios), oculta badge de stock cuando `showStock=false`.
- `/app/frontend/app/expenses/edit.tsx` — Categorías de gastos según tipo de negocio.
- `/app/frontend/app/settings/index.tsx` — Chips "Modo de la app" (General/Productos/Servicios/Comida) que sincroniza con campo libre.
- `/app/frontend/app/orders/[id].tsx` — Modal de conversión con FilterChips de estado (Pagada/Parcial/Pendiente), método y monto. Maneja conversión desde estados pending/preparing/delivered. Bloquea cancelled e idempotencia.
- `/app/frontend/src/db/queries.ts` — `convertOrderToSale(orderId, { paid_amount, payment_method })` ahora acepta parámetros de pago.

### Funcionalidades verificadas
1. ✅ **Venta rápida** desde Inicio + Ventas — abre, valida, guarda, dashboard se actualiza ($200K → $235K, 3 → 4 ventas, meta 20% → 24%).
2. ✅ **Alertas** — 3 alertas reales mostradas con seed data: 2 "Cliente con deuda" + 1 "Meta en riesgo" con cálculos correctos.
3. ✅ **Modo de tipo de negocio** — 4 chips funcionales que adaptan labels y categorías sin duplicar pantallas.
4. ✅ **Resumen inteligente mensual** — 7 mensajes en lenguaje simple con comparación MoM (fallback cuando no hay suficientes datos).
5. ✅ **Pedidos convertibles** — modal de conversión con elección de pago, idempotente, bloquea cancelled, soporta pending→delivered+convert.

### Validaciones aplicadas
- Cantidades > 0 en Quick Sale y formulario completo
- Paid ≤ total
- Cliente requerido si venta parcial/pendiente
- Stock warning con confirmación
- Pedido convertido no se convierte 2 veces (`converted_sale_id` guardado)
- Pedido cancelado no se puede convertir
- Borrado de datos con doble confirmación

### Migraciones
Todas idempotentes (`CREATE TABLE IF NOT EXISTS` + insertar registro de settings si no existe). `business_settings.business_type` ya existía. `orders.converted_sale_id` ya estaba en el schema desde la primera versión.

## Overview
"Mi Negocio Local" is a 100% offline mobile app (React Native + Expo + TypeScript) for managing a small business. No internet, no login, no remote backend, no subscriptions. All data is stored locally in SQLite. Spanish language. Default currency COP (configurable).

## Stack
- React Native + Expo (SDK 54) + TypeScript
- Expo Router (file-based) with bottom tabs + stack screens
- SQLite (`expo-sqlite`) for local persistence (with `wa-sqlite` for web)
- Zustand for global state
- `react-native-gifted-charts` + `expo-linear-gradient` for charts
- `expo-file-system` + `expo-document-picker` + `expo-sharing` for backup export/import
- `date-fns` (locale `es`) for dates

## Architecture
- `/app/frontend/src/db/database.ts` – SQLite init + schema
- `/app/frontend/src/db/seeds.ts` – seeds 2 customers, 3 products, 3 sales (paid/partial/pending), 2 expenses, 1 active monthly goal on first launch
- `/app/frontend/src/db/queries.ts` – CRUD + business logic for all entities
- `/app/frontend/src/utils/calculations.ts` – Dashboard, customer/product stats, period ranges
- `/app/frontend/src/utils/format.ts` – Currency (COP) + date helpers
- `/app/frontend/src/utils/backup.ts` – Export/import JSON backup
- `/app/frontend/src/store/store.ts` – Zustand store (settings + refresh tick)
- `/app/frontend/src/theme/theme.ts` – Light + dark themes (auto via `useColorScheme`)
- `/app/frontend/src/components/UI.tsx` – Card, Button, Input, Badge, FAB, EmptyState, KpiCard, FilterChips, SearchBar, ScreenHeader, SectionHeader
- `/app/frontend/src/components/Pickers.tsx` – CustomerPicker, ProductPicker modals
- `/app/frontend/app/_layout.tsx` – Root: DB init, seeds, theme provider, Stack
- `/app/frontend/app/(tabs)/` – Bottom tabs (Inicio, Ventas, Clientes, Productos, Más)
- `/app/frontend/app/sale/`, `customer/`, `product/`, `payment/`, `expenses/`, `orders/`, `goals/`, `settings/` – all CRUD/detail screens

## DB Schema (10 tables)
`business_settings`, `customers`, `products`, `sales`, `sale_items`, `payments`, `expenses`, `orders`, `order_items`, `sales_goals`, plus `app_meta` (seed flag).

## Features (all functional, real data)
1. **Dashboard (Inicio)**: Period filters (Hoy/Semana/Mes/Año), 9 KPI cards, smart cards (top product, top customer, debt customer, best day, top expense category), order status pills, sales-by-day line chart, expenses-by-category bar chart, active goal progress, plain-language insights.
2. **Ventas**: List with status filter + search, multi-product sale form with validations (qty>0, paid≤total, stock warning), discount, payment methods, partial payments, sale detail with items/payments/profit, delete with stock revert.
3. **Clientes**: List with "al día / debe" badges, balance preview, detail with stats, sales, payments, register payment shortcut, edit/delete.
4. **Productos**: List with margin/stock badges, detail with sales stats and recent sales, edit/delete.
5. **Gastos**: Period + category filters, total summary, by-category breakdown, CRUD.
6. **Pedidos**: Status filter, status transitions (pending → preparing → delivered → cancelled), convert delivered order to sale (creates sale + decrements stock, idempotent — no double conversion).
7. **Metas de ventas**: Daily/weekly/monthly/custom periods, real progress from sales, activate/deactivate, delete.
8. **Configuración**: Business name/owner/type, currency (COP/USD/MXN/ARS/EUR), 6 primary colors, JSON export/import via OS share/picker, reset all data with double confirmation, reload seeds.

## Calculations (all from local SQLite)
- Total sales/collected/pending, expenses, estimated profit (sum of `line_profit` − expenses), average ticket, products sold, margin %, top product by qty/revenue, top customer by purchases/debt, best day, sales-by-day, expenses-by-category, goal achievement + days left + daily target needed.

## Validations
- Sales: at least 1 item, qty > 0, paid ≤ total, stock warning (allows override)
- Payments: amount > 0, ≤ remaining
- Goals: end ≥ start, target > 0
- Required fields: customer/product name, expense amount, etc.

## Backup
- Export: serialize all 10 tables to JSON, share via OS sheet (mobile) or download (web)
- Import: parse JSON, replace all data inside a transaction

## Theme
- Auto light/dark via `useColorScheme`
- Configurable primary color stored in `business_settings`

## Currency
- Default COP with `$ 1.000.000` format using `toLocaleString('es-CO')`
- Configurable in Ajustes
