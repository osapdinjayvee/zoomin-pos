# Tasks: Dashboard

**Input**: Design documents from `/specs/015-dashboard/`
**Prerequisites**: plan.md (required), spec.md (required for user stories)

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- Paths shown below assume single project structure with `src/` at repository root
- All paths are relative to project root: `D:\Projects\ZoomIn\NEW\zoomin-pos-app\`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Create database migration file at `src/db/schema/migrations/015_add_dashboard_indexes.sql` to add performance indexes for dashboard queries (created_at, date, store_id, status)
- [ ] T002 [P] Create TypeScript interfaces in `src/types/dashboard.ts` for DashboardWidget, WidgetConfig, DashboardState
- [ ] T003 [P] Create TypeScript interfaces in `src/types/todaysSales.ts` for TodaysSalesSummary, PaymentBreakdown
- [ ] T004 [P] Create TypeScript interfaces in `src/types/shiftStatus.ts` for ShiftStatusInfo
- [ ] T005 [P] Create TypeScript interfaces in `src/types/lowStock.ts` for LowStockAlert, LowStockItem
- [ ] T006 [P] Create TypeScript interfaces in `src/types/topProducts.ts` for TopProduct, TopProductsToday
- [ ] T007 [P] Create TypeScript interfaces in `src/types/systemAlert.ts` for SystemAlert, AlertSeverity, AlertType

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T008 Add reorder_point column to products table via migration (if not already added): ALTER TABLE products ADD COLUMN reorder_point INTEGER DEFAULT 10
- [ ] T009 Create utility functions in `src/utils/dashboardCalculations.ts` for pure dashboard metric calculations (calculateAvgTransaction, calculateElapsedTime, formatElapsedTime)
- [ ] T010 [P] Create utility functions in `src/utils/alertGenerator.ts` for system alert generation logic (checkMissingZReading, checkOverdueShift, generateAlerts)
- [ ] T011 [P] Create utility functions in `src/utils/dateHelpers.ts` for date utility functions (getCurrentDate, getCurrentTime, formatDate, formatTime)
- [ ] T012 [P] Create WidgetCard component in `src/components/dashboard/WidgetCard.vue` as reusable widget wrapper with card styling, header, and content slots
- [ ] T013 [P] Create WidgetHeader component in `src/components/dashboard/WidgetHeader.vue` for widget title and action link (e.g., "View Details")
- [ ] T014 [P] Create WidgetSkeleton component in `src/components/dashboard/WidgetSkeleton.vue` for loading state skeleton loaders
- [ ] T015 Create useDashboardCache composable in `src/composables/useDashboardCache.ts` with methods: get, set, invalidate, invalidateAll, isExpired (TTL-based cache)

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Today's Sales Summary Widget (Priority: P1) 🎯 MVP

**Goal**: At-a-glance sales visibility is the most critical dashboard feature

**Independent Test**: Create sales for today and verify that the widget displays accurate totals

### Implementation for User Story 1

- [ ] T016 [P] [US1] Create FetchTodaysSalesSummary use-case in `src/use-cases/dashboard/FetchTodaysSalesSummary.ts` with SQL aggregation (total_sales, transaction_count, gross_sales, discount_total, payment breakdown WHERE DATE(created_at) = CURRENT_DATE)
- [ ] T017 [P] [US1] Create useTodaysSales composable in `src/composables/useTodaysSales.ts` with methods: fetchTodaysSales, refresh, and reactive summary state
- [ ] T018 [P] [US1] Create TodaysSalesWidget component in `src/components/dashboard/widgets/TodaysSalesWidget.vue` to display sales summary with breakdown (total sales, transaction count, payment methods, avg transaction, discounts)
- [ ] T019 [P] [US1] Create SalesBreakdownDisplay component in `src/components/dashboard/SalesBreakdownDisplay.vue` to show payment method breakdown (cash, card, e-wallet) with percentages
- [ ] T020 [US1] Integrate TodaysSalesWidget into DashboardView at `src/views/DashboardView.vue` with lazy loading (widget loads data on mount)
- [ ] T021 [US1] Add SQL query for today's sales: SELECT COUNT(*), SUM(total), SUM(discount_total), AVG(total) FROM sales WHERE DATE(created_at) = DATE('now') AND status='PAID' AND sale_type='SALE'
- [ ] T022 [US1] Add SQL query for payment breakdown: SELECT payment_method, SUM(amount) FROM sale_payments JOIN sales WHERE DATE(created_at) = DATE('now') GROUP BY payment_method
- [ ] T023 [US1] Add "View Details" link to widget that navigates to Daily Sales Report with today's date pre-filtered
- [ ] T024 [US1] Add empty state handling: display "No sales yet today" message when transaction_count = 0

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently - today's sales widget works

---

## Phase 4: User Story 2 - Shift Status Widget (Priority: P2)

**Goal**: Shift status visibility is essential for cashier accountability

**Independent Test**: Open a shift and verify that the widget displays accurate status and expected cash

### Implementation for User Story 2

- [ ] T025 [P] [US2] Create FetchShiftStatus use-case in `src/use-cases/dashboard/FetchShiftStatus.ts` to query current shift (WHERE device_id=? AND status='OPEN'), calculate elapsed time and expected cash
- [ ] T026 [P] [US2] Create useShiftStatus composable in `src/composables/useShiftStatus.ts` with methods: fetchShiftStatus, refresh, and reactive shiftStatus state
- [ ] T027 [P] [US2] Create ShiftStatusWidget component in `src/components/dashboard/widgets/ShiftStatusWidget.vue` to display shift info (status badge, opened at, elapsed time, opening balance, expected cash) with "Open Shift" or "Close Shift" button
- [ ] T028 [P] [US2] Create ShiftStatusBadge component in `src/components/dashboard/ShiftStatusBadge.vue` as status badge (OPEN in green, CLOSED in gray, OVERDUE in orange/red if >12 hours)
- [ ] T029 [US2] Integrate ShiftStatusWidget into DashboardView with lazy loading
- [ ] T030 [US2] Add elapsed time calculation: (current_time - opened_at) in minutes, format as "5h 30m"
- [ ] T031 [US2] Add expected cash calculation: opening_balance + cash_sales - cash_out (use CalculateExpectedCash use-case from Feature #7 if exists)
- [ ] T032 [US2] Add conditional button display: "Open Shift" when status=CLOSED, "Close Shift" when status=OPEN
- [ ] T033 [US2] Add "Close Shift" button click handler that navigates to shift closing screen
- [ ] T034 [US2] Add overdue shift warning: display warning badge if elapsed_time > 12 hours "Shift open for 14h 25m - consider closing shift"

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently - sales and shift widgets functional

---

## Phase 5: User Story 3 - Low Stock Alerts Widget (Priority: P3)

**Goal**: Proactive low stock warnings prevent stockouts

**Independent Test**: Set product quantities below reorder points and verify widget displays alerts

### Implementation for User Story 3

- [ ] T035 [P] [US3] Create FetchLowStockAlerts use-case in `src/use-cases/dashboard/FetchLowStockAlerts.ts` to query products WHERE quantity_on_hand < reorder_point, order by status (OUT_OF_STOCK first, then LOW_STOCK), LIMIT 5
- [ ] T036 [P] [US3] Create useLowStockAlerts composable in `src/composables/useLowStockAlerts.ts` with methods: fetchLowStockAlerts, refresh
- [ ] T037 [P] [US3] Create LowStockAlertsWidget component in `src/components/dashboard/widgets/LowStockAlertsWidget.vue` to display low stock items with count badge and list
- [ ] T038 [P] [US3] Create LowStockItem component in `src/components/dashboard/LowStockItem.vue` to display single low stock product (name, current stock, reorder point, status badge)
- [ ] T039 [US3] Integrate LowStockAlertsWidget into DashboardView with lazy loading
- [ ] T040 [US3] Add SQL query: JOIN stock_balances with products WHERE quantity < reorder_point, calculate stock_status (OUT_OF_STOCK if qty=0, LOW_STOCK if qty>0 and qty<reorder_point)
- [ ] T041 [US3] Add status color coding: OUT_OF_STOCK in red, LOW_STOCK in yellow/orange
- [ ] T042 [US3] Add "View All Low Stock" link that navigates to Inventory page with LOW_STOCK filter applied
- [ ] T043 [US3] Add empty state handling: display "All products adequately stocked" with green checkmark when no low stock items

**Checkpoint**: All user stories 1, 2, AND 3 should now be independently functional - core dashboard widgets work

---

## Phase 6: User Story 4 - Quick Actions Panel (Priority: P4)

**Goal**: Quick actions reduce navigation time for common workflows

**Independent Test**: Click quick action buttons and verify navigation to correct screens

### Implementation for User Story 4

- [ ] T044 [P] [US4] Create QuickActionsWidget component in `src/components/dashboard/widgets/QuickActionsWidget.vue` to display large action buttons (New Sale, Receive Stock, View Reports, Close Shift, Generate Z-Reading)
- [ ] T045 [US4] Integrate QuickActionsWidget into DashboardView
- [ ] T046 [US4] Add "New Sale" button with click handler: navigate to Register screen (/register) with focus on barcode scan input
- [ ] T047 [US4] Add "Receive Stock" button with click handler: navigate to stock receiving screen (/inventory/receive)
- [ ] T048 [US4] Add "View Reports" button with click handler: navigate to reports dashboard (/reports)
- [ ] T049 [US4] Add "Close Shift" button with conditional visibility (visible only when shift is OPEN), click handler navigates to close shift screen
- [ ] T050 [US4] Add "Open Shift" button with conditional visibility (visible only when shift is CLOSED), click handler navigates to open shift screen
- [ ] T051 [US4] Add "Generate Z-Reading" button with click handler: navigate to Z-reading screen (/reports/z-reading) with date pre-filled to today
- [ ] T052 [US4] Add permission-based visibility: hide "View Reports" button if user does not have reports:view permission
- [ ] T053 [US4] Add permission-based visibility: hide "Receive Stock" button if user does not have inventory:receive permission

**Checkpoint**: User Stories 1-4 complete - essential dashboard widgets functional

---

## Phase 7: User Story 5 - Top Products Today Widget (Priority: P5)

**Goal**: Top products visibility helps identify daily trends

**Independent Test**: Create sales with various products and verify top 5 ranking

### Implementation for User Story 5

- [ ] T054 [P] [US5] Create FetchTopProductsToday use-case in `src/use-cases/dashboard/FetchTopProductsToday.ts` to query sale_lines WHERE DATE(created_at) = TODAY, GROUP BY product_id, ORDER BY revenue DESC LIMIT 5
- [ ] T055 [P] [US5] Create useTopProductsToday composable in `src/composables/useTopProductsToday.ts` with methods: fetchTopProducts, refresh
- [ ] T056 [P] [US5] Create TopProductsWidget component in `src/components/dashboard/widgets/TopProductsWidget.vue` to display top 5 products by revenue for today
- [ ] T057 [P] [US5] Create TopProductItem component in `src/components/dashboard/TopProductItem.vue` to display single product (rank, name, units sold, revenue)
- [ ] T058 [US5] Integrate TopProductsWidget into DashboardView with lazy loading
- [ ] T059 [US5] Add SQL query: SELECT product_id, SUM(quantity) as units_sold, SUM(line_total) as revenue FROM sale_lines JOIN sales WHERE DATE(created_at) = DATE('now') GROUP BY product_id ORDER BY revenue DESC LIMIT 5
- [ ] T060 [US5] Add rank assignment: 1-5 based on revenue order
- [ ] T061 [US5] Add "View Full Report" link that navigates to Top Products Report (/reports/top-products) pre-filtered for today
- [ ] T062 [US5] Add empty state handling: display "No products sold yet today" when no sales exist

**Checkpoint**: All user stories 1-5 complete - analytics widgets functional

---

## Phase 8: User Story 6 - System Alerts and Notifications (Priority: P6)

**Goal**: System alerts keep users informed of important issues

**Independent Test**: Create conditions that trigger alerts and verify they appear on dashboard

### Implementation for User Story 6

- [ ] T063 [P] [US6] Create GenerateSystemAlerts use-case in `src/use-cases/dashboard/GenerateSystemAlerts.ts` to check conditions (missing Z-reading, overdue shift, low stock, out of stock) and generate alert objects
- [ ] T064 [P] [US6] Create useSystemAlerts composable in `src/composables/useSystemAlerts.ts` with methods: generateAlerts, resolveAlert, refresh
- [ ] T065 [P] [US6] Create SystemAlertsWidget component in `src/components/dashboard/widgets/SystemAlertsWidget.vue` to display system alerts ordered by severity (CRITICAL > WARNING > INFO)
- [ ] T066 [P] [US6] Create AlertItem component in `src/components/dashboard/AlertItem.vue` to display single alert (icon, severity badge, message, click-to-navigate if actionable)
- [ ] T067 [US6] Integrate SystemAlertsWidget into DashboardView with lazy loading
- [ ] T068 [US6] Implement missing Z-reading check: query z_readings WHERE z_date = yesterday, if not found create CRITICAL alert "Z-reading not generated for [date]"
- [ ] T069 [US6] Implement overdue shift check: query shifts WHERE status='OPEN' AND opened_at < 12 hours ago, if found create WARNING alert "Shift open for [duration] - consider closing"
- [ ] T070 [US6] Implement low stock check: count products WHERE quantity < reorder_point, if count > 0 create INFO alert "[count] products below reorder point"
- [ ] T071 [US6] Implement out of stock check: count products WHERE quantity = 0, if count > 0 create WARNING alert "[count] products out of stock"
- [ ] T072 [US6] Add alert severity color coding: CRITICAL in red, WARNING in yellow/orange, INFO in blue
- [ ] T073 [US6] Add alert click-to-navigate: Z-reading alert navigates to Z-reading screen for yesterday, shift alert navigates to close shift screen
- [ ] T074 [US6] Add alert auto-resolution: remove Z-reading alert when Z-reading is generated for that date

**Checkpoint**: All user stories 1-6 complete - full dashboard functional

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T075 [P] Create DashboardLayout component in `src/components/dashboard/DashboardLayout.vue` as grid/flex container for widgets with responsive design (2 columns on desktop, 1 column on tablet)
- [ ] T076 [P] Create DashboardView at `src/views/DashboardView.vue` as main dashboard screen (default landing page) that orchestrates all widgets
- [ ] T077 [P] Create useDashboard composable in `src/composables/useDashboard.ts` to orchestrate all dashboard widgets (loadDashboard, refreshDashboard, refreshWidget)
- [ ] T078 [P] Create RefreshDashboard use-case in `src/use-cases/dashboard/RefreshDashboard.ts` to refresh all widget data in parallel (calls all FetchX use-cases with Promise.all)
- [ ] T079 [P] Create useDashboardRefresh composable in `src/composables/useDashboardRefresh.ts` for auto-refresh logic (60s interval, pause when tab hidden using Visibility API)
- [ ] T080 [P] Create dashboardStore in `src/stores/dashboardStore.ts` for dashboard state management (widget data, cache, last refresh time)
- [ ] T081 [P] Create alertStore in `src/stores/alertStore.ts` for system alerts state management
- [ ] T082 Add dashboard route as default landing screen in `src/router/index.ts`: path: '/', name: 'dashboard', component: DashboardView
- [ ] T083 Add manual refresh functionality: F5 key or refresh button to reload all dashboard data
- [ ] T084 Add auto-refresh toggle: allow users to enable/disable auto-refresh (default enabled with 60s interval)
- [ ] T085 Add widget lazy loading: display skeleton loaders while widget data is fetching
- [ ] T086 Add performance optimization: use widget caching with 30-60s TTL to prevent redundant queries
- [ ] T087 Add permission-based widget filtering: hide widgets based on user permissions (cashiers see limited widgets, managers see all)
- [ ] T088 Add responsive design testing: verify dashboard layout adapts correctly from 1024px to 1920px width
- [ ] T089 Add empty dashboard handling: display welcome message "Welcome to ZoomIn POS - Open a shift to begin sales" when no data exists
- [ ] T090 Add performance monitoring: measure dashboard load time (target < 2s for all widgets)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-8)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 → P2 → P3 → P4 → P5 → P6)
- **Polish (Phase 9)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P2)**: Can start after Foundational (Phase 2) - Independent from US1
- **User Story 3 (P3)**: Can start after Foundational (Phase 2) - Independent from US1-2
- **User Story 4 (P4)**: Can start after Foundational (Phase 2) - Independent from US1-3
- **User Story 5 (P5)**: Can start after Foundational (Phase 2) - Independent from US1-4
- **User Story 6 (P6)**: Can start after Foundational (Phase 2) - Independent from US1-5

### Within Each User Story

- Use-cases before composables
- Composables before UI components
- Components before integration into views
- Core implementation before polish features
- Story complete before moving to next priority

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- Once Foundational phase completes, ALL USER STORIES can start in parallel (completely independent)
- Within each story, tasks marked [P] can run in parallel
- Different user stories can be worked on in parallel by different team members

---

## Implementation Strategy

### MVP First (User Story 1-3 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1 (Today's Sales)
4. Complete Phase 4: User Story 2 (Shift Status)
5. Complete Phase 5: User Story 3 (Low Stock Alerts)
6. **STOP and VALIDATE**: Test US1-3 independently
7. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo
4. Add User Story 3 → Test independently → Deploy/Demo
5. Add User Story 4 → Test independently → Deploy/Demo
6. Add User Story 5 → Test independently → Deploy/Demo
7. Add User Story 6 → Test independently → Deploy/Demo
8. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers (ALL STORIES CAN BE PARALLEL):

1. Team completes Setup + Foundational together
2. Once Foundational is done, split team:
   - Developer A: User Story 1 (Today's Sales Widget)
   - Developer B: User Story 2 (Shift Status Widget)
   - Developer C: User Story 3 (Low Stock Alerts Widget)
   - Developer D: User Story 4 (Quick Actions Panel)
   - Developer E: User Story 5 (Top Products Widget)
   - Developer F: User Story 6 (System Alerts Widget)
3. All stories complete independently and integrate seamlessly into DashboardView

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Avoid: vague tasks, same file conflicts, cross-story dependencies that break independence
- **NOTE**: All user stories in this feature are independent of each other - perfect for parallel development
- Dashboard is the default landing screen after login (configured in router)
