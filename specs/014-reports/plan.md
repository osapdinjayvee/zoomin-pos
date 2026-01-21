# Implementation Plan: Reports

**Branch**: `014-reports` | **Date**: 2026-01-21 | **Spec**: [spec.md](./spec.md)

## Summary

Implement comprehensive reporting system with Daily Sales, Z-Reading (BIR-compliant end-of-day), Tender Summary, Top Products, Cashier Performance, and Inventory Valuation reports. All reports support date range filtering (presets: Today, Yesterday, This Week, Custom) and CSV export. Z-reading uses SHA-256 hash chains for tamper detection. System generates fiscal journal entries compatible with BIR eSales requirements. Reports optimized for performance (< 3s for 30-day ranges) with optional caching. All reports use reusable DataTable component with sorting, filtering, and pagination.

## Technical Context

**Language/Version**: TypeScript 5.x, Vue 3 (Composition API)
**Primary Dependencies**: Vue 3, Pinia (state management), shadcn-vue (UI components), Vite, better-sqlite3 (Node.js SQLite driver)
**Storage**: SQLite (local database, offline-first)
**Testing**: Vitest (unit tests), Playwright (E2E tests)
**Target Platform**: Desktop (Electron) - primary, Mobile (Capacitor) - future
**Project Type**: Web application (Vue SPA with future Electron/Capacitor wrappers)
**Performance Goals**: Reports < 3s for 30-day range, Z-reading generation < 2s, CSV export < 5s, hash calculation < 100ms
**Constraints**: Offline-capable (100% SQLite), BIR-compliant Z-reading with tamper-evident hashes, append-only fiscal records
**Scale/Scope**: Support 100,000+ transactions, 1000+ products, 50+ cashiers per store, 90-day date ranges with pagination

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Principle Compliance

✅ **I. Offline-First**: All report generation works 100% offline using local SQLite
✅ **II. Data Integrity & Auditability**: Z-readings immutable with SHA-256 hash chains, fiscal journal entries append-only
✅ **III. Compliance-Oriented**: Z-reading format BIR-compliant, exportable as eSales Journal CSV, tamper-evident records
✅ **IV. Test-Driven Development**: Each user story (P1-P6) has test scenarios; tests written before implementation
✅ **V. Extensibility & Modularity**: Report generation abstracted in use-cases, exporters pluggable (CSV now, PDF/JSON future)

### Gates

✅ **Security**: Report access requires appropriate permissions (manager/supervisor role for sensitive reports)
✅ **Performance**: Optimized SQL queries with indexes on sale_date, cashier_user_id, product_id, payment_method
✅ **Technology**: Vue 3 + shadcn-vue components (DataTable, DateRangePicker, Card), SQLite for storage
✅ **Compliance**: Z-reading hash includes prev_hash for chain integrity, exports include timestamp and hash
✅ **Documentation**: References `.docs/03-data-model.md` (z_readings, fiscal_journal_entries), `.docs/05-workflows.md`, `.docs/06-bir-compliance-ph.md`

**GATE STATUS**: ✅ PASS - No violations. All constitution principles satisfied.

## Project Structure

### Documentation (this feature)

```text
specs/014-reports/
├── plan.md              # This file
├── research.md          # Phase 0: Technical research (SQL aggregations, hash algorithms, CSV export)
├── data-model.md        # Phase 1: Database schema (z_readings, fiscal_journal_entries, report_cache)
├── quickstart.md        # Phase 1: Developer setup guide
├── contracts/           # Phase 1: API contracts (composables interface, use-case signatures)
│   ├── composables.ts   # Vue composable interfaces (useReportGenerator, useZReading, useCSVExporter)
│   └── use-cases.ts     # Use-case signatures (GenerateDailySalesReport, GenerateZReading, etc.)
└── tasks.md             # Phase 2: Implementation tasks (created by /tasks command)
```

### Source Code (repository root)

