# Implementation Plan: Dashboard

**Branch**: `015-dashboard` | **Date**: 2026-01-21 | **Spec**: [spec.md](./spec.md)

## Summary

Implement real-time business overview dashboard as the default landing screen after login. Features include Today's Sales Summary widget (total sales, transaction count, payment breakdown), Shift Status widget (OPEN/CLOSED, elapsed time, expected cash), Low Stock Alerts widget (products below reorder point), Quick Actions Panel (New Sale, Close Shift, Generate Z-Reading buttons), Top Products Today widget (top 5 by revenue), and System Alerts (missing Z-reading, printer issues, low stock warnings). Dashboard provides at-a-glance operational intelligence with widget lazy loading, skeleton loaders, and optional auto-refresh every 60 seconds. All widgets are permission-filtered and responsive for desktop use.

## Technical Context

**Language/Version**: TypeScript 5.x, Vue 3 (Composition API)
**Primary Dependencies**: Vue 3, Pinia (state management), Vue Router, shadcn-vue (UI components), Vite, better-sqlite3 (Node.js SQLite driver)
**Storage**: SQLite (local database, offline-first)
**Testing**: Vitest (unit tests), Playwright (E2E tests)
**Target Platform**: Desktop (Electron) - primary, Mobile (Capacitor) - future
**Project Type**: Web application (Vue SPA with future Electron/Capacitor wrappers)
**Performance Goals**: Dashboard load < 2s, widget refresh < 1s, widget caching 30-60s TTL, queries < 500ms each
**Constraints**: Offline-capable (100% SQLite), desktop-first responsive design (1024px+), permission-based widget filtering, no real-time updates (polling/manual refresh only)
**Scale/Scope**: Support 90 days of sales data, 100+ products, 50+ shifts per month, 5-10 widgets per dashboard

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Principle Compliance

✅ **I. Offline-First**: All dashboard queries run 100% offline using local SQLite
✅ **II. Data Integrity & Auditability**: Dashboard is read-only; all actions navigate to appropriate data entry screens; no direct data modification
✅ **III. Compliance-Oriented**: Z-reading alert is critical for BIR compliance; prominently displayed if missing for previous day
✅ **IV. Test-Driven Development**: Each user story (P1-P6) has test scenarios; tests written before implementation
✅ **V. Extensibility & Modularity**: Dashboard widgets are modular composables; can be extended with additional widgets via plugin pattern

### Gates

✅ **Security**: Widgets filtered by user permissions (cashiers see limited widgets, managers see all)
✅ **Performance**: Widget queries optimized with indexes on created_at, date, store_id; caching strategy with 30-60s TTL
✅ **Technology**: Vue 3 + Pinia for dashboard state, shadcn-vue Card/Badge/Alert components, SQLite for aggregation queries
✅ **Compliance**: Dashboard enforces BIR compliance with critical Z-reading alerts; no training mode toggle
✅ **Documentation**: References `.docs/04-ui-ux.md` (Section 2: Navigation model), `.docs/00-product-vision.md` (Business goals), `.docs/05-workflows.md` (Section 9: End-of-day workflow)

**GATE STATUS**: ✅ PASS - No violations. All constitution principles satisfied.

## Project Structure

### Documentation (this feature)

```text
specs/015-dashboard/
├── plan.md              # This file
├── research.md          # Phase 0: Dashboard widget patterns, Vue composables, caching strategies
├── data-model.md        # Phase 1: No new tables (uses existing sales, shifts, products, z_readings)
├── quickstart.md        # Phase 1: Developer setup guide, widget customization, keyboard shortcuts (F5 refresh)
├── contracts/           # Phase 1: API contracts
│   ├── composables.ts   # useDashboard, useDashboardWidgets, useTodaysSales, useShiftStatus, useLowStockAlerts, useSystemAlerts
│   └── use-cases.ts     # FetchTodaysSalesSummary, FetchShiftStatus, FetchLowStockAlerts, FetchTopProductsToday, GenerateSystemAlerts
└── tasks.md             # Phase 2: Implementation tasks (created by /tasks command)
```

### Source Code (repository root)

