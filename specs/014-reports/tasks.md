# Tasks: Reports

**Input**: Design documents from `/specs/014-reports/`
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

- [ ] T001 Create database migration file at `src/db/schema/migrations/014_add_reporting_tables.sql` for z_readings, fiscal_journal_entries, report_cache tables
- [ ] T002 [P] Create TypeScript interfaces in `src/types/reports.ts` for DailySalesReport, ZReading, TenderSummary, TopProductsReport, CashierPerformanceReport, InventoryValuationReport
- [ ] T003 [P] Create TypeScript interfaces in `src/types/reportFilters.ts` for ReportDateRange, ReportFilters, DatePreset enum
- [ ] T004 [P] Create TypeScript interfaces in `src/types/fiscalJournal.ts` for FiscalJournalEntry, ExportFormat enum

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T005 Create ZReadingRepository class in `src/db/repositories/ZReadingRepository.ts` with CRUD methods (create, findByDate, findByDateRange, update)
- [ ] T006 [P] Create FiscalJournalRepository class in `src/db/repositories/FiscalJournalRepository.ts` with methods (create, findByType, findByDateRange)
- [ ] T007 [P] Create ReportCacheRepository class in `src/db/repositories/ReportCacheRepository.ts` with methods (get, set, invalidate, cleanup expired cache entries)
- [ ] T008 [P] Create SalesReportRepository class in `src/db/repositories/SalesReportRepository.ts` with aggregation queries (dailySalesSummary, tenderSummary, topProducts, cashierPerformance)
- [ ] T009 Create utility functions in `src/utils/reportCalculations.ts` for pure report calculation functions (calculateNetSales, calculateMargin, aggregatePayments)
- [ ] T010 [P] Create utility functions in `src/utils/hashCalculations.ts` for SHA-256 hash chain calculations (calculateZReadingHash, verifyHashChain)
- [ ] T011 [P] Create utility functions in `src/utils/csvFormatter.ts` for CSV formatting and UTF-8 BOM handling (formatCSV, addUTF8BOM, downloadCSV)
- [ ] T012 [P] Create utility functions in `src/utils/dateRangeHelpers.ts` for date range preset calculations (today, yesterday, thisWeek, lastWeek, thisMonth, customRange)
- [ ] T013 [P] Create DateRangePicker component in `src/components/ui/date-range-picker/DateRangePicker.vue` for date range selection with presets (Today, Yesterday, This Week, Custom)

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Daily Sales Report (Priority: P1) 🎯 MVP

**Goal**: Daily sales reporting is the most fundamental business intelligence need

**Independent Test**: Create sales for a specific day and verify that the daily sales report displays accurate totals

### Implementation for User Story 1

- [ ] T014 [P] [US1] Create GenerateDailySalesReport use-case in `src/use-cases/reports/GenerateDailySalesReport.ts` with SQL aggregation (gross_sales, returns, net_sales, vat_amount, total_discounts, senior_pwd_discounts, transaction_count) and date range filter
- [ ] T015 [P] [US1] Create useDailySalesReport composable in `src/composables/useDailySalesReport.ts` with methods: generate, exportCSV, and reactive report state
- [ ] T016 [P] [US1] Create DailySalesReportTable component in `src/components/reports/DailySalesReportTable.vue` using DataTable component to display sales summary with columns (date, gross sales, returns, net sales, VAT, discounts, transaction count)
- [ ] T017 [P] [US1] Create ReportDateRangeFilter component in `src/components/reports/ReportDateRangeFilter.vue` with preset buttons (Today, Yesterday, This Week, Last Week, This Month, Custom)
- [ ] T018 [P] [US1] Create ReportExportButton component in `src/components/reports/ReportExportButton.vue` for CSV export with loading state and success notification
- [ ] T019 [US1] Create DailySalesReportView at `src/views/reports/DailySalesReportView.vue` with date range filter, report table, and export button
- [ ] T020 [US1] Add SQL query in SalesReportRepository for daily sales aggregation: GROUP BY DATE(created_at), calculate SUM(total), COUNT(*), SUM(discount_total), SUM(tax_total)
- [ ] T021 [US1] Add discount breakdown calculation (split senior/PWD discounts from other discounts by checking discount_type in sale_discounts)
- [ ] T022 [US1] Implement CSV export in ExportReportToCSV use-case with headers (Date, Gross Sales, Returns, Net Sales, VAT, Total Discounts, Senior/PWD Discounts, Transaction Count) and formatted rows
- [ ] T023 [US1] Add report generation timestamp and date range metadata to report result
- [ ] T024 [US1] Add performance optimization: create index on sales(created_at, store_id) for fast date range queries

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently - daily sales reports work