```text
src/
├── components/
│   ├── ui/                              # shadcn-vue base components (reused)
│   │   ├── data-table/                  # Reusable DataTable component
│   │   │   ├── DataTable.vue            # Main table with sorting, filtering, pagination
│   │   │   ├── DataTablePagination.vue  # Pagination controls
│   │   │   ├── DataTableToolbar.vue     # Search/filter toolbar
│   │   │   └── columns.ts               # Column definition helpers
│   │   ├── date-range-picker/           # Date range picker component
│   │   │   ├── DateRangePicker.vue      # Main picker with presets
│   │   │   └── presets.ts               # Date presets (Today, Yesterday, etc.)
│   │   ├── dialog/                      # Dialog components
│   │   ├── card/                        # Card components
│   │   ├── badge/                       # Badge components
│   │   ├── button/
│   │   └── alert/
│   ├── reports/                         # Feature-specific components
│   │   ├── ReportDateRangeFilter.vue    # Date range filter with presets
│   │   ├── ReportExportButton.vue       # CSV export button
│   │   ├── DailySalesReportTable.vue    # Daily sales report display (uses DataTable)
│   │   ├── ZReadingViewer.vue           # Z-reading display with hash verification
│   │   ├── ZReadingGeneratorDialog.vue  # Generate Z-reading dialog
│   │   ├── TenderSummaryTable.vue       # Tender summary display
│   │   ├── TopProductsTable.vue         # Top products display with sort toggles
│   │   ├── CashierPerformanceTable.vue  # Cashier performance display
│   │   ├── InventoryValuationTable.vue  # Inventory valuation display
│   │   └── ReportMetadata.vue           # Report metadata (generated_at, date_range, hash)
│   └── shared/
│       ├── CurrencyDisplay.vue          # Format PHP currency
│       ├── DateRangePicker.vue          # Date range selector
│       └── ExportButton.vue             # CSV export button
│
├── composables/
│   ├── useReportGenerator.ts            # Generic report generation logic
│   ├── useDailySalesReport.ts           # Daily sales report generation
│   ├── useZReading.ts                   # Z-reading generation and hash calculation
│   ├── useTenderSummary.ts              # Tender summary report generation
│   ├── useTopProductsReport.ts          # Top products report generation
│   ├── useCashierPerformanceReport.ts   # Cashier performance report generation
│   ├── useInventoryValuationReport.ts   # Inventory valuation report generation
│   ├── useCSVExporter.ts                # CSV export logic with UTF-8 BOM
│   ├── useReportCache.ts                # Optional report caching logic
│   └── useDatabase.ts                   # SQLite database access (reused)
│
├── use-cases/
│   ├── reports/
│   │   ├── GenerateDailySalesReport.ts    # Daily sales aggregation use-case
│   │   ├── GenerateZReading.ts            # Z-reading generation with hash
│   │   ├── GenerateTenderSummary.ts       # Tender summary aggregation
│   │   ├── GenerateTopProductsReport.ts   # Top products aggregation
│   │   ├── GenerateCashierPerformanceReport.ts  # Cashier performance aggregation
│   │   ├── GenerateInventoryValuationReport.ts  # Inventory valuation calculation
│   │   ├── ExportReportToCSV.ts           # Generic CSV export use-case
│   │   └── VerifyZReadingHash.ts          # Verify Z-reading hash chain integrity
│
├── stores/
│   ├── reportStore.ts                   # Pinia store for report state, cache, active filters
│   └── zReadingStore.ts                 # Pinia store for Z-readings, hash chain state
│
├── db/
│   ├── schema/
│   │   ├── reporting.sql                # z_readings, fiscal_journal_entries, report_cache tables
│   │   └── migrations/
│   │       └── 014_add_reporting_tables.sql
│   └── repositories/
│       ├── ZReadingRepository.ts        # Z-reading CRUD
│       ├── FiscalJournalRepository.ts   # Fiscal journal entries CRUD
│       ├── ReportCacheRepository.ts     # Report cache CRUD (optional)
│       └── SalesReportRepository.ts     # Sales aggregation queries
│
├── views/
│   ├── reports/
│   │   ├── ReportsView.vue              # Main reports dashboard (list all report types)
│   │   ├── DailySalesReportView.vue     # Daily sales report screen
│   │   ├── ZReadingView.vue             # Z-reading list and detail view
│   │   ├── TenderSummaryView.vue        # Tender summary report screen
│   │   ├── TopProductsView.vue          # Top products report screen
│   │   ├── CashierPerformanceView.vue   # Cashier performance report screen
│   │   └── InventoryValuationView.vue   # Inventory valuation report screen
│
├── utils/
│   ├── reportCalculations.ts           # Pure functions for report calculations
│   ├── csvFormatter.ts                  # CSV formatting and UTF-8 BOM handling
│   ├── hashCalculations.ts             # SHA-256 hash chain calculations
│   ├── dateRangeHelpers.ts             # Date range preset calculations
│   └── currencyFormatter.ts            # PHP currency formatting
│
└── types/
    ├── reports.ts                       # TypeScript interfaces (DailySalesReport, ZReading, TenderSummary, etc.)
    ├── reportFilters.ts                 # ReportDateRange, ReportFilters interfaces
    └── fiscalJournal.ts                 # FiscalJournalEntry, ExportFormat enums

tests/
├── unit/
│   ├── composables/
│   │   ├── useReportGenerator.spec.ts   # Test report generation logic
│   │   ├── useZReading.spec.ts          # Test Z-reading hash calculation
│   │   └── useCSVExporter.spec.ts       # Test CSV export formatting
│   ├── use-cases/
│   │   ├── GenerateDailySalesReport.spec.ts
│   │   ├── GenerateZReading.spec.ts
│   │   └── VerifyZReadingHash.spec.ts
│   └── utils/
│       ├── reportCalculations.spec.ts   # Test pure calculation functions
│       └── hashCalculations.spec.ts     # Test hash chain integrity
│
└── e2e/
    ├── daily-sales-report.spec.ts       # Generate and export daily sales
    ├── z-reading.spec.ts                # Generate Z-reading with hash verification
    ├── tender-summary.spec.ts           # Tender summary workflow
    ├── top-products.spec.ts             # Top products report with sorting
    ├── cashier-performance.spec.ts      # Cashier performance workflow
    └── inventory-valuation.spec.ts      # Inventory valuation workflow
```

**Structure Decision**: Vue 3 SPA with layered architecture (UI → Composables → Use-Cases → Repositories → Database). Follows existing project structure with shadcn-vue components. Reporting is a cross-cutting concern spanning Sales, Inventory, and Fiscal modules. Reusable DataTable component used for all report views. Offline-first with 100% SQLite storage. Z-reading hash chain ensures tamper-evident audit trail.