```text
src/
├── components/
│   ├── ui/                              # shadcn-vue base components (reused)
│   │   ├── card/                        # Card component for widgets
│   │   ├── badge/                       # Badge for status indicators
│   │   ├── alert/                       # Alert component for system notifications
│   │   ├── button/
│   │   ├── skeleton/                    # Skeleton loaders for widgets
│   │   └── separator/
│   ├── dashboard/                       # Feature-specific components
│   │   ├── DashboardLayout.vue          # Main dashboard layout (grid/flex container)
│   │   ├── widgets/
│   │   │   ├── TodaysSalesWidget.vue    # Today's sales summary widget
│   │   │   ├── ShiftStatusWidget.vue    # Current shift status widget
│   │   │   ├── LowStockAlertsWidget.vue # Low stock alerts widget
│   │   │   ├── QuickActionsWidget.vue   # Quick actions panel
│   │   │   ├── TopProductsWidget.vue    # Top products today widget
│   │   │   └── SystemAlertsWidget.vue   # System alerts and notifications
│   │   ├── WidgetCard.vue               # Reusable widget card wrapper
│   │   ├── WidgetHeader.vue             # Widget header with title and action link
│   │   ├── WidgetSkeleton.vue           # Skeleton loader for widget content
│   │   ├── SalesBreakdownDisplay.vue    # Payment method breakdown display
│   │   ├── ShiftStatusBadge.vue         # Shift status badge (OPEN/CLOSED/OVERDUE)
│   │   ├── LowStockItem.vue             # Low stock item display component
│   │   ├── TopProductItem.vue           # Top product item display component
│   │   └── AlertItem.vue                # Alert item display component
│   └── shared/
│       ├── CurrencyDisplay.vue          # Format PHP currency (reused)
│       ├── StatusBadge.vue              # Status indicators (reused)
│       └── EmptyState.vue               # Empty state display
│
├── composables/
│   ├── useDashboard.ts                  # Main dashboard composable (orchestrates widgets)
│   ├── useDashboardWidgets.ts           # Widget registry and lazy loading
│   ├── useTodaysSales.ts                # Today's sales summary logic
│   ├── useShiftStatus.ts                # Current shift status logic
│   ├── useLowStockAlerts.ts             # Low stock alerts logic
│   ├── useTopProductsToday.ts           # Top products today logic
│   ├── useSystemAlerts.ts               # System alerts generation logic
│   ├── useDashboardCache.ts             # Dashboard caching strategy
│   ├── useDashboardRefresh.ts           # Auto-refresh logic (60s interval)
│   └── useDatabase.ts                   # SQLite database access (reused)
│
├── use-cases/
│   ├── dashboard/
│   │   ├── FetchTodaysSalesSummary.ts   # Fetch today's sales aggregation
│   │   ├── FetchShiftStatus.ts          # Fetch current shift status
│   │   ├── FetchLowStockAlerts.ts       # Fetch low stock products
│   │   ├── FetchTopProductsToday.ts     # Fetch top 5 products by revenue
│   │   ├── GenerateSystemAlerts.ts      # Generate system alerts (Z-reading, printer, etc.)
│   │   └── RefreshDashboard.ts          # Refresh all dashboard data
│
├── stores/
│   ├── dashboardStore.ts                # Pinia store for dashboard state, widgets data, cache
│   └── alertStore.ts                    # Pinia store for system alerts
│
├── views/
│   ├── DashboardView.vue                # Main dashboard view (default landing screen)
│   └── [existing views]                 # Register, Reports, etc. (linked from dashboard)
│
├── utils/
│   ├── dashboardCalculations.ts         # Pure functions for dashboard metrics
│   ├── alertGenerator.ts                # Alert generation logic
│   ├── dateHelpers.ts                   # Date utility functions (today, current time, etc.)
│   └── currencyFormatter.ts             # PHP currency formatting (reused)
│
└── types/
    ├── dashboard.ts                     # DashboardWidget, WidgetConfig, DashboardState interfaces
    ├── todaysSales.ts                   # TodaysSalesSummary, PaymentBreakdown interfaces
    ├── shiftStatus.ts                   # ShiftStatusInfo interface
    ├── lowStock.ts                      # LowStockAlert, LowStockItem interfaces
    ├── topProducts.ts                   # TopProduct, TopProductsToday interfaces
    └── systemAlert.ts                   # SystemAlert, AlertSeverity, AlertType interfaces

tests/
├── unit/
│   ├── composables/
│   │   ├── useDashboard.spec.ts         # Test dashboard orchestration
│   │   ├── useTodaysSales.spec.ts       # Test sales aggregation
│   │   ├── useShiftStatus.spec.ts       # Test shift status calculation
│   │   ├── useLowStockAlerts.spec.ts    # Test low stock detection
│   │   ├── useTopProductsToday.spec.ts  # Test top products ranking
│   │   └── useSystemAlerts.spec.ts      # Test alert generation
│   ├── use-cases/
│   │   ├── FetchTodaysSalesSummary.spec.ts
│   │   ├── FetchLowStockAlerts.spec.ts
│   │   └── GenerateSystemAlerts.spec.ts
│   └── utils/
│       └── dashboardCalculations.spec.ts # Test pure calculation functions
│
└── e2e/
    ├── dashboard-load.spec.ts           # Dashboard loads with all widgets
    ├── todays-sales-widget.spec.ts      # Today's sales widget accuracy
    ├── shift-status-widget.spec.ts      # Shift status widget display
    ├── low-stock-alerts.spec.ts         # Low stock alerts detection
    ├── quick-actions.spec.ts            # Quick actions navigation
    ├── top-products-widget.spec.ts      # Top products ranking
    └── system-alerts.spec.ts            # System alerts generation and resolution
```

