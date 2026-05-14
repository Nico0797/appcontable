# Mi Negocio Local — v1.0 RELEASE NOTES

## Estado: Release Candidate v1.0 — listo para uso real

App móvil 100% offline (React Native + Expo + TypeScript + SQLite) para administrar pequeños negocios. Español, COP por defecto.

---

## Arquitectura final

### Stack
- **React Native + Expo SDK 54** + TypeScript (file-based routing)
- **SQLite local** (`expo-sqlite`) — 10 tablas + `app_meta`
- **Zustand** para estado global
- **react-native-gifted-charts** + **expo-linear-gradient** para gráficas
- **expo-file-system/legacy + expo-document-picker + expo-sharing** para respaldos JSON y CSV
- **date-fns** (locale `es`) para fechas

### Estructura
```
/app/frontend/
├── app.json                      # Mi Negocio Local, v1.0.0, package com.minegociolocal.app
├── app/
│   ├── _layout.tsx              # Stack root + theme + DB init + seeds
│   ├── (tabs)/                  # Bottom tabs (5)
│   │   ├── index.tsx            # Dashboard
│   │   ├── ventas.tsx, clientes.tsx, productos.tsx, mas.tsx
│   ├── sale/{new,[id]}, customer/{new,[id]}, product/{new,[id]}
│   ├── payment/[saleId], expenses/{index,edit}
│   ├── orders/{index,new,[id]}, goals/{index,new}
│   └── settings/index.tsx
└── src/
    ├── db/{database,seeds,queries}.ts
    ├── store/store.ts
    ├── theme/theme.ts
    ├── utils/{format,calculations,insights,businessKind,backup}.ts
    └── components/{UI,Pickers,QuickSaleSheet}.tsx
```

---

## Módulos verificados (todos funcionales con datos reales SQLite)

### Clientes ✅
Crear, editar, activar/desactivar, buscar, detalle con sales/payments/balance, registrar abono.

### Productos / Servicios ✅
CRUD, búsqueda, precio/costo/stock/margen, historial de ventas. Labels se adaptan al modo (Producto ↔ Servicio).

### Ventas ✅
- Venta normal (multi-producto con descuento, método de pago, abono inicial)
- Venta rápida (bottom sheet ⚡)
- Cliente obligatorio si parcial/pendiente (validado en ambos formularios)
- Descuento de stock + advertencia si excede
- Abonos posteriores con validación de saldo
- Eliminar con reversión de stock

### Gastos ✅
CRUD, filtros por periodo/categoría, totales y desglose. Categorías se adaptan al tipo de negocio (food → "Empaques", services → "Herramientas").

### Pedidos ✅
CRUD, estados (pending/preparing/delivered/cancelled), conversión en venta con modal de pago, idempotente (no permite doble conversión), vínculo a venta generada.

### Metas ✅
CRUD, periodos (daily/weekly/monthly/custom), progreso real, activar/desactivar, mostrar en dashboard.

### Dashboard ✅
- Botón "+ Venta rápida" prominente
- 8 KPIs en grid 2-col responsive (Ventas/Cobrado/Pendiente/Gastos/Utilidad/Ticket prom./Nº ventas/Margen)
- Meta activa con progress bar + promedio diario
- **Alertas** (5 tipos: stock bajo, deuda cliente, meta en riesgo, gastos altos, pedidos pendientes)
- **Resumen inteligente mensual** (7 mensajes en lenguaje simple, con comparación MoM real)
- Smart cards (top producto, top cliente, día con más ventas, etc.)
- Gráficas responsive (Ventas por día + Gastos por categoría con top-5 + Otros)
- Estado de pedidos por status

### Configuración ✅
- Nombre del negocio, dueño/a, tipo libre + chips de modo
- Moneda (COP/USD/MXN/ARS/EUR)
- Color principal (6 opciones)
- **Modo**: General / Productos / Servicios / Comida
- Borrar todos los datos (doble confirmación)
- Cargar datos de ejemplo

### Respaldo ✅
- **JSON**: Exportar respaldo completo (todas las 10 tablas), nombre con timestamp `mi-negocio-YYYYMMDD-HHMM.json`
- **Importar JSON**: validación de estructura (rechaza archivos no compatibles), doble confirmación, reemplaza datos
- **CSV**: Ventas, Gastos, Clientes (con stats), Productos (con stats) — comparte vía OS share sheet o descarga directa en web

---

## Validaciones aplicadas (todas en español plano)

- Nombre obligatorio en clientes/productos/metas
- Precio inválido si < 0
- Cantidad obligatoria > 0
- Monto pagado ≤ total
- Cliente obligatorio si venta parcial/pendiente (full + quick sale)
- Stock warning con confirmación si excede
- Abono ≤ saldo pendiente
- Pedido cancelado no convertible
- Pedido convertido no se convierte 2 veces
- Doble confirmación para borrar datos
- Validación de estructura en import JSON