## Complexity Tracking

> No constitution violations. This section is not applicable.

---

## Phase 0: Research

**Output**: `research.md`

### Research Tasks

1. **SQL Aggregation Patterns for Reports**
   - Research efficient SQL aggregations for sales reports (GROUP BY, SUM, COUNT)
   - Study date range query optimization (indexed WHERE clauses on sale_date)
   - Investigate window functions for running totals and rankings

2. **SHA-256 Hash Chain Implementation**
   - Research SHA-256 hashing in JavaScript/TypeScript (Web Crypto API vs Node crypto)
   - Study hash chain patterns (prev_hash → current_hash)
   - Investigate tamper detection algorithms (verify full chain integrity)

3. **CSV Export Best Practices**
   - Research CSV formatting standards (RFC 4180)
   - Study UTF-8 BOM for Excel compatibility
   - Investigate streaming CSV export for large datasets

4. **shadcn-vue DataTable Component**
   - Study Tanstack Table Vue integration (used by shadcn-vue)
   - Research column definition patterns (sortable, filterable)
   - Investigate pagination and server-side vs client-side rendering

5. **shadcn-vue DateRangePicker Component**
   - Study date picker implementation patterns
   - Research date presets (Today, Yesterday, This Week, Last Week, This Month, Custom)
   - Investigate date range validation

6. **Report Caching Strategy**
   - Research cache invalidation strategies (TTL vs event-based)
   - Study cache key generation (hash of report type + params)
   - Investigate cache storage (SQLite vs in-memory)

7. **BIR eSales Journal Format**
   - Research BIR eSales Journal CSV format requirements
   - Study Z-reading export format (fields, delimiters, headers)
   - Investigate fiscal journal entry structure

**Research Deliverables**:
- Decision on hash algorithm (Web Crypto API for browser, Node crypto for Electron)
- SQL query patterns for each report type (with indexes)
- CSV export implementation (likely PapaParse or custom RFC 4180 formatter)
- DataTable implementation approach (reusable component with slot customization)
- Date range preset logic (relative dates calculated from "today")
- Cache strategy (5-minute TTL with event-based invalidation on new sales)

---

## Phase 1: Design & Contracts

**Prerequisites**: `research.md` complete

### Data Model (`data-model.md`)

**Entities** (from spec Key Entities section):

1. **z_readings**
   ```sql
   CREATE TABLE z_readings (
     id TEXT PRIMARY KEY,
     store_id TEXT NOT NULL REFERENCES stores(id),
     device_id TEXT REFERENCES devices(id),
     z_date TEXT NOT NULL,                -- Date covered (YYYY-MM-DD)
     shift_id TEXT REFERENCES shifts(id), -- Optional: link to shift

     -- Financial totals
     opening_balance REAL NOT NULL,
     total_sales REAL NOT NULL,
     gross_sales REAL NOT NULL,
     returns REAL NOT NULL DEFAULT 0,
     net_sales REAL NOT NULL,
     vat_amount REAL NOT NULL,
     total_discounts REAL NOT NULL,
     senior_pwd_discounts REAL NOT NULL DEFAULT 0,

     -- Cash movements
     cash_in REAL NOT NULL DEFAULT 0,     -- Cash added to drawer (shift_events CASH_IN)
     cash_out REAL NOT NULL DEFAULT 0,    -- Cash removed (shift_events CASH_OUT, PAYOUT)
     expected_cash REAL NOT NULL,         -- opening + sales_cash - cash_out
     actual_cash REAL,                    -- Counted cash (nullable until finalized)
     cash_variance REAL,                  -- actual - expected

     -- Transaction counts
     transaction_count INTEGER NOT NULL,
     voided_count INTEGER NOT NULL DEFAULT 0,

     -- Tamper detection (hash chain)
     prev_hash TEXT,                      -- Hash of previous Z-reading (NULL for first)
     hash TEXT NOT NULL,                  -- SHA-256 of (z_date + opening + total_sales + actual_cash + prev_hash)

     -- Metadata
     generated_at TEXT NOT NULL,          -- ISO8601 timestamp
     generated_by_user_id TEXT NOT NULL REFERENCES users(id),
     status TEXT NOT NULL DEFAULT 'PRELIMINARY',  -- PRELIMINARY, FINALIZED
     finalized_at TEXT,

     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL,

     UNIQUE(store_id, z_date)             -- One Z-reading per day per store
   );
   CREATE INDEX idx_z_readings_store_date ON z_readings(store_id, z_date);
   CREATE INDEX idx_z_readings_hash_chain ON z_readings(prev_hash);
   ```