**Structure Decision**: Vue 3 SPA with layered architecture (UI → Composables → Use-Cases → Repositories → Database). Dashboard is the default landing screen. Widget-based architecture with lazy loading and caching. Reusable WidgetCard component for consistent widget styling. Follows existing project patterns with shadcn-vue components. Offline-first with 100% SQLite aggregation queries. Permission-based widget filtering. Desktop-first responsive design.

## Complexity Tracking

> No constitution violations. This section is not applicable.

---

## Phase 0: Research

**Output**: `research.md`

### Research Tasks

1. **Dashboard Widget Patterns**
   - Research widget-based dashboard architectures (composable widgets, lazy loading)
   - Study Vue 3 composable patterns for widget orchestration
   - Investigate widget registry patterns for extensibility

2. **Caching Strategies for Dashboard Data**
   - Research caching patterns for dashboard widgets (TTL-based cache, invalidation strategies)
   - Study Vue reactivity with cached data (computed properties with cache invalidation)
   - Investigate stale-while-revalidate patterns for dashboard refresh

3. **SQLite Aggregation Query Optimization**
   - Research efficient aggregation queries for dashboard metrics (SUM, COUNT, GROUP BY)
   - Study query optimization for date-based filters (DATE(created_at) = CURRENT_DATE)
   - Investigate index strategies for dashboard queries (compound indexes on created_at, store_id)

4. **Skeleton Loader Patterns**
   - Research skeleton loader implementation in Vue 3 (suspense, loading states)
   - Study shadcn-vue Skeleton component patterns
   - Investigate progressive loading strategies (load critical widgets first)

5. **Auto-Refresh Patterns**
   - Research auto-refresh strategies (polling, setInterval, requestAnimationFrame)
   - Study Vue lifecycle hooks for auto-refresh (onMounted, onUnmounted)
   - Investigate pause/resume patterns for auto-refresh (visibility API)

6. **Alert Generation Logic**
   - Research alert prioritization algorithms (severity-based sorting)
   - Study alert resolution tracking (resolved_at, is_resolved flags)
   - Investigate actionable alert patterns (click-to-navigate)

**Research Deliverables**:
- Widget architecture diagram (composable-based widget registry)
- Caching strategy documentation (TTL-based cache with manual invalidation)
- SQLite query optimization plan (indexes on created_at, date, store_id)
- Skeleton loader implementation guide (shadcn-vue Skeleton component)
- Auto-refresh implementation pattern (60s interval with visibility API pause)
- Alert generation algorithm (severity-based prioritization with actionable links)

---

## Phase 1: Design & Contracts

**Prerequisites**: `research.md` complete

### Data Model (`data-model.md`)

**No new tables required.** Dashboard uses existing tables:

1. **sales** (for Today's Sales, Top Products)
   - Existing columns used: `id`, `store_id`, `status`, `sale_type`, `total`, `created_at`
   - Aggregation queries: `SUM(total)`, `COUNT(*)`, date filters

2. **sale_payments** (for Payment Breakdown)
   - Existing columns used: `sale_id`, `payment_method`, `amount`
   - Aggregation queries: `SUM(amount) GROUP BY payment_method`

3. **sale_lines** (for Top Products)
   - Existing columns used: `product_id`, `description`, `quantity`, `unit_price`, `line_total`, `created_at`
   - Aggregation queries: `SUM(quantity * unit_price)`, `GROUP BY product_id`

4. **shifts** (for Shift Status)
   - Existing columns used: `id`, `store_id`, `device_id`, `cashier_user_id`, `opened_at`, `opening_cash`, `status`
   - Query: `SELECT * FROM shifts WHERE status='OPEN' AND device_id=?`

5. **shift_events** (for Expected Cash calculation)
   - Existing columns used: `shift_id`, `event_type`, `amount`
   - Aggregation queries: `SUM(amount) GROUP BY event_type`

6. **products** (for Low Stock Alerts)
   - Existing columns used: `id`, `name`, `sku`, `reorder_point` (new column needed)
   - Query: `SELECT * FROM products WHERE quantity_on_hand < reorder_point`

7. **stock_balances** (for Low Stock Alerts)
   - Existing columns used: `product_id`, `quantity`
   - Query: `SELECT * FROM stock_balances WHERE quantity < (SELECT reorder_point FROM products WHERE id=product_id)`

8. **z_readings** (for Z-Reading Alerts)
   - Existing columns used: `z_date`, `generated_at`
   - Query: `SELECT * FROM z_readings WHERE z_date=?` (check if yesterday's Z-reading exists)

**New Column Required**:
```sql
-- Add reorder_point to products table if not exists
ALTER TABLE products ADD COLUMN reorder_point INTEGER DEFAULT 10;
```

**Indexes for Dashboard Queries** (ensure these exist):
```sql
-- Sales queries (today's sales, top products)
CREATE INDEX IF NOT EXISTS idx_sales_created_at_date ON sales(DATE(created_at), store_id);
CREATE INDEX IF NOT EXISTS idx_sales_status_store ON sales(status, store_id);
CREATE INDEX IF NOT EXISTS idx_sale_lines_created_at ON sale_lines(created_at);
CREATE INDEX IF NOT EXISTS idx_sale_lines_product ON sale_lines(product_id, created_at);

-- Shift queries (current shift status)
CREATE INDEX IF NOT EXISTS idx_shifts_status_device ON shifts(status, device_id);
CREATE INDEX IF NOT EXISTS idx_shift_events_shift ON shift_events(shift_id);

-- Stock queries (low stock alerts)
CREATE INDEX IF NOT EXISTS idx_stock_balances_quantity ON stock_balances(quantity, product_id);

-- Z-reading queries (missing Z-reading alerts)
CREATE INDEX IF NOT EXISTS idx_z_readings_date ON z_readings(z_date, store_id);
```

**Key Queries** (from FR requirements):

1. **Today's Sales Summary** (FR-006, FR-007):
```sql
-- Total sales and transaction count for today
SELECT
  COUNT(*) as transaction_count,
  COALESCE(SUM(total), 0) as total_sales,
  COALESCE(SUM(discount_total), 0) as discount_total,
  COALESCE(SUM(subtotal), 0) as gross_sales
FROM sales
WHERE store_id = ?
  AND DATE(created_at) = DATE('now')
  AND status = 'PAID'
  AND sale_type = 'SALE';

-- Payment method breakdown
SELECT
  sp.payment_method,
  COALESCE(SUM(sp.amount), 0) as amount
FROM sale_payments sp
JOIN sales s ON sp.sale_id = s.id
WHERE s.store_id = ?
  AND DATE(s.created_at) = DATE('now')
  AND s.status = 'PAID'
  AND s.sale_type = 'SALE'
GROUP BY sp.payment_method;

-- Average transaction value
SELECT
  COALESCE(AVG(total), 0) as avg_transaction
FROM sales
WHERE store_id = ?
  AND DATE(created_at) = DATE('now')
  AND status = 'PAID'
  AND sale_type = 'SALE';
```

2. **Shift Status** (FR-010, FR-011):
```sql
-- Current shift for device
SELECT
  sh.id,
  sh.cashier_user_id,
  u.display_name as cashier_name,
  sh.opened_at,
  sh.opening_cash,
  sh.status
FROM shifts sh
JOIN users u ON sh.cashier_user_id = u.id
WHERE sh.device_id = ?
  AND sh.status = 'OPEN'
LIMIT 1;

-- Expected cash calculation (opening + cash sales + cash in - cash out - payouts - drops)
-- Cash sales
SELECT COALESCE(SUM(sp.amount), 0) as cash_sales
FROM sale_payments sp
JOIN sales s ON sp.sale_id = s.id
WHERE s.shift_id = ?
  AND sp.payment_method = 'CASH'
  AND s.status = 'PAID'
  AND s.sale_type = 'SALE';

-- Cash events (CASH_IN, CASH_OUT, PAYOUT, CASH_DROP)
SELECT
  event_type,
  COALESCE(SUM(amount), 0) as total
FROM shift_events
WHERE shift_id = ?
GROUP BY event_type;

-- Elapsed time calculation (in TypeScript)
-- elapsed_time = (current_time - opened_at) in minutes
```

3. **Low Stock Alerts** (FR-014, FR-015, FR-016):
```sql
-- Products below reorder point
SELECT
  p.id,
  p.name,
  p.sku,
  p.reorder_point,
  COALESCE(sb.quantity, 0) as current_stock,
  CASE
    WHEN COALESCE(sb.quantity, 0) = 0 THEN 'OUT_OF_STOCK'
    WHEN COALESCE(sb.quantity, 0) < p.reorder_point THEN 'LOW_STOCK'
    ELSE 'ADEQUATE'
  END as stock_status
FROM products p
LEFT JOIN stock_balances sb ON p.id = sb.product_id
WHERE p.store_id = ?
  AND p.is_active = 1
  AND COALESCE(sb.quantity, 0) < p.reorder_point
ORDER BY
  CASE
    WHEN COALESCE(sb.quantity, 0) = 0 THEN 1
    ELSE 2
  END,
  COALESCE(sb.quantity, 0) ASC
LIMIT 5;
```

4. **Top Products Today** (FR-022, FR-023, FR-024):
```sql
-- Top 5 products by revenue for today
SELECT
  sl.product_id,
  MAX(sl.description) as product_name,
  COALESCE(SUM(sl.quantity), 0) as units_sold,
  COALESCE(SUM(sl.line_total), 0) as revenue
FROM sale_lines sl
JOIN sales s ON sl.sale_id = s.id
WHERE s.store_id = ?
  AND DATE(s.created_at) = DATE('now')
  AND s.status = 'PAID'
  AND s.sale_type = 'SALE'
GROUP BY sl.product_id
ORDER BY revenue DESC
LIMIT 5;
```

5. **System Alerts** (FR-026, FR-027, FR-028):
```sql
-- Missing Z-reading for yesterday
SELECT z_date
FROM z_readings
WHERE store_id = ?
  AND z_date = DATE('now', '-1 day')
LIMIT 1;
-- If no result, generate CRITICAL alert

-- Check shift open > 12 hours
SELECT
  id,
  cashier_user_id,
  opened_at
FROM shifts
WHERE store_id = ?
  AND status = 'OPEN'
  AND opened_at < datetime('now', '-12 hours')
LIMIT 1;
-- If result exists, generate WARNING alert
```

### API Contracts (`contracts/`)

**Composables Interface** (`composables.ts`):

```typescript
// composables/useDashboard.ts
export interface DashboardState {
  isLoading: boolean
  lastRefreshed: Date | null
  error: string | null
}

export interface DashboardWidget {
  id: string
  name: string
  component: Component
  isLoading: boolean
  error: string | null
  data: any
  permission?: string  // Optional permission required to view widget
}

export function useDashboard() {
  const state: Ref<DashboardState>
  const widgets: Ref<DashboardWidget[]>

  const loadDashboard: () => Promise<void>
  const refreshDashboard: () => Promise<void>
  const refreshWidget: (widgetId: string) => Promise<void>

  return { state, widgets, loadDashboard, refreshDashboard, refreshWidget }
}

// composables/useTodaysSales.ts
export interface TodaysSalesSummary {
  total_sales: number
  transaction_count: number
  gross_sales: number
  discount_total: number
  net_sales: number
  avg_transaction: number
  payment_breakdown: PaymentBreakdown[]
}

export interface PaymentBreakdown {
  payment_method: 'CASH' | 'CARD' | 'EWALLET'
  amount: number
  percentage: number
}

export function useTodaysSales() {
  const summary: Ref<TodaysSalesSummary | null>
  const isLoading: Ref<boolean>
  const error: Ref<string | null>

  const fetchTodaysSales: (store_id: string) => Promise<TodaysSalesSummary>
  const refresh: () => Promise<void>

  return { summary, isLoading, error, fetchTodaysSales, refresh }
}

// composables/useShiftStatus.ts
export interface ShiftStatusInfo {
  shift_id: string | null
  status: 'OPEN' | 'CLOSED'
  cashier_name?: string
  opened_at?: string
  elapsed_time_minutes?: number
  elapsed_time_display?: string  // "5h 30m"
  opening_cash?: number
  expected_cash?: number
  is_overdue?: boolean  // true if open > 12 hours
}

export function useShiftStatus() {
  const shiftStatus: Ref<ShiftStatusInfo | null>
  const isLoading: Ref<boolean>

  const fetchShiftStatus: (device_id: string) => Promise<ShiftStatusInfo>
  const refresh: () => Promise<void>

  return { shiftStatus, isLoading, fetchShiftStatus, refresh }
}

// composables/useLowStockAlerts.ts
export interface LowStockItem {
  product_id: string
  product_name: string
  sku: string
  current_stock: number
  reorder_point: number
  stock_status: 'OUT_OF_STOCK' | 'LOW_STOCK'
}

export interface LowStockAlerts {
  count: number
  items: LowStockItem[]
}

export function useLowStockAlerts() {
  const alerts: Ref<LowStockAlerts | null>
  const isLoading: Ref<boolean>

  const fetchLowStockAlerts: (store_id: string) => Promise<LowStockAlerts>
  const refresh: () => Promise<void>

  return { alerts, isLoading, fetchLowStockAlerts, refresh }
}

// composables/useTopProductsToday.ts
export interface TopProduct {
  product_id: string
  product_name: string
  units_sold: number
  revenue: number
  rank: number
}

export interface TopProductsToday {
  products: TopProduct[]
  total_products_sold: number
}

export function useTopProductsToday() {
  const topProducts: Ref<TopProductsToday | null>
  const isLoading: Ref<boolean>

  const fetchTopProducts: (store_id: string) => Promise<TopProductsToday>
  const refresh: () => Promise<void>

  return { topProducts, isLoading, fetchTopProducts, refresh }
}

// composables/useSystemAlerts.ts
export interface SystemAlert {
  id: string
  type: 'Z_READING_MISSING' | 'PRINTER_ERROR' | 'LOW_STOCK' | 'SHIFT_OVERDUE' | 'SYNC_ERROR'
  severity: 'CRITICAL' | 'WARNING' | 'INFO'
  message: string
  icon: string
  created_at: string
  link_to?: string  // Navigation URL if alert is actionable
  is_resolved: boolean
  resolved_at?: string
}

export function useSystemAlerts() {
  const alerts: Ref<SystemAlert[]>
  const isLoading: Ref<boolean>

  const generateAlerts: (store_id: string, device_id: string) => Promise<SystemAlert[]>
  const resolveAlert: (alert_id: string) => Promise<void>
  const refresh: () => Promise<void>

  return { alerts, isLoading, generateAlerts, resolveAlert, refresh }
}

// composables/useDashboardCache.ts
export interface CacheEntry<T> {
  data: T
  timestamp: Date
  ttl: number  // milliseconds
}

export function useDashboardCache() {
  const get: <T>(key: string) => CacheEntry<T> | null
  const set: <T>(key: string, data: T, ttl?: number) => void
  const invalidate: (key: string) => void
  const invalidateAll: () => void
  const isExpired: (entry: CacheEntry<any>) => boolean

  return { get, set, invalidate, invalidateAll, isExpired }
}

// composables/useDashboardRefresh.ts
export function useDashboardRefresh(refreshCallback: () => Promise<void>, intervalMs: number = 60000) {
  const isAutoRefreshEnabled: Ref<boolean>
  const lastRefreshTime: Ref<Date | null>

  const startAutoRefresh: () => void
  const stopAutoRefresh: () => void
  const toggleAutoRefresh: () => void

  return { isAutoRefreshEnabled, lastRefreshTime, startAutoRefresh, stopAutoRefresh, toggleAutoRefresh }
}
```

**Use-Case Signatures** (`use-cases.ts`):

```typescript
// use-cases/dashboard/FetchTodaysSalesSummary.ts
export interface FetchTodaysSalesSummaryInput {
  store_id: string
}

export interface FetchTodaysSalesSummaryOutput {
  summary: TodaysSalesSummary
}

export class FetchTodaysSalesSummary {
  async execute(input: FetchTodaysSalesSummaryInput): Promise<FetchTodaysSalesSummaryOutput>
  // 1. Query sales WHERE DATE(created_at) = CURRENT_DATE AND status=PAID AND sale_type=SALE
  // 2. Calculate: COUNT(*), SUM(total), SUM(discount_total), SUM(subtotal), AVG(total)
  // 3. Query sale_payments for payment method breakdown (GROUP BY payment_method)
  // 4. Calculate payment percentages
  // 5. Return summary with all metrics
}

// use-cases/dashboard/FetchShiftStatus.ts
export interface FetchShiftStatusInput {
  device_id: string
}

export interface FetchShiftStatusOutput {
  shiftStatus: ShiftStatusInfo
}

export class FetchShiftStatus {
  async execute(input: FetchShiftStatusInput): Promise<FetchShiftStatusOutput>
  // 1. Query shifts WHERE device_id=? AND status=OPEN LIMIT 1
  // 2. If no shift found, return { status: 'CLOSED', shift_id: null }
  // 3. If shift found, calculate elapsed time (current time - opened_at)
  // 4. Call CalculateExpectedCash use-case (from Feature #7 Shift Management)
  // 5. Check if shift is overdue (elapsed > 12 hours)
  // 6. Return shift status with all metrics
}

// use-cases/dashboard/FetchLowStockAlerts.ts
export interface FetchLowStockAlertsInput {
  store_id: string
  limit?: number  // Default 5
}

export interface FetchLowStockAlertsOutput {
  alerts: LowStockAlerts
}

export class FetchLowStockAlerts {
  async execute(input: FetchLowStockAlertsInput): Promise<FetchLowStockAlertsOutput>
  // 1. Query products JOIN stock_balances WHERE quantity < reorder_point
  // 2. Order by: OUT_OF_STOCK (qty=0) first, then LOW_STOCK, then by quantity ASC
  // 3. LIMIT to input.limit (default 5)
  // 4. Return count and items
}

// use-cases/dashboard/FetchTopProductsToday.ts
export interface FetchTopProductsTodayInput {
  store_id: string
  limit?: number  // Default 5
}

export interface FetchTopProductsTodayOutput {
  topProducts: TopProductsToday
}

export class FetchTopProductsToday {
  async execute(input: FetchTopProductsTodayInput): Promise<FetchTopProductsTodayOutput>
  // 1. Query sale_lines JOIN sales WHERE DATE(created_at)=TODAY AND status=PAID AND sale_type=SALE
  // 2. GROUP BY product_id
  // 3. Calculate: SUM(quantity) as units_sold, SUM(line_total) as revenue
  // 4. ORDER BY revenue DESC
  // 5. LIMIT to input.limit (default 5)
  // 6. Assign rank (1-5)
  // 7. Return products array
}

// use-cases/dashboard/GenerateSystemAlerts.ts
export interface GenerateSystemAlertsInput {
  store_id: string
  device_id: string
}

export interface GenerateSystemAlertsOutput {
  alerts: SystemAlert[]
}

export class GenerateSystemAlerts {
  async execute(input: GenerateSystemAlertsInput): Promise<GenerateSystemAlertsOutput>
  // 1. Check for missing Z-reading (query z_readings WHERE z_date=yesterday)
  //    - If not found, create CRITICAL alert: "Z-reading not generated for [date]"
  // 2. Check for overdue shift (query shifts WHERE status=OPEN AND opened_at < 12 hours ago)
  //    - If found, create WARNING alert: "Shift open for [duration] - consider closing"
  // 3. Check for low stock (count products WHERE quantity < reorder_point)
  //    - If count > 0, create INFO alert: "[count] products below reorder point"
  // 4. Check for out of stock (count products WHERE quantity = 0)
  //    - If count > 0, create WARNING alert: "[count] products out of stock"
  // 5. (Future) Check printer status - create WARNING alert if disconnected
  // 6. Sort alerts by severity (CRITICAL → WARNING → INFO), then by created_at DESC
  // 7. Return alerts array
}

// use-cases/dashboard/RefreshDashboard.ts
export interface RefreshDashboardInput {
  store_id: string
  device_id: string
}

export interface RefreshDashboardOutput {
  todaysSales: TodaysSalesSummary
  shiftStatus: ShiftStatusInfo
  lowStockAlerts: LowStockAlerts
  topProducts: TopProductsToday
  systemAlerts: SystemAlert[]
}

export class RefreshDashboard {
  async execute(input: RefreshDashboardInput): Promise<RefreshDashboardOutput>
  // 1. Call FetchTodaysSalesSummary
  // 2. Call FetchShiftStatus
  // 3. Call FetchLowStockAlerts
  // 4. Call FetchTopProductsToday
  // 5. Call GenerateSystemAlerts
  // 6. Return all results (can run in parallel with Promise.all)
}
```

### Quickstart Guide (`quickstart.md`)

**Developer Setup**:

1. Database migration: Add `reorder_point` column to `products` table if not exists
   ```sql
   ALTER TABLE products ADD COLUMN reorder_point INTEGER DEFAULT 10;
   ```
2. Create indexes for dashboard queries (see Data Model section above)
3. Verify dashboard route is default landing screen in `router/index.ts`:
   ```typescript
   {
     path: '/',
     name: 'dashboard',
     component: () => import('@/views/DashboardView.vue')
   }
   ```
4. Run tests: `npm run test:unit -- --grep "dashboard"`
5. Start dev server: `npm run dev`
6. Navigate to `/` (dashboard is default landing screen)

**Testing**:
- Unit tests: `npm run test:unit -- src/use-cases/dashboard`
- E2E tests: `npm run test:e2e -- tests/e2e/dashboard-load.spec.ts`

**Key Workflows**:
1. Dashboard load → All widgets lazy load with skeleton loaders → Data populates
2. Today's Sales widget → Click "View Details" → Navigate to Daily Sales Report
3. Shift Status widget → Click "Close Shift" → Navigate to Close Shift screen
4. Low Stock Alerts widget → Click "View All Low Stock" → Navigate to Inventory with LOW_STOCK filter
5. Quick Actions panel → Click "New Sale" → Navigate to Register (sales cart)
6. Top Products widget → Click "View Full Report" → Navigate to Top Products Report
7. System Alerts → Click Z-reading alert → Navigate to Z-reading screen for yesterday
8. Manual refresh → Press F5 or click refresh button → All widgets refresh

**Keyboard Shortcuts**:
- F5: Refresh dashboard (manual refresh all widgets)

**Configuration**:
- Widget cache TTL: Default 30 seconds (configurable in `useDashboardCache`)
- Auto-refresh interval: Default 60 seconds (configurable in `useDashboardRefresh`)
- Low stock alert limit: Default 5 items (configurable in widget)
- Top products limit: Default 5 items (configurable in widget)
- Shift overdue threshold: 12 hours (configurable in `useShiftStatus`)

---

## Phase 2: Tasks (Not Created by /plan)

Phase 2 tasks will be generated by the `/tasks` command based on user stories in `spec.md`. This phase is **NOT** part of the `/plan` command output.

Expected task categories:
- P1: Today's Sales Summary Widget (total sales, transaction count, payment breakdown)
- P2: Shift Status Widget (OPEN/CLOSED, elapsed time, expected cash)
- P3: Low Stock Alerts Widget (products below reorder point)
- P4: Quick Actions Panel (New Sale, Close Shift, Generate Z-Reading buttons)
- P5: Top Products Today Widget (top 5 by revenue)
- P6: System Alerts and Notifications (Z-reading, printer, low stock)
- Testing: Unit tests, E2E tests for each priority

---

## Implementation Notes

### Widget Architecture

**Widget-Based Composable Pattern**:
- Each widget is a standalone Vue component with its own composable
- Main `useDashboard` composable orchestrates all widgets
- Widgets are lazy-loaded to prevent slow initial page load
- Each widget has independent loading state and error handling

### Performance Optimizations

**Database Indexes** (FR-031, FR-033):
```sql
-- Sales queries (today's sales, top products)
CREATE INDEX IF NOT EXISTS idx_sales_created_at_date ON sales(DATE(created_at), store_id);
CREATE INDEX IF NOT EXISTS idx_sales_status_store ON sales(status, store_id);
CREATE INDEX IF NOT EXISTS idx_sale_lines_created_at ON sale_lines(created_at);
CREATE INDEX IF NOT EXISTS idx_sale_lines_product ON sale_lines(product_id, created_at);

-- Shift queries (current shift status)
CREATE INDEX IF NOT EXISTS idx_shifts_status_device ON shifts(status, device_id);
CREATE INDEX IF NOT EXISTS idx_shift_events_shift ON shift_events(shift_id);

-- Stock queries (low stock alerts)
CREATE INDEX IF NOT EXISTS idx_stock_balances_quantity ON stock_balances(quantity, product_id);
CREATE INDEX IF NOT EXISTS idx_products_reorder_point ON products(reorder_point, is_active);

-- Z-reading queries (missing Z-reading alerts)
CREATE INDEX IF NOT EXISTS idx_z_readings_date ON z_readings(z_date, store_id);
```

**Query Optimization**:
- Use compound indexes on (date, store_id) for date-based filters
- Use prepared statements for frequently-called queries
- Avoid N+1 queries by using JOINs instead of multiple queries
- Use LIMIT for top-N queries (top products, low stock alerts)
- Use COALESCE for NULL handling (e.g., COALESCE(SUM(total), 0))

---

## Deployment Checklist

- [ ] Database indexes created for dashboard queries (sales, shifts, products, z_readings)
- [ ] `reorder_point` column added to `products` table
- [ ] Dashboard route configured as default landing screen (`/` → DashboardView)
- [ ] Widget lazy loading tested (skeleton loaders display correctly)
- [ ] Today's Sales widget accuracy verified (matches Daily Sales Report for 100% of test scenarios)
- [ ] Shift Status widget calculations verified (elapsed time, expected cash)
- [ ] Low Stock Alerts widget accuracy verified (identifies all products with quantity < reorder_point)
- [ ] Top Products widget ranking verified (top 5 by revenue)
- [ ] System Alerts generation tested (missing Z-reading, overdue shift, low stock)
- [ ] Quick Actions navigation tested (all buttons navigate to correct screens)
- [ ] Permission-based widget filtering verified (cashiers see limited widgets, managers see all)
- [ ] Dashboard caching tested (30-60s TTL, manual invalidation on F5)
- [ ] Auto-refresh tested (60s interval, pause on tab hidden)
- [ ] Dashboard load time measured (< 2s for 95% of page loads)
- [ ] Offline functionality verified (all queries work without network)
- [ ] Responsive design tested (1024px to 1920px width)
- [ ] Empty state handling tested (no sales today, no shift open, all products stocked)
- [ ] Error handling tested (database errors, missing data, query timeouts)

---

## References

- **Spec**: [spec.md](./spec.md) - Feature requirements and user stories
- **Constitution**: `.specify/memory/constitution.md` - Core principles
- **Architecture**: `.docs/02-architecture.md` - Layered design, UI layer principles
- **Data Model**: `.docs/03-data-model.md` - Sales, shifts, products, z_readings schema
- **UI/UX**: `.docs/04-ui-ux.md` - Section 2 (Navigation model: dashboard as main area)
- **Workflows**: `.docs/05-workflows.md` - Section 9 (End-of-day workflow, Z-reading warnings)
- **Product Vision**: `.docs/00-product-vision.md` - Business goals (daily profitability, inventory visibility)
- **Requirements**: `.docs/01-requirements.md` - Section 1.8 (Reporting: daily sales, cashier totals, end-of-day summary)
- **Testing Standards**: `.docs/12-testing-and-quality.md` - Testing requirements