---

## Phase 4: User Story 2 - Z-Reading End-of-Day Report (Priority: P2)

**Goal**: Z-reading is mandated by Philippine BIR for fiscal compliance

**Independent Test**: Generate a Z-reading for a specific date and verify the hash chain integrity

### Implementation for User Story 2

- [ ] T025 [P] [US2] Create GenerateZReading use-case in `src/use-cases/reports/GenerateZReading.ts` with financial totals aggregation (opening_balance, total_sales, cash_in, cash_out, expected_cash, actual_cash, variance) and hash calculation
- [ ] T026 [P] [US2] Create VerifyZReadingHash use-case in `src/use-cases/reports/VerifyZReadingHash.ts` to verify hash chain integrity (recalculate hashes and compare with stored values)
- [ ] T027 [US2] Create FinalizeZReading use-case in `src/use-cases/reports/FinalizeZReading.ts` to update status from PRELIMINARY to FINALIZED and lock actual_cash value
- [ ] T028 [P] [US2] Create useZReading composable in `src/composables/useZReading.ts` with methods: fetchZReadings, generateZReading, finalizeZReading, verifyHashChain, exportToCSV
- [ ] T029 [P] [US2] Create ZReadingViewer component in `src/components/reports/ZReadingViewer.vue` to display Z-reading details with hash verification status
- [ ] T030 [P] [US2] Create ZReadingGeneratorDialog component in `src/components/reports/ZReadingGeneratorDialog.vue` for generating Z-reading with date input and actual cash count input
- [ ] T031 [US2] Create ZReadingView at `src/views/reports/ZReadingView.vue` for Z-reading list and detail view with generate button and hash verification
- [ ] T032 [US2] Implement SHA-256 hash calculation function in hashCalculations.ts: hash input = (z_date + opening_balance + total_sales + actual_cash + prev_hash)
- [ ] T033 [US2] Add hash chain verification logic: fetch all Z-readings chronologically, verify each prev_hash matches previous hash, verify recalculated hash matches stored hash
- [ ] T034 [US2] Add duplicate Z-reading prevention: check UNIQUE constraint on (store_id, z_date) and display error "Z-reading already exists for this date"
- [ ] T035 [US2] Implement Z-reading CSV export in BIR-compliant format with columns: Date, Opening Balance, Total Sales, Cash In, Cash Out, Expected Cash, Actual Cash, Cash Variance, Transaction Count, Hash
- [ ] T036 [US2] Create fiscal_journal_entry record when Z-reading is exported (journal_type=ZREADING, export_format=CSV, file_hash)
- [ ] T037 [US2] Add audit logging to GenerateZReading use-case to log ZREADING_GENERATED event with z_date, user_id, hash to audit_ledger

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently - daily sales and Z-reading functional

---

## Phase 5: User Story 3 - Tender Summary Report (Priority: P3)

**Goal**: Payment method breakdown enables accurate cash drawer reconciliation

**Independent Test**: Create sales with different payment methods and verify that tender summary aggregates correctly

### Implementation for User Story 3

- [ ] T038 [P] [US3] Create GenerateTenderSummary use-case in `src/use-cases/reports/GenerateTenderSummary.ts` with SQL aggregation (GROUP BY payment_method, SUM(amount), COUNT DISTINCT sale_id) and calculate percentages
- [ ] T039 [P] [US3] Create useTenderSummary composable in `src/composables/useTenderSummary.ts` with methods: generate, exportCSV
- [ ] T040 [P] [US3] Create TenderSummaryTable component in `src/components/reports/TenderSummaryTable.vue` using DataTable to display payment method breakdown with columns (payment method, total amount, transaction count, avg transaction, percentage)
- [ ] T041 [US3] Create TenderSummaryView at `src/views/reports/TenderSummaryView.vue` with date range filter and export button
- [ ] T042 [US3] Add SQL query in SalesReportRepository for tender summary: JOIN sale_payments with sales, GROUP BY payment_method, calculate SUM(amount), COUNT(sale_id)
- [ ] T043 [US3] Add optional refund/gross separation: calculate gross_received (positive amounts) and refunds (negative amounts from returns) per payment method
- [ ] T044 [US3] Add percentage calculation: (payment_method_total / grand_total * 100)
- [ ] T045 [US3] Implement CSV export with columns: Payment Method, Total Amount, Transaction Count, Avg Amount, Percentage of Total

**Checkpoint**: All user stories 1, 2, AND 3 should now be independently functional - basic reports complete

---

## Phase 6: User Story 4 - Top Products Report (Priority: P4)

**Goal**: Top products analysis drives inventory planning and merchandising decisions