2. **fiscal_journal_entries**
   ```sql
   CREATE TABLE fiscal_journal_entries (
     id TEXT PRIMARY KEY,
     store_id TEXT NOT NULL REFERENCES stores(id),
     z_reading_id TEXT REFERENCES z_readings(id),  -- Link to Z-reading if applicable

     journal_type TEXT NOT NULL,          -- ESALES, ZREADING, AUDIT_EXPORT
     export_format TEXT NOT NULL,         -- CSV, JSON, PDF

     -- Export metadata
     export_date TEXT NOT NULL,           -- ISO8601 date
     date_from TEXT NOT NULL,             -- Report start date
     date_to TEXT NOT NULL,               -- Report end date

     -- File reference
     file_name TEXT NOT NULL,             -- e.g., esales_2026-01-20.csv
     file_path TEXT,                      -- Path to exported file (optional)
     file_hash TEXT,                      -- SHA-256 hash of file contents (for non-repudiation)

     -- Content (optional: store CSV/JSON inline)
     payload_text TEXT,                   -- CSV/JSON content (optional)

     -- Metadata
     exported_by_user_id TEXT NOT NULL REFERENCES users(id),
     created_at TEXT NOT NULL
   );
   CREATE INDEX idx_fiscal_journal_store_type ON fiscal_journal_entries(store_id, journal_type);
   CREATE INDEX idx_fiscal_journal_z_reading ON fiscal_journal_entries(z_reading_id);
   ```

3. **report_cache** (optional optimization)
   ```sql
   CREATE TABLE report_cache (
     id TEXT PRIMARY KEY,
     cache_key TEXT NOT NULL,             -- Hash of (report_type + params + date_range)
     report_type TEXT NOT NULL,           -- DAILY_SALES, TENDER_SUMMARY, TOP_PRODUCTS, etc.

     -- Result data
     result_json TEXT NOT NULL,           -- JSON serialized report result

     -- Cache metadata
     generated_at TEXT NOT NULL,          -- ISO8601 timestamp
     expires_at TEXT NOT NULL,            -- ISO8601 timestamp (generated_at + 5 minutes)

     UNIQUE(cache_key)
   );
   CREATE INDEX idx_report_cache_expires ON report_cache(expires_at);
   CREATE INDEX idx_report_cache_type ON report_cache(report_type);
   ```

4. **sales** (extend existing table with indexes for reporting)
   ```sql
   -- Existing table, add indexes for report performance
   CREATE INDEX idx_sales_date ON sales(created_at);  -- For date range queries
   CREATE INDEX idx_sales_cashier ON sales(cashier_user_id);  -- For cashier performance
   CREATE INDEX idx_sales_status ON sales(status);  -- Filter by status
   CREATE INDEX idx_sales_store_date ON sales(store_id, created_at);  -- Composite for date range per store
   ```

5. **sale_payments** (extend existing table with indexes)
   ```sql
   -- Existing table, add indexes for tender summary
   CREATE INDEX idx_sale_payments_method ON sale_payments(payment_method);  -- For tender grouping
   CREATE INDEX idx_sale_payments_sale ON sale_payments(sale_id);  -- For joins
   ```

6. **sale_lines** (extend existing table with indexes)
   ```sql
   -- Existing table, add indexes for top products
   CREATE INDEX idx_sale_lines_product ON sale_lines(product_id);  -- For product aggregation
   ```

**Validation Rules** (from FR requirements):
- Z-readings: z_date required, actual_cash required for FINALIZED status, hash required
- Z-reading hash: must include prev_hash for chain integrity (NULL for first reading)
- Fiscal journal entries: journal_type, export_format, date_from, date_to required
- Report cache: expires_at must be > generated_at

**State Transitions**:
- Z-readings: PRELIMINARY → FINALIZED (cannot be reversed or edited)
- Hash chain: each new Z-reading includes prev_hash of previous reading (chronological order)

### API Contracts (`contracts/`)

**Composables Interface** (`composables.ts`):

