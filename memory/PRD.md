# Mi Negocio Local - PRD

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