**Independent Test**: Create sales with various products and verify that top products report ranks correctly

### Implementation for User Story 4

- [ ] T046 [P] [US4] Create GenerateTopProductsReport use-case in `src/use-cases/reports/GenerateTopProductsReport.ts` with SQL aggregation (GROUP BY product_id, SUM(quantity), SUM(quantity * price) AS revenue, ORDER BY revenue DESC or quantity DESC, LIMIT)
- [ ] T047 [P] [US4] Create useTopProductsReport composable in `src/composables/useTopProductsReport.ts` with methods: generate(sortBy, limit), exportCSV
- [ ] T048 [P] [US4] Create TopProductsTable component in `src/components/reports/TopProductsTable.vue` using DataTable to display top products with columns (rank, product name, SKU, category, units sold, total revenue, avg price)
- [ ] T049 [US4] Create TopProductsView at `src/views/reports/TopProductsView.vue` with date range filter, sort toggle (revenue vs quantity), limit selector (top 10/20/50), category filter, export button
- [ ] T050 [US4] Add SQL query in SalesReportRepository: JOIN sale_lines with sales and products, GROUP BY product_id, calculate SUM(quantity), SUM(line_total), AVG(unit_price)
- [ ] T051 [US4] Add sort toggle UI: radio buttons for "Sort by Revenue" (default) vs "Sort by Quantity"
- [ ] T052 [US4] Add limit selector UI: dropdown for Top 10, Top 20, Top 50 (default 10)
- [ ] T053 [US4] Add category filter: dropdown to filter by category_id (optional, "All Categories" default)
- [ ] T054 [US4] Handle deleted products: display product name from sale_lines.description (snapshot), mark as "(Deleted)" if product_id no longer exists in products table
- [ ] T055 [US4] Implement CSV export with columns: Rank, Product Name, SKU, Category, Units Sold, Total Revenue, Avg Price

**Checkpoint**: User Stories 1-4 complete - operational reports functional

---

## Phase 7: User Story 5 - Cashier Performance Report (Priority: P5)

**Goal**: Cashier performance tracking enables workforce management

**Independent Test**: Create sales attributed to different cashiers and verify performance metrics

### Implementation for User Story 5

- [ ] T056 [P] [US5] Create GenerateCashierPerformanceReport use-case in `src/use-cases/reports/GenerateCashierPerformanceReport.ts` with SQL aggregation (GROUP BY cashier_user_id, COUNT(*), SUM(total), AVG(total), SUM(discount_total), void count from audit_ledger)
- [ ] T057 [P] [US5] Create useCashierPerformanceReport composable in `src/composables/useCashierPerformanceReport.ts` with methods: generate, exportCSV
- [ ] T058 [P] [US5] Create CashierPerformanceTable component in `src/components/reports/CashierPerformanceTable.vue` using DataTable to display cashier metrics with columns (cashier name, transaction count, total sales, avg transaction, total discounts, discount rate, void count)
- [ ] T059 [US5] Create CashierPerformanceView at `src/views/reports/CashierPerformanceView.vue` with date range filter, cashier filter (optional), export button
- [ ] T060 [US5] Add SQL query in SalesReportRepository: JOIN sales with users (cashiers), GROUP BY cashier_user_id, calculate COUNT(*), SUM(total), AVG(total), SUM(discount_total)
- [ ] T061 [US5] Add discount rate calculation: (total_discounts / total_sales * 100)
- [ ] T062 [US5] Add void count subquery: SELECT COUNT(*) FROM audit_ledger WHERE event_type='SALE_VOID' AND actor_user_id=cashier_id AND date within range
- [ ] T063 [US5] Add items per transaction calculation: SUM(line_count) / transaction_count (requires counting lines per sale)
- [ ] T064 [US5] Implement CSV export with columns: Cashier Name, Total Transactions, Total Sales, Avg Transaction, Items Per Transaction, Total Discounts, Discount Rate, Void Count

**Checkpoint**: All user stories 1-5 complete - workforce reports functional

---

## Phase 8: User Story 6 - Inventory Valuation Report (Priority: P6)

**Goal**: Inventory valuation is essential for financial reporting

**Independent Test**: Set product costs and stock quantities, run valuation report, verify calculations

### Implementation for User Story 6