```typescript
// composables/useReportGenerator.ts
interface ReportDateRange {
  from: Date
  to: Date
  preset?: 'TODAY' | 'YESTERDAY' | 'THIS_WEEK' | 'LAST_WEEK' | 'THIS_MONTH' | 'LAST_MONTH' | 'CUSTOM'
}

interface ReportFilters {
  dateRange: ReportDateRange
  storeId?: string
  cashierId?: string
  categoryId?: string
  paymentMethod?: string
}

export function useReportGenerator() {
  const isGenerating: Ref<boolean>
  const error: Ref<string | null>

  const generateReport: <T>(
    reportType: string,
    filters: ReportFilters
  ) => Promise<T>

  return { isGenerating, error, generateReport }
}

// composables/useDailySalesReport.ts
interface DailySalesReportResult {
  dateFrom: string
  dateTo: string
  grossSales: number
  returns: number
  netSales: number
  vatAmount: number
  totalDiscounts: number
  seniorPwdDiscounts: number
  otherDiscounts: number
  transactionCount: number
  generatedAt: string
}

export function useDailySalesReport() {
  const report: Ref<DailySalesReportResult | null>
  const isGenerating: Ref<boolean>

  const generate: (dateRange: ReportDateRange) => Promise<DailySalesReportResult>
  const exportCSV: () => Promise<void>

  return { report, isGenerating, generate, exportCSV }
}

// composables/useZReading.ts
interface ZReadingResult {
  id: string
  zDate: string
  openingBalance: number
  totalSales: number
  grossSales: number
  returns: number
  netSales: number
  vatAmount: number
  totalDiscounts: number
  cashIn: number
  cashOut: number
  expectedCash: number
  actualCash?: number
  cashVariance?: number
  transactionCount: number
  voidedCount: number
  prevHash?: string
  hash: string
  status: 'PRELIMINARY' | 'FINALIZED'
  generatedAt: string
}

export function useZReading() {
  const zReadings: Ref<ZReadingResult[]>
  const activeZReading: Ref<ZReadingResult | null>
  const isGenerating: Ref<boolean>

  const fetchZReadings: (dateRange?: ReportDateRange) => Promise<void>
  const generateZReading: (date: string, actualCash?: number) => Promise<ZReadingResult>
  const finalizeZReading: (id: string, actualCash: number) => Promise<ZReadingResult>
  const verifyHashChain: () => Promise<{ valid: boolean; errors: string[] }>
  const exportToCSV: (id: string) => Promise<void>

  return {
    zReadings,
    activeZReading,
    isGenerating,
    fetchZReadings,
    generateZReading,
    finalizeZReading,
    verifyHashChain,
    exportToCSV
  }
}

// composables/useTenderSummary.ts
interface TenderSummaryLine {
  paymentMethod: string
  totalAmount: number
  transactionCount: number
  avgTransaction: number
  percentageOfTotal: number
  grossReceived?: number
  refunds?: number
  netAmount?: number
}

interface TenderSummaryResult {
  dateFrom: string
  dateTo: string
  lines: TenderSummaryLine[]
  total: number
  generatedAt: string
}

export function useTenderSummary() {
  const summary: Ref<TenderSummaryResult | null>
  const isGenerating: Ref<boolean>

  const generate: (filters: ReportFilters) => Promise<TenderSummaryResult>
  const exportCSV: () => Promise<void>

  return { summary, isGenerating, generate, exportCSV }
}

// composables/useTopProductsReport.ts
interface TopProductLine {
  rank: number
  productId: string
  productName: string
  sku: string
  categoryName?: string
  unitsSold: number
  totalRevenue: number
  avgPrice: number
}

interface TopProductsReportResult {
  dateFrom: string
  dateTo: string
  sortBy: 'REVENUE' | 'QUANTITY'
  limit: number
  lines: TopProductLine[]
  generatedAt: string
}

export function useTopProductsReport() {
  const report: Ref<TopProductsReportResult | null>
  const isGenerating: Ref<boolean>

  const generate: (
    filters: ReportFilters,
    sortBy: 'REVENUE' | 'QUANTITY',
    limit: number
  ) => Promise<TopProductsReportResult>
  const exportCSV: () => Promise<void>

  return { report, isGenerating, generate, exportCSV }
}

// composables/useCashierPerformanceReport.ts
interface CashierPerformanceLine {
  cashierId: string
  cashierName: string
  transactionCount: number
  totalSales: number
  avgTransaction: number
  itemsPerTransaction: number
  totalDiscounts: number
  discountRate: number
  voidCount: number
}

interface CashierPerformanceReportResult {
  dateFrom: string
  dateTo: string
  lines: CashierPerformanceLine[]
  generatedAt: string
}

export function useCashierPerformanceReport() {
  const report: Ref<CashierPerformanceReportResult | null>
  const isGenerating: Ref<boolean>

  const generate: (filters: ReportFilters) => Promise<CashierPerformanceReportResult>
  const exportCSV: () => Promise<void>

  return { report, isGenerating, generate, exportCSV }
}

// composables/useInventoryValuationReport.ts
interface InventoryValuationLine {
  productId: string
  sku: string
  productName: string
  categoryName?: string
  quantityOnHand: number
  unitCost: number
  totalCostValue: number
  unitPrice: number
  totalRetailValue: number
  potentialMargin: number
  marginPercent: number
}

interface InventoryValuationReportResult {
  totalSkus: number
  totalUnits: number
  totalCostValue: number
  totalRetailValue: number
  potentialMargin: number
  marginPercent: number
  lines: InventoryValuationLine[]
  negativeStock: InventoryValuationLine[]  // Items with qty < 0
  generatedAt: string
}

export function useInventoryValuationReport() {
  const report: Ref<InventoryValuationReportResult | null>
  const isGenerating: Ref<boolean>

  const generate: (groupBy?: 'CATEGORY' | 'BRAND') => Promise<InventoryValuationReportResult>
  const exportCSV: () => Promise<void>

  return { report, isGenerating, generate, exportCSV }
}

// composables/useCSVExporter.ts
interface CSVExportOptions {
  filename: string
  headers: string[]
  rows: (string | number)[][]
  includeUTF8BOM?: boolean  // For Excel compatibility
}

export function useCSVExporter() {
  const isExporting: Ref<boolean>
  const exportProgress: Ref<number>  // 0-100

  const exportToCSV: (options: CSVExportOptions) => Promise<void>
  const downloadCSV: (csvContent: string, filename: string) => void

  return { isExporting, exportProgress, exportToCSV, downloadCSV }
}
```

**Use-Case Signatures** (`use-cases.ts`):