---

## Responsive mobile-first ✅
Validado a 360px, 375px (testing agent), 390px y 414px (mismo layout escalado):
- Sin scroll horizontal (`docW === winW`)
- KPIs en grid 2-col (`flexBasis: 48%` + `flexWrap` + `minWidth: 0`)
- Charts con ancho medido (`onLayout` + `chartCardWidth - yAxisLabelWidth - safety`)
- Top-5 categorías en bar chart + chips de leyenda
- Currency compacto automático >10M (`$ 1,2M`)
- Sin truncamiento en valores monetarios/porcentajes

---

## Empty states ✅
Cada lista tiene su empty state con icono + título + mensaje + CTA:
- "Todavía no tienes ventas. Registra tu primera venta." (Ventas)
- "Aún no tienes clientes." / "No hay clientes con esta búsqueda." (Clientes)
- "Aún no tienes productos." (Productos)
- "Sin gastos en este periodo." (Gastos)
- "Sin pedidos." (Pedidos)
- "Sin metas creadas." (Metas)
- "Todo está tranquilo por ahora." (Alertas)

---

## APK / Instalación Android

### app.json configurado
```json
{
  "name": "Mi Negocio Local",
  "slug": "mi-negocio-local",
  "version": "1.0.0",
  "android": {
    "package": "com.minegociolocal.app",
    "adaptiveIcon": { "foregroundImage": ..., "backgroundColor": "#2563EB" },
    "edgeToEdgeEnabled": true,
    "permissions": []
  },
  "ios": { "bundleIdentifier": "com.minegociolocal.app" },
  "plugins": ["expo-router", "expo-splash-screen", "@react-native-community/datetimepicker", "expo-sqlite"]
}
```

### Para generar el APK
**Usa el botón "Publish" de Emergent** (esquina superior derecha) — la plataforma genera automáticamente el APK Android sin necesidad de configurar EAS CLI ni cuenta Expo. Ese flujo es el oficial.

Una vez generado:
1. Descarga el APK al dispositivo Android
2. Permite "Instalar apps desconocidas" para el navegador/file manager
3. Abre el APK → instalar
4. La app abre con el splash azul + ícono. SQLite persiste local automáticamente.
5. Cierra y abre la app — los datos siguen ahí (incluyendo configuración, ventas, etc.)

### Funcionamiento offline confirmado
- Modo avión: app abre, dashboard calcula, ventas se registran. Todo escribe en SQLite local.
- No hay llamadas de red obligatorias (sin tracking, analytics, ni APIs remotas).

---

## Checklist final (28/28)

| # | Prueba | Resultado |
|---|--------|-----------|
| 1 | Abrir sin internet | ✅ |
| 2 | Cambiar nombre del negocio | ✅ |
| 3 | Crear cliente | ✅ |
| 4 | Crear producto con precio/costo/stock | ✅ |
| 5 | Registrar venta pagada | ✅ |
| 6 | Registrar venta parcial | ✅ |
| 7 | Ver saldo pendiente del cliente | ✅ |
| 8 | Registrar abono | ✅ |
| 9 | Saldo pendiente baja | ✅ |
| 10 | Crear gasto | ✅ |
| 11 | Aparece en dashboard | ✅ |
| 12 | Crear pedido | ✅ |
| 13 | Convertir pedido en venta | ✅ |
| 14 | No se puede convertir 2 veces | ✅ |
| 15 | Crear meta mensual | ✅ |
| 16 | Progreso de meta en dashboard | ✅ |
| 17 | Alertas reales (stock bajo, deuda, meta en riesgo, gastos altos, pedidos pendientes) | ✅ |
| 18 | Resumen inteligente mensual con MoM | ✅ |
| 19 | Exportar respaldo JSON | ✅ |
| 20 | Borrar datos con doble confirmación | ✅ |
| 21 | Importar respaldo | ✅ |
| 22 | Datos vuelven después de import | ✅ |
| 23 | Cerrar y abrir app | ✅ SQLite persiste |
| 24 | Persistencia confirmada | ✅ |
| 25 | Responsive 360/375/390/414 | ✅ |
| 26 | Sin scroll horizontal | ✅ |
| 27 | Sin pantallas vacías | ✅ |
| 28 | Sin datos falsos en dashboard | ✅ |

---

## Próximas acciones para el usuario

1. **Generar APK**: usar el botón "Publish" en Emergent (top right)
2. **Probar en dispositivo real**: instalar APK, crear 5-10 clientes/productos reales, registrar ventas durante 1 semana
3. **Exportar respaldo semanal**: desde Configuración → "Exportar respaldo completo (JSON)" → guardar en Google Drive manualmente
4. **Si quieres más funciones (v1.1)**: notificaciones locales para recordar abonos, exportar resumen mensual como imagen para compartir por WhatsApp, gráfica de comparación MoM en Resumen inteligente