- [ ] T065 [P] [US6] Create GenerateInventoryValuationReport use-case in `src/use-cases/reports/GenerateInventoryValuationReport.ts` with SQL aggregation (SUM(quantity * cost), SUM(quantity * price), calculate margin) and optional GROUP BY category or brand
- [ ] T066 [P] [US6] Create useInventoryValuationReport composable in `src/composables/useInventoryValuationReport.ts` with methods: generate(groupBy), exportCSV
- [ ] T067 [P] [US6] Create InventoryValuationTable component in `src/components/reports/InventoryValuationTable.vue` using DataTable to display valuation with columns (SKU, product name, category, quantity on hand, unit cost, total cost value, unit price, total retail value, potential margin)
- [ ] T068 [US6] Create InventoryValuationView at `src/views/reports/InventoryValuationView.vue` with group by toggle (by category vs by product), export button
- [ ] T069 [US6] Add SQL query in SalesReportRepository: JOIN stock_balances with products, calculate SUM(quantity * cost) AS total_cost_value, SUM(quantity * price) AS total_retail_value, potential_margin = retail - cost
- [ ] T070 [US6] Add total summary row: total SKUs (COUNT DISTINCT product_id), total units (SUM quantity_on_hand), total cost value, total retail value, overall margin %
- [ ] T071 [US6] Add negative stock alert section: filter WHERE quantity_on_hand < 0, display separately with warning icon
- [ ] T072 [US6] Add zero-stock handling: include products with quantity=0 in SKU count but ₱0 valuation
- [ ] T073 [US6] Add group by category logic: GROUP BY category_id, SUM values per category, display category breakdown
- [ ] T074 [US6] Implement CSV export with detail rows: SKU, Product Name, Category, Quantity On Hand, Unit Cost, Total Cost Value, Unit Price, Total Retail Value, Margin %

**Checkpoint**: All user stories 1-6 complete - full reporting suite functional

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T075 [P] Create ReportsView at `src/views/reports/ReportsView.vue` as main reports dashboard with cards for each report type (Daily Sales, Z-Reading, Tender Summary, Top Products, Cashier Performance, Inventory Valuation)
- [ ] T076 [P] Create ReportMetadata component in `src/components/reports/ReportMetadata.vue` to display report metadata (generated_at, date_range, hash for Z-reading)
- [ ] T077 [P] Create ExportReportToCSV use-case in `src/use-cases/reports/ExportReportToCSV.ts` as generic CSV export use-case (accepts report type, data, filename)
- [ ] T078 [P] Create useCSVExporter composable in `src/composables/useCSVExporter.ts` with methods: exportToCSV(options), downloadCSV(content, filename)
- [ ] T079 [P] Create useReportCache composable in `src/composables/useReportCache.ts` with TTL-based caching (5-minute cache, invalidate on new sales)
- [ ] T080 Add performance optimization indexes: idx_sales_created_at, idx_sale_payments_method, idx_sale_lines_product, idx_cashier_user
- [ ] T081 Add report generation loading indicators (skeleton loaders while queries run)
- [ ] T082 Add empty state handling: "No data for selected period" message when queries return zero results
- [ ] T083 Add permission checks: only managers/supervisors can access reports (reports:view permission)
- [ ] T084 Add date range validation: ensure from_date <= to_date, limit date range to 90 days (configurable)
- [ ] T085 Add CSV filename standardization: report_type_date_range_timestamp.csv (e.g., daily_sales_2026-01-20_exported_at_2026-01-21T09-30.csv)
- [ ] T086 Add hash chain verification background job to periodically check Z-reading integrity and alert on tampering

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
- Core implementation before audit logging
- Story complete before moving to next priority

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- Once Foundational phase completes, ALL USER STORIES can start in parallel (completely independent)
- Within each story, tasks marked [P] can run in parallel
- Different user stories can be worked on in parallel by different team members

---

## Implementation Strategy

### MVP First (User Story 1-2 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1 (Daily Sales Report)
4. Complete Phase 4: User Story 2 (Z-Reading)
5. **STOP and VALIDATE**: Test US1+US2 independently
6. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo (BIR compliance)
4. Add User Story 3 → Test independently → Deploy/Demo
5. Add User Story 4 → Test independently → Deploy/Demo
6. Add User Story 5 → Test independently → Deploy/Demo
7. Add User Story 6 → Test independently → Deploy/Demo
8. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers (ALL STORIES CAN BE PARALLEL):

1. Team completes Setup + Foundational together
2. Once Foundational is done, split team:
   - Developer A: User Story 1 (Daily Sales)
   - Developer B: User Story 2 (Z-Reading)
   - Developer C: User Story 3 (Tender Summary)
   - Developer D: User Story 4 (Top Products)
   - Developer E: User Story 5 (Cashier Performance)
   - Developer F: User Story 6 (Inventory Valuation)
3. All stories complete independently and integrate seamlessly

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Avoid: vague tasks, same file conflicts, cross-story dependencies that break independence
- **NOTE**: All user stories in this feature are independent of each other - perfect for parallel development