```typescript
// use-cases/reports/GenerateDailySalesReport.ts
interface GenerateDailySalesReportInput {
  storeId: string
  dateFrom: Date
  dateTo: Date
}

export class GenerateDailySalesReport {
  async execute(input: GenerateDailySalesReportInput): Promise<DailySalesReportResult>
}

// use-cases/reports/GenerateZReading.ts
interface GenerateZReadingInput {
  storeId: string
  date: string  // YYYY-MM-DD
  shiftId?: string
  actualCash?: number  // Optional: can be added later for finalization
}

interface GenerateZReadingResult {
  zReading: ZReadingResult
  hashCalculation: {
    input: string
    hash: string
    prevHash?: string
  }
}

export class GenerateZReading {
  async execute(input: GenerateZReadingInput): Promise<GenerateZReadingResult>
}

// use-cases/reports/VerifyZReadingHash.ts
interface VerifyZReadingHashInput {
  storeId: string
  dateFrom?: Date  // Verify specific range, or all if omitted
  dateTo?: Date
}

interface VerifyZReadingHashResult {
  valid: boolean
  totalChecked: number
  errors: Array<{
    zReadingId: string
    zDate: string
    error: string
    expectedHash: string
    actualHash: string
  }>
}

export class VerifyZReadingHash {
  async execute(input: VerifyZReadingHashInput): Promise<VerifyZReadingHashResult>
}

// use-cases/reports/GenerateTenderSummary.ts
interface GenerateTenderSummaryInput {
  storeId: string
  dateFrom: Date
  dateTo: Date
  cashierId?: string
  includeRefunds?: boolean
}

export class GenerateTenderSummary {
  async execute(input: GenerateTenderSummaryInput): Promise<TenderSummaryResult>
}

// use-cases/reports/GenerateTopProductsReport.ts
interface GenerateTopProductsReportInput {
  storeId: string
  dateFrom: Date
  dateTo: Date
  sortBy: 'REVENUE' | 'QUANTITY'
  limit: number
  categoryId?: string
  brandId?: string
}

export class GenerateTopProductsReport {
  async execute(input: GenerateTopProductsReportInput): Promise<TopProductsReportResult>
}

// use-cases/reports/GenerateCashierPerformanceReport.ts
interface GenerateCashierPerformanceReportInput {
  storeId: string
  dateFrom: Date
  dateTo: Date
  cashierId?: string  // Filter to specific cashier
}

export class GenerateCashierPerformanceReport {
  async execute(input: GenerateCashierPerformanceReportInput): Promise<CashierPerformanceReportResult>
}

// use-cases/reports/GenerateInventoryValuationReport.ts
interface GenerateInventoryValuationReportInput {
  storeId: string
  groupBy?: 'CATEGORY' | 'BRAND'
}

export class GenerateInventoryValuationReport {
  async execute(input: GenerateInventoryValuationReportInput): Promise<InventoryValuationReportResult>
}

// use-cases/reports/ExportReportToCSV.ts
interface ExportReportToCSVInput {
  reportType: string
  reportData: any
  filename: string
}

export class ExportReportToCSV {
  async execute(input: ExportReportToCSVInput): Promise<{ csvContent: string; filename: string }>
}
```

### Quickstart Guide (`quickstart.md`)

**Developer Setup**:

1. Database migration: Run `014_add_reporting_tables.sql`
2. Install dependencies (if new): None (uses existing Vue, Vite, SQLite stack)
3. Seed test data: Run `npm run seed:reports` (creates sample sales, shifts for testing)
4. Run tests: `npm run test:unit -- --grep "reports"`
5. Start dev server: `npm run dev`
6. Navigate to `/reports` to access reports dashboard

**Testing**:
- Unit tests: `npm run test:unit -- src/use-cases/reports`
- E2E tests: `npm run test:e2e -- tests/e2e/daily-sales-report.spec.ts`
- Hash verification: `npm run test:unit -- utils/hashCalculations.spec.ts`

**Key Workflows**:
1. Generate Daily Sales Report → Select date range → Export CSV
2. Generate Z-Reading (preliminary) → Count cash → Finalize with actual_cash → Verify hash
3. Generate Tender Summary → Filter by date range → Export CSV
4. Generate Top Products → Sort by revenue/quantity → Export CSV
5. Generate Cashier Performance → Filter by cashier → Export CSV
6. Generate Inventory Valuation → Group by category → Export CSV
7. Verify Z-Reading Hash Chain → Check integrity of all Z-readings

---

## Phase 2: Tasks (Not Created by /plan)

Phase 2 tasks will be generated by the `/tasks` command based on user stories in `spec.md`. This phase is **NOT** part of the `/plan` command output.

Expected task categories:
- P1: Daily Sales Report
- P2: Z-Reading End-of-Day Report
- P3: Tender Summary Report
- P4: Top Products Report
- P5: Cashier Performance Report
- P6: Inventory Valuation Report
- Testing: Unit tests, E2E tests for each priority

---

## Implementation Notes

### Reusable Components

**DataTable Component** (`src/components/ui/data-table/`):
- Base component used for: Daily Sales, Tender Summary, Top Products, Cashier Performance, Inventory Valuation
- Features: Sorting, filtering, pagination, row selection, export button
- Customization via slots: custom columns, action buttons, filters
- Based on Tanstack Table (Vue) + shadcn-vue styling

**DateRangePicker Component** (`src/components/ui/date-range-picker/`):
- Presets: Today, Yesterday, This Week, Last Week, This Month, Last Month, Custom Range
- Returns date range object: `{ from: Date, to: Date, preset?: string }`
- Validation: ensures `from <= to`
- Used by all report views

**Form Components**:
- Reuse existing shadcn-vue forms: Input, Select, DatePicker, Dialog, Card, Badge
- Validation with Zod schemas (consistent with project patterns)
- Error handling with Alert components

### SQL Query Examples

**Daily Sales Report**:
```sql
SELECT
  DATE(created_at) AS sale_date,
  SUM(CASE WHEN sale_type = 'SALE' THEN total ELSE 0 END) AS gross_sales,
  SUM(CASE WHEN sale_type = 'RETURN' THEN total ELSE 0 END) AS returns,
  SUM(total) AS net_sales,
  SUM(tax_total) AS vat_amount,
  SUM(discount_total) AS total_discounts,
  COUNT(*) AS transaction_count
FROM sales
WHERE store_id = ?
  AND status = 'PAID'
  AND DATE(created_at) BETWEEN ? AND ?
GROUP BY DATE(created_at)
ORDER BY sale_date DESC;
```

**Tender Summary**:
```sql
SELECT
  sp.payment_method,
  SUM(sp.amount) AS total_amount,
  COUNT(DISTINCT sp.sale_id) AS transaction_count,
  AVG(sp.amount) AS avg_transaction
FROM sale_payments sp
JOIN sales s ON sp.sale_id = s.id
WHERE s.store_id = ?
  AND s.status = 'PAID'
  AND DATE(s.created_at) BETWEEN ? AND ?
GROUP BY sp.payment_method
ORDER BY total_amount DESC;
```

**Top Products (by revenue)**:
```sql
SELECT
  sl.product_id,
  sl.description AS product_name,
  p.sku,
  c.name AS category_name,
  SUM(sl.quantity) AS units_sold,
  SUM(sl.line_total) AS total_revenue,
  AVG(sl.unit_price) AS avg_price
FROM sale_lines sl
JOIN sales s ON sl.sale_id = s.id
LEFT JOIN products p ON sl.product_id = p.id
LEFT JOIN categories c ON p.category_id = c.id
WHERE s.store_id = ?
  AND s.status = 'PAID'
  AND DATE(s.created_at) BETWEEN ? AND ?
GROUP BY sl.product_id, sl.description, p.sku, c.name
ORDER BY total_revenue DESC
LIMIT ?;
```

**Cashier Performance**:
```sql
SELECT
  s.cashier_user_id,
  u.name AS cashier_name,
  COUNT(*) AS transaction_count,
  SUM(s.total) AS total_sales,
  AVG(s.total) AS avg_transaction,
  SUM(s.discount_total) AS total_discounts,
  (SUM(s.discount_total) / NULLIF(SUM(s.total), 0)) * 100 AS discount_rate,
  (
    SELECT COUNT(*)
    FROM audit_ledger
    WHERE event_type = 'SALE_VOID'
      AND actor_user_id = s.cashier_user_id
      AND DATE(created_at) BETWEEN ? AND ?
  ) AS void_count
FROM sales s
JOIN users u ON s.cashier_user_id = u.id
WHERE s.store_id = ?
  AND s.status = 'PAID'
  AND DATE(s.created_at) BETWEEN ? AND ?
GROUP BY s.cashier_user_id, u.name
ORDER BY total_sales DESC;
```

**Inventory Valuation**:
```sql
SELECT
  sb.product_id,
  p.sku,
  p.name AS product_name,
  c.name AS category_name,
  sb.quantity_on_hand,
  p.cost AS unit_cost,
  (sb.quantity_on_hand * p.cost) AS total_cost_value,
  p.price AS unit_price,
  (sb.quantity_on_hand * p.price) AS total_retail_value,
  ((sb.quantity_on_hand * p.price) - (sb.quantity_on_hand * p.cost)) AS potential_margin,
  (((p.price - p.cost) / NULLIF(p.price, 0)) * 100) AS margin_percent
FROM stock_balances sb
JOIN products p ON sb.product_id = p.id
LEFT JOIN categories c ON p.category_id = c.id
WHERE sb.store_id = ?
  AND sb.quantity_on_hand != 0
ORDER BY total_cost_value DESC;
```

### Z-Reading Hash Calculation Algorithm

**Hash Input Components**:
```typescript
// Hash input format: z_date + opening_balance + total_sales + actual_cash + prev_hash
const hashInput = [
  zReading.z_date,
  zReading.opening_balance.toFixed(2),
  zReading.total_sales.toFixed(2),
  (zReading.actual_cash || 0).toFixed(2),
  zReading.prev_hash || 'GENESIS'
].join('|');

// SHA-256 hash calculation (Node.js crypto)
import crypto from 'crypto';
const hash = crypto.createHash('sha256').update(hashInput).digest('hex');
```

**Hash Chain Verification**:
```typescript
// Verify hash chain integrity
async function verifyHashChain(zReadings: ZReading[]): Promise<{ valid: boolean; errors: string[] }> {
  const errors: string[] = [];
  let prevHash: string | null = null;

  for (const zReading of zReadings) {
    // Check if prev_hash matches expected
    if (zReading.prev_hash !== prevHash) {
      errors.push(`Z-reading ${zReading.z_date}: prev_hash mismatch (expected: ${prevHash}, got: ${zReading.prev_hash})`);
    }

    // Recalculate hash and compare
    const calculatedHash = calculateZReadingHash(zReading);
    if (zReading.hash !== calculatedHash) {
      errors.push(`Z-reading ${zReading.z_date}: hash mismatch (expected: ${calculatedHash}, got: ${zReading.hash})`);
    }

    prevHash = zReading.hash;
  }

  return { valid: errors.length === 0, errors };
}
```

### CSV Export Code

**RFC 4180 CSV Formatter**:
```typescript
function escapeCSVField(field: string | number): string {
  const str = String(field);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function formatCSV(headers: string[], rows: (string | number)[][]): string {
  const headerRow = headers.map(escapeCSVField).join(',');
  const dataRows = rows.map(row => row.map(escapeCSVField).join(','));
  return [headerRow, ...dataRows].join('\n');
}

function addUTF8BOM(csvContent: string): string {
  return '\uFEFF' + csvContent;  // UTF-8 BOM for Excel compatibility
}

function downloadCSV(csvContent: string, filename: string): void {
  const blob = new Blob([addUTF8BOM(csvContent)], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}
```

**CSV Export Example (Daily Sales)**:
```typescript
const headers = [
  'Date',
  'Gross Sales',
  'Returns',
  'Net Sales',
  'VAT Amount',
  'Total Discounts',
  'Senior/PWD Discounts',
  'Transaction Count'
];

const rows = report.lines.map(line => [
  line.date,
  line.grossSales.toFixed(2),
  line.returns.toFixed(2),
  line.netSales.toFixed(2),
  line.vatAmount.toFixed(2),
  line.totalDiscounts.toFixed(2),
  line.seniorPwdDiscounts.toFixed(2),
  line.transactionCount
]);

const csvContent = formatCSV(headers, rows);
const filename = `daily_sales_${dateFrom}_to_${dateTo}_${timestamp}.csv`;
downloadCSV(csvContent, filename);
```

### Performance Optimizations

- **Indexes**: Create indexes on frequently queried columns (sale_date, cashier_user_id, product_id, payment_method)
- **Query Optimization**: Use prepared statements for repeated queries, avoid SELECT *, use EXPLAIN QUERY PLAN
- **Pagination**: Implement LIMIT/OFFSET for large result sets (default 100 rows per page)
- **Cache Strategy**: Optional 5-minute TTL cache for report results (invalidate on new sales)
- **Lazy Loading**: Load report data on-demand when view is accessed
- **Background Processing**: Generate large reports in background thread (Web Worker for browser)

### BIR eSales Journal Export Format

**Z-Reading CSV Export** (BIR-compliant):
```csv
Date,Opening Balance,Total Sales,Gross Sales,Returns,Net Sales,VAT Amount,Total Discounts,Cash In,Cash Out,Expected Cash,Actual Cash,Cash Variance,Transaction Count,Voided Count,Hash
2026-01-20,5000.00,125450.00,128650.00,3200.00,122250.00,13122.00,8500.00,0.00,1500.00,128950.00,128900.00,-50.00,87,2,a3f5c8d9e2b1...
```

**Fiscal Journal Entry**:
```typescript
interface FiscalJournalEntry {
  journal_type: 'ESALES' | 'ZREADING' | 'AUDIT_EXPORT'
  export_format: 'CSV' | 'JSON'
  export_date: string  // ISO8601
  date_from: string
  date_to: string
  file_name: string
  file_hash: string  // SHA-256 of file contents
  exported_by_user_id: string
}
```

---

## Deployment Checklist

- [ ] Database migration 014 applied to production database
- [ ] Report queries tested with large datasets (100,000+ transactions)
- [ ] Z-reading hash chain verified for integrity (test with 365 consecutive Z-readings)
- [ ] CSV exports tested in Excel and LibreOffice (UTF-8 BOM compatibility)
- [ ] Date range filters tested with edge cases (same day, leap year, timezone boundary)
- [ ] Performance tested: reports < 3s for 30-day range, < 5s for 90-day range
- [ ] Permission checks verified (only managers/supervisors can access sensitive reports)
- [ ] Z-reading finalization workflow tested (preliminary → actual_cash → finalized)
- [ ] Hash chain verification tested (detect tampered Z-reading)
- [ ] Fiscal journal export tested (BIR eSales CSV format)
- [ ] Offline functionality verified (all reports work without network)
- [ ] Report cache invalidation tested (new sale invalidates cache)
- [ ] Negative stock alerts tested (Inventory Valuation report highlights negative quantities)
- [ ] Duplicate Z-reading prevention tested (UNIQUE constraint on z_date)
- [ ] Empty date range handling tested (no sales → display "No data" message)

---

## References

- **Spec**: [spec.md](./spec.md) - Feature requirements and user stories
- **Constitution**: `.specify/memory/constitution.md` - Core principles
- **Architecture**: `.docs/02-architecture.md` - Layered design, bounded contexts
- **Data Model**: `.docs/03-data-model.md` - Fiscal layer (z_readings, fiscal_journal_entries, sales, shifts)
- **Workflows**: `.docs/05-workflows.md` - Section 9 (End-of-day Z-reading workflow)
- **BIR Compliance**: `.docs/06-bir-compliance-ph.md` - Section 5.3 (Z-reading and eSales Journal requirements)
- **UI/UX**: `.docs/04-ui-ux.md` - Section 8 (Reports UI: presets, export options)
- **Security & Audit**: `.docs/08-security-and-audit.md` - Hash chain implementation
- **Testing Standards**: `.docs/12-testing-and-quality.md` - Testing requirements
